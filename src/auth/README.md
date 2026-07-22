# Módulo Auth (pendiente)

Este directorio está reservado para la implementación de autenticación JWT + Passport.

## Estructura recomendada

```
auth/
├── auth.module.ts
├── auth.controller.ts
├── auth.service.ts
├── strategies/
│   └── jwt.strategy.ts
├── guards/
│   ├── jwt-auth.guard.ts
│   └── roles.guard.ts
├── decorators/
│   ├── current-user.decorator.ts
│   └── roles.decorator.ts
└── dto/
    ├── login.dto.ts
    └── register.dto.ts
```

## Variables de entorno requeridas

- `JWT_SECRET`
- `JWT_REFRESH_SECRET`

## Integración en AppModule

```typescript
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // ...
    AuthModule,
  ],
})
export class AppModule {}
```

## Referencia

Consulta el proyecto hermano `biblioteca-legal-backend` en `src/auth/` para el patrón completo.

## Dependencias ya instaladas

- `@nestjs/jwt`
- `@nestjs/passport`
- `passport`
- `passport-jwt`
- `bcrypt`

Swagger ya expone Bearer auth en `/api/docs`.
