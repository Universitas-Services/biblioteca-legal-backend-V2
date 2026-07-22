import { RolUsuario } from '@prisma/client';

export interface AsignacionPayload {
  rol: RolUsuario;
  temaPrincipal: string;
}

export interface JwtPayload {
  sub: string;
  email: string;
  mustChangePassword: boolean;
  asignaciones: AsignacionPayload[];
}
