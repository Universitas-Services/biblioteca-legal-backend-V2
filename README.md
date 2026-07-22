# Backend Biblioteca EP

Backend modular con **NestJS 11**, **TypeScript**, **Prisma** y **PostgreSQL**. Arquitectura base alineada con `biblioteca-legal-backend`, con módulo de autenticación de usuarios internos implementado.

## Stack

| Capa | Tecnología |
|------|------------|
| Runtime | Node.js ≥ 20.11 |
| Framework | NestJS 11 + Express |
| ORM | Prisma 5.22 |
| BD | PostgreSQL 15 |
| Validación | class-validator + class-transformer |
| API docs | Swagger en `/api/docs` |
| Eventos | @nestjs/event-emitter |
| Testing | Jest + Supertest |
| Calidad | ESLint + Prettier + Husky |

## Arquitectura

```
HTTP → Controller → Service → PrismaService.client → PostgreSQL
```

Cada feature futura sigue:

```
src/{feature}/
├── {feature}.module.ts
├── {feature}.controller.ts
├── {feature}.service.ts
└── dto/
```

**Infraestructura activa:** ConfigModule, EventEmitterModule, PrismaModule, AuthModule, UsersModule, health check.

**Pendiente:** integraciones GCS/Cloudinary/Resend, módulos de dominio.

## Requisitos

- Node.js ≥ 20.11
- npm ≥ 10.8
- Docker (PostgreSQL local)

## Desarrollo local

### 1. Variables de entorno

```bash
cp .env.example .env
```

### 2. Base de datos

```bash
docker compose up -d
```

Postgres queda en `localhost:5434`, base `biblioteca_ep`.

### 3. Dependencias y migraciones

```bash
npm install
npm run prisma:generate
npm run prisma:migrate:local
```

El script `prisma:migrate:local` usa `scripts/run-prisma-local.mjs` para no sobrescribir `DATABASE_URL` de producción.

### 4. Arrancar la API

```bash
npm run start:dev
```

- Health check: `GET http://localhost:3000/`
- Swagger: `http://localhost:3000/api/docs`

## Scripts útiles

| Script | Descripción |
|--------|-------------|
| `npm run start:dev` | Servidor con hot reload |
| `npm run build` | Compilar a `dist/` |
| `npm run lint` | ESLint |
| `npm run test` | Tests unitarios |
| `npm run test:e2e` | Tests e2e |
| `npm run prisma:generate` | Generar cliente Prisma |
| `npm run prisma:migrate:local` | Migraciones contra Postgres local |
| `npm run prisma:deploy` | Migraciones en producción |
| `npm run seed:admin` | Crear el primer administrador (tema `SISTEMA`) |

## Flujo de ramas (GitHub)

Repo: [Universitas-Services/biblioteca-legal-backend-V2](https://github.com/Universitas-Services/biblioteca-legal-backend-V2)

| Rama | Uso |
|------|-----|
| `main` | Estable; solo merges vía PR desde `dev` |
| `dev` | Integración diaria del equipo |
| `feat/...` | Features puntuales (ej. `feat/auth`, `feat/curaduria`) |

Flujo típico:

1. `git checkout dev && git pull origin dev`
2. `git checkout -b feat/nombre-corto`
3. Commit y `git push -u origin feat/nombre-corto`
4. Abrir PR hacia `dev` (`gh pr create --base dev`)
5. Cuando `dev` esté listo para release: PR `dev` → `main`

CI (lint, test, build) corre en push/PR a `main` y `dev`. **No** hay deploy a Render en esta fase.

## Despliegue

### Docker (aplicación + migraciones)

```bash
docker build -t backend-biblioteca-ep .
docker run -p 3000:3000 --env-file .env backend-biblioteca-ep
```

El contenedor ejecuta `prisma migrate deploy` antes de `start:prod`.

### Render

1. Crea un **Web Service** Node 20 y una **PostgreSQL** en Render.
2. Usa `render.yaml` como referencia de blueprint.
3. Variables mínimas: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `CORS_ORIGINS`.
4. Build: `npm ci && npx prisma generate && npm run build`
5. Pre-deploy: `npx prisma migrate deploy`
6. Start: `npm run start:prod`

### CI (GitHub Actions)

El workflow `.github/workflows/ci.yml` ejecuta lint, test y build en push/PR a `main` y `dev`.

Deploy a Render está preparado en el workflow (comentado). Activarlo solo cuando corresponda.

## Convenciones

- Acceso a datos vía `PrismaService.client` (sin capa repository).
- DTOs con `class-validator` para entrada/salida.
- Guards y decorators compartidos en `src/common/`.
- Auth/JWT en `src/auth/`; alta de usuarios internos en `src/users/` (solo `ADMINISTRADOR`).
- Nuevos módulos se registran en `src/app.module.ts`.

## Próximos pasos sugeridos

1. Añadir modelos Prisma y migraciones por dominio.
2. Crear módulos de feature siguiendo el patrón controller/service/dto.
3. Integrar GCS, Cloudinary o Resend según necesidad.

## Referencia

Proyecto hermano: `biblioteca-legal-backend` (misma arquitectura, con dominio implementado).
