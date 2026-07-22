import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { RolUsuario } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  const adminUser = {
    id: 'admin-user-id',
    email: 'admin@biblioteca.local',
    passwordHash: '',
    nombres: 'Administrador',
    apellidos: 'Sistema',
    isActivo: true,
    mustChangePassword: true,
    resetPasswordToken: null,
    resetPasswordExpires: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    asignaciones: [
      {
        id: 'asignacion-1',
        usuarioId: 'admin-user-id',
        rol: RolUsuario.ADMINISTRADOR,
        temaPrincipal: 'SISTEMA',
        createdAt: new Date(),
      },
    ],
  };

  const refreshTokens: Array<{
    id: string;
    usuarioId: string;
    tokenHash: string;
    expiresAt: Date;
    revokedAt: Date | null;
    createdAt: Date;
  }> = [];

  const prismaMock = {
    usuario: {
      findUnique: jest.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email === adminUser.email) {
          return adminUser;
        }

        if (where.id === adminUser.id) {
          return adminUser;
        }

        return null;
      }),
      findFirst: jest.fn(async () => null),
      update: jest.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => ({
        ...adminUser,
        ...data,
        id: where.id,
        asignaciones: adminUser.asignaciones,
      })),
    },
    refreshToken: {
      create: jest.fn(async ({ data }: { data: { usuarioId: string; tokenHash: string; expiresAt: Date } }) => {
        const token = {
          id: `refresh-${refreshTokens.length + 1}`,
          usuarioId: data.usuarioId,
          tokenHash: data.tokenHash,
          expiresAt: data.expiresAt,
          revokedAt: null,
          createdAt: new Date(),
        };
        refreshTokens.push(token);
        return token;
      }),
      findFirst: jest.fn(async ({ where }: { where: { usuarioId: string; tokenHash: string; revokedAt: null; expiresAt: { gt: Date } } }) =>
        refreshTokens.find(
          token =>
            token.usuarioId === where.usuarioId &&
            token.tokenHash === where.tokenHash &&
            token.revokedAt === null &&
            token.expiresAt > where.expiresAt.gt,
        ) ?? null,
      ),
      update: jest.fn(async ({ where, data }: { where: { id: string }; data: { revokedAt: Date } }) => {
        const token = refreshTokens.find(item => item.id === where.id);

        if (token) {
          token.revokedAt = data.revokedAt;
        }

        return token;
      }),
      updateMany: jest.fn(async () => ({ count: 0 })),
    },
  };

  beforeAll(async () => {
    adminUser.passwordHash = await bcrypt.hash('AdminTemp123!', 10);

    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        client: prismaMock,
        onModuleInit: jest.fn(),
        onModuleDestroy: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /auth/login autentica un administrador', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: adminUser.email,
        password: 'AdminTemp123!',
      })
      .expect(201);

    expect(response.body.accessToken).toBeDefined();
    expect(response.body.refreshToken).toBeDefined();
    expect(response.body.user.email).toBe(adminUser.email);
    expect(response.body.user.mustChangePassword).toBe(true);
    expect(response.body.user.asignaciones).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rol: RolUsuario.ADMINISTRADOR,
          temaPrincipal: 'SISTEMA',
        }),
      ]),
    );
  });

  it('POST /auth/login rechaza credenciales inválidas', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: adminUser.email,
        password: 'wrong-password',
      })
      .expect(401);
  });
});
