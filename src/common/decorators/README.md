# Decorators compartidos (pendiente)

Decorators reutilizables entre módulos. Ejemplos a implementar:

| Decorator | Propósito |
|-----------|-----------|
| `@CurrentUser()` | Inyectar usuario autenticado del request |
| `@Roles(...roles)` | Metadata de roles para `RolesGuard` |

## Uso esperado

```typescript
@Get('profile')
getProfile(@CurrentUser() user: JwtPayload) {
  return this.usersService.getProfile(user.sub);
}
```

Referencia: `biblioteca-legal-backend/src/auth/decorators/`
