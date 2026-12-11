/** Identifica rutas operativas internas donde se muestran avisos técnicos al equipo. */
export const isOperationalRoute = (pathname: string): boolean =>
  pathname === '/recuperar-clave' ||
  pathname === '/admin' ||
  pathname.startsWith('/admin/') ||
  pathname === '/consultora' ||
  pathname.startsWith('/consultora/');
