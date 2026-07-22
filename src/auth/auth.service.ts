import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RolUsuario, Usuario } from '@prisma/client';
import {
  JWT_ACCESS_EXPIRES_DEFAULT,
  JWT_REFRESH_EXPIRES_DEFAULT,
  RESET_PASSWORD_EXPIRES_HOURS,
} from '../common/constants/auth.constants';
import { JwtPayload } from '../common/types/jwt-payload.type';
import {
  generateResetToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from '../common/utils/password.util';
import { PrismaService } from '../prisma/prisma.service';
import { ChangePasswordDto } from './dto/auth.dto';
import { LoginDto } from './dto/login.dto';

type UsuarioConAsignaciones = Usuario & {
  asignaciones: { rol: RolUsuario; temaPrincipal: string }[];
};

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends AuthTokens {
  user: {
    id: string;
    email: string;
    nombres: string;
    apellidos: string;
    mustChangePassword: boolean;
    asignaciones: { rol: RolUsuario; temaPrincipal: string }[];
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto): Promise<AuthResponse> {
    const usuario = await this.prisma.client.usuario.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { asignaciones: true },
    });

    if (!usuario || !usuario.isActivo) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isValid = await verifyPassword(dto.password, usuario.passwordHash);

    if (!isValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    return this.buildAuthResponse(usuario);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const payload = await this.verifyRefreshToken(refreshToken);
    const tokenHash = hashToken(refreshToken);

    const storedToken = await this.prisma.client.refreshToken.findFirst({
      where: {
        usuarioId: payload.sub,
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Refresh token inválido');
    }

    await this.prisma.client.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    const usuario = await this.prisma.client.usuario.findUnique({
      where: { id: payload.sub },
      include: { asignaciones: true },
    });

    if (!usuario || !usuario.isActivo) {
      throw new UnauthorizedException('Usuario no disponible');
    }

    return this.issueTokens(usuario);
  }

  async logout(userId: string, refreshToken?: string): Promise<void> {
    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);

      await this.prisma.client.refreshToken.updateMany({
        where: {
          usuarioId: userId,
          tokenHash,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });

      return;
    }

    await this.prisma.client.refreshToken.updateMany({
      where: {
        usuarioId: userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<AuthResponse> {
    const usuario = await this.prisma.client.usuario.findUnique({
      where: { id: userId },
      include: { asignaciones: true },
    });

    if (!usuario || !usuario.isActivo) {
      throw new UnauthorizedException('Usuario no disponible');
    }

    if (!usuario.mustChangePassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException('La contraseña actual es requerida');
      }

      const isValid = await verifyPassword(dto.currentPassword, usuario.passwordHash);

      if (!isValid) {
        throw new UnauthorizedException('Contraseña actual incorrecta');
      }
    }

    const passwordHash = await hashPassword(dto.newPassword);

    const updated = await this.prisma.client.usuario.update({
      where: { id: userId },
      data: {
        passwordHash,
        mustChangePassword: false,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
      include: { asignaciones: true },
    });

    await this.revokeAllRefreshTokens(userId);

    return this.buildAuthResponse(updated);
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    const usuario = await this.prisma.client.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (usuario?.isActivo) {
      const resetToken = generateResetToken();
      const resetPasswordExpires = new Date();
      resetPasswordExpires.setHours(resetPasswordExpires.getHours() + RESET_PASSWORD_EXPIRES_HOURS);

      await this.prisma.client.usuario.update({
        where: { id: usuario.id },
        data: {
          resetPasswordToken: hashToken(resetToken),
          resetPasswordExpires,
        },
      });
    }

    return {
      message:
        'Si el correo existe en el sistema, recibirá instrucciones para restablecer su contraseña.',
    };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const tokenHash = hashToken(token);

    const usuario = await this.prisma.client.usuario.findFirst({
      where: {
        resetPasswordToken: tokenHash,
        resetPasswordExpires: { gt: new Date() },
        isActivo: true,
      },
    });

    if (!usuario) {
      throw new BadRequestException('Token inválido o expirado');
    }

    const passwordHash = await hashPassword(newPassword);

    await this.prisma.client.usuario.update({
      where: { id: usuario.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    await this.revokeAllRefreshTokens(usuario.id);

    return { message: 'Contraseña restablecida correctamente' };
  }

  async revokeAllRefreshTokens(userId: string): Promise<void> {
    await this.prisma.client.refreshToken.updateMany({
      where: {
        usuarioId: userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private async buildAuthResponse(usuario: UsuarioConAsignaciones): Promise<AuthResponse> {
    const tokens = await this.issueTokens(usuario);

    return {
      ...tokens,
      user: this.mapUser(usuario),
    };
  }

  private async issueTokens(usuario: UsuarioConAsignaciones): Promise<AuthTokens> {
    const payload = this.buildJwtPayload(usuario);
    const accessExpiresIn = this.getAccessExpiresInSeconds();
    const refreshExpiresIn = this.getRefreshExpiresInSeconds();

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.getJwtSecret(),
      expiresIn: accessExpiresIn,
    });

    const refreshToken = await this.jwtService.signAsync(
      { sub: usuario.id },
      {
        secret: this.getRefreshSecret(),
        expiresIn: refreshExpiresIn,
      },
    );

    const refreshExpiresAt = new Date(Date.now() + refreshExpiresIn * 1000);

    await this.prisma.client.refreshToken.create({
      data: {
        usuarioId: usuario.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: refreshExpiresAt,
      },
    });

    return { accessToken, refreshToken };
  }

  private buildJwtPayload(usuario: UsuarioConAsignaciones): JwtPayload {
    return {
      sub: usuario.id,
      email: usuario.email,
      mustChangePassword: usuario.mustChangePassword,
      asignaciones: usuario.asignaciones.map(asignacion => ({
        rol: asignacion.rol,
        temaPrincipal: asignacion.temaPrincipal,
      })),
    };
  }

  private mapUser(usuario: UsuarioConAsignaciones) {
    return {
      id: usuario.id,
      email: usuario.email,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      mustChangePassword: usuario.mustChangePassword,
      asignaciones: usuario.asignaciones.map(asignacion => ({
        rol: asignacion.rol,
        temaPrincipal: asignacion.temaPrincipal,
      })),
    };
  }

  private async verifyRefreshToken(refreshToken: string): Promise<{ sub: string }> {
    try {
      return await this.jwtService.verifyAsync<{ sub: string }>(refreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido');
    }
  }

  private getJwtSecret(): string {
    const secret = this.configService.get<string>('JWT_SECRET');

    if (!secret) {
      throw new Error('JWT_SECRET no está configurado');
    }

    return secret;
  }

  private getRefreshSecret(): string {
    const secret = this.configService.get<string>('JWT_REFRESH_SECRET');

    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET no está configurado');
    }

    return secret;
  }

  private getAccessExpiresInSeconds(): number {
    const configured = this.configService.get<string>('JWT_ACCESS_EXPIRES');

    return configured
      ? this.parseExpiresInSeconds(configured)
      : this.parseExpiresInSeconds(JWT_ACCESS_EXPIRES_DEFAULT);
  }

  private getRefreshExpiresInSeconds(): number {
    const configured = this.configService.get<string>('JWT_REFRESH_EXPIRES');

    return configured
      ? this.parseExpiresInSeconds(configured)
      : this.parseExpiresInSeconds(JWT_REFRESH_EXPIRES_DEFAULT);
  }

  private parseExpiresInSeconds(expiresIn: string): number {
    const match = expiresIn.match(/^(\d+)([smhd])$/);

    if (!match) {
      return 7 * 24 * 60 * 60;
    }

    const value = Number(match[1]);
    const unit = match[2];
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return Math.floor((value * multipliers[unit]) / 1000);
  }
}
