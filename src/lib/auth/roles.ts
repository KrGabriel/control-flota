export type Rol = "admin" | "consulta";

export const ROL_CONSULTA: Rol = "consulta";

export function rolDesdeUsuario(
  user: { app_metadata?: Record<string, unknown> } | null | undefined
): Rol {
  return user?.app_metadata?.role === ROL_CONSULTA ? "consulta" : "admin";
}

export function esSoloConsulta(rol: Rol): boolean {
  return rol === ROL_CONSULTA;
}
