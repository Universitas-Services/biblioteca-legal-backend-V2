import { PrismaClient, RolUsuario } from '@prisma/client';
import {
  generateTemporaryPassword,
  hashPassword,
} from '../src/common/utils/password.util';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@biblioteca.local').toLowerCase();
  const configuredPassword = process.env.SEED_ADMIN_PASSWORD;
  const temporaryPassword = configuredPassword ?? generateTemporaryPassword();

  const existing = await prisma.usuario.findUnique({
    where: { email },
  });

  if (existing) {
    // eslint-disable-next-line no-console
    console.log(`[seed] El administrador ${email} ya existe. No se realizaron cambios.`);
    return;
  }

  const passwordHash = await hashPassword(temporaryPassword);

  await prisma.usuario.create({
    data: {
      email,
      passwordHash,
      nombres: 'Administrador',
      apellidos: 'Sistema',
      mustChangePassword: true,
      asignaciones: {
        create: {
          rol: RolUsuario.ADMINISTRADOR,
          temaPrincipal: 'SISTEMA',
        },
      },
    },
  });

  // eslint-disable-next-line no-console
  console.log('[seed] Administrador creado correctamente.');
  // eslint-disable-next-line no-console
  console.log(`[seed] Email: ${email}`);
  // eslint-disable-next-line no-console
  console.log(`[seed] Contraseña temporal: ${temporaryPassword}`);
  // eslint-disable-next-line no-console
  console.log('[seed] Debe cambiar la contraseña en el primer acceso.');
}

main()
  .catch(error => {
    // eslint-disable-next-line no-console
    console.error('[seed] Error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
