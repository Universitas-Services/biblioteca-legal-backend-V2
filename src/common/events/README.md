# Eventos de dominio (pendiente)

Clases de eventos para `@nestjs/event-emitter`.

`EventEmitterModule` ya está registrado en `AppModule`. Ejemplo futuro:

```typescript
// common/events/documento-publicado.event.ts
export class DocumentoPublicadoEvent {
  constructor(public readonly documentoId: string) {}
}

// En un servicio:
this.eventEmitter.emit('documento.publicado', new DocumentoPublicadoEvent(id));

// En un listener:
@OnEvent('documento.publicado')
handleDocumentoPublicado(event: DocumentoPublicadoEvent) { ... }
```

Referencia: `biblioteca-legal-backend/src/common/events/`
