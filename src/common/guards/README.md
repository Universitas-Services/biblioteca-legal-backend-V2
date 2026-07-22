# Guards compartidos (pendiente)

Guards reutilizables entre módulos. Ejemplos a implementar:

| Guard | Propósito |
|-------|-----------|
| `JwtAuthGuard` | Validar token Bearer JWT |
| `RolesGuard` | Autorización por rol (`@Roles()`) |

## Uso esperado

```typescript
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@Get('admin-only')
findAll() {
  return this.service.findAll();
}
```

Referencia: `biblioteca-legal-backend/src/auth/guards/`
