# Arquitectura del Módulo de Autenticación y Autorización (RBAC Avanzado)
**Proyecto:** Ecosistema Jurídico Inteligente Universitas - Biblioteca Legal
**Stack:** NestJS, Prisma, PostgreSQL, JWT

## 1. Contexto y Lógica de Negocio
El sistema no utiliza un esquema de roles tradicional plano. [cite_start]Implementa un modelo de **Asignaciones Funcionales**[cite: 129, 308]. 
[cite_start]Un usuario interno no tiene un "rol global", sino que posee un "llavero de asignaciones"[cite: 130]. Cada asignación funcional está compuesta estrictamente por dos elementos:
1. [cite_start]Un **Rol** (Ej: Coordinador de Curaduría)[cite: 131, 133, 309].
2. [cite_start]Un **Tema Principal** (Ej: Derecho Urbanístico)[cite: 131, 132, 309].

[cite_start]Un mismo usuario puede tener múltiples asignaciones activas simultáneamente[cite: 134, 310]. 

### [cite_start]Roles Oficiales del Sistema [cite: 118-128]
- [cite_start]Curador [cite: 120]
- [cite_start]Coordinador de Curaduría [cite: 121]
- [cite_start]Revisor [cite: 122]
- [cite_start]Supervisor Jurídico [cite: 123]
- [cite_start]Supervisor Editorial [cite: 124]
- [cite_start]Supervisor SEO [cite: 125]
- [cite_start]Administrador [cite: 126]
- [cite_start]Gestor de Agentes IA [cite: 127]

---

## 2. Esquema de Base de Datos (Prisma)

```prisma
// Esquema para el Módulo Auth y Usuarios

model Usuario {
  id                   String    @id @default(uuid())
  email                String    @unique
  passwordHash         String
  nombres              String
  apellidos            String
  isActivo             Boolean   @default(true)
  
  // Recuperación de contraseña
  resetPasswordToken   String?
  resetPasswordExpires DateTime?

  // Relación uno a muchos con el llavero de permisos
  asignaciones         AsignacionFuncional[]

  createdAt            DateTime  @default(now())
  updatedAt            DateTime  @updatedAt
}

model AsignacionFuncional {
  id              String   @id @default(uuid())
  usuarioId       String
  usuario         Usuario  @relation(fields: [usuarioId], references: [id], onDelete: Cascade)
  
  rol             RolUsuario 
  temaPrincipal   String     // Ej: "Derecho Urbanístico"
  
  // Evita que se asigne exactamente el mismo rol y tema a la misma persona dos veces
  @@unique([usuarioId, rol, temaPrincipal]) 
}

enum RolUsuario {
  CURADOR
  COORDINADOR_CURADURIA
  REVISOR
  SUPERVISOR_JURIDICO
  SUPERVISOR_EDITORIAL
  SUPERVISOR_SEO
  ADMINISTRADOR
  GESTOR_IA
}