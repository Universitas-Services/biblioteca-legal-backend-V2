import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { RolUsuario } from '@prisma/client';
import { generateTemporaryPassword, hashPassword } from '../common/utils/password.util';
import { AuthService } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { AddAsignacionDto, CreateUserDto, UpdateUserDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async create(dto: CreateUserDto) {
    const email = dto.email.toLowerCase();
    const existing = await this.prisma.client.usuario.findUnique({
      where: { email },
    });

    if (existing) {
      throw new ConflictException('El correo ya está registrado');
    }

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await hashPassword(temporaryPassword);

    const usuario = await this.prisma.client.usuario.create({
      data: {
        email,
        passwordHash,
        nombres: dto.nombres,
        apellidos: dto.apellidos,
        mustChangePassword: true,
        asignaciones: {
          create: dto.asignaciones.map(asignacion => ({
            rol: asignacion.rol,
            temaPrincipal: asignacion.temaPrincipal,
          })),
        },
      },
      include: { asignaciones: true },
    });

    return {
      user: this.mapUser(usuario),
      temporaryPassword,
    };
  }

  async findAll() {
    const usuarios = await this.prisma.client.usuario.findMany({
      include: { asignaciones: true },
      orderBy: { createdAt: 'desc' },
    });

    return usuarios.map(usuario => this.mapUser(usuario));
  }

  async findOne(id: string) {
    const usuario = await this.prisma.client.usuario.findUnique({
      where: { id },
      include: { asignaciones: true },
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return this.mapUser(usuario);
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.ensureUserExists(id);

    const usuario = await this.prisma.client.usuario.update({
      where: { id },
      data: {
        nombres: dto.nombres,
        apellidos: dto.apellidos,
        isActivo: dto.isActivo,
      },
      include: { asignaciones: true },
    });

    return this.mapUser(usuario);
  }

  async regeneratePassword(id: string) {
    await this.ensureUserExists(id);

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await hashPassword(temporaryPassword);

    const usuario = await this.prisma.client.usuario.update({
      where: { id },
      data: {
        passwordHash,
        mustChangePassword: true,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
      include: { asignaciones: true },
    });

    await this.authService.revokeAllRefreshTokens(id);

    return {
      user: this.mapUser(usuario),
      temporaryPassword,
    };
  }

  async addAsignacion(id: string, dto: AddAsignacionDto) {
    await this.ensureUserExists(id);

    try {
      await this.prisma.client.asignacionFuncional.create({
        data: {
          usuarioId: id,
          rol: dto.rol,
          temaPrincipal: dto.temaPrincipal,
        },
      });
    } catch {
      throw new ConflictException('La asignación ya existe para este usuario');
    }

    return this.findOne(id);
  }

  async removeAsignacion(id: string, asignacionId: string) {
    await this.ensureUserExists(id);

    const asignacion = await this.prisma.client.asignacionFuncional.findFirst({
      where: {
        id: asignacionId,
        usuarioId: id,
      },
    });

    if (!asignacion) {
      throw new NotFoundException('Asignación no encontrada');
    }

    await this.prisma.client.asignacionFuncional.delete({
      where: { id: asignacionId },
    });

    return this.findOne(id);
  }

  private async ensureUserExists(id: string): Promise<void> {
    const usuario = await this.prisma.client.usuario.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }
  }

  private mapUser(usuario: {
    id: string;
    email: string;
    nombres: string;
    apellidos: string;
    isActivo: boolean;
    mustChangePassword: boolean;
    createdAt: Date;
    updatedAt: Date;
    asignaciones: {
      id: string;
      rol: RolUsuario;
      temaPrincipal: string;
    }[];
  }) {
    return {
      id: usuario.id,
      email: usuario.email,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      isActivo: usuario.isActivo,
      mustChangePassword: usuario.mustChangePassword,
      asignaciones: usuario.asignaciones.map(asignacion => ({
        id: asignacion.id,
        rol: asignacion.rol,
        temaPrincipal: asignacion.temaPrincipal,
      })),
      createdAt: usuario.createdAt,
      updatedAt: usuario.updatedAt,
    };
  }
}
