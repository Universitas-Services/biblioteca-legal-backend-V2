# Exception filters (pendiente)

Filtros globales opcionales para unificar respuestas de error HTTP.

Ejemplo futuro: `HttpExceptionFilter` o `AllExceptionsFilter` registrado en `main.ts`:

```typescript
app.useGlobalFilters(new AllExceptionsFilter());
```

Por ahora NestJS usa sus excepciones HTTP estándar.
