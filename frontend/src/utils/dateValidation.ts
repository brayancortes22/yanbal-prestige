/**
 * Utilidades de fecha/hora en horario local del navegador (evita desfase UTC vs Colombia -05:00)
 * y garantiza que ningún formulario permita publicar campañas, anuncios o eventos en el pasado.
 */
const pad2 = (n: number) => String(n).padStart(2, '0');

export const getMinLocalDate = (now = new Date()): string =>
  `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

export const getMinLocalDateTime = (now = new Date()): string =>
  `${getMinLocalDate(now)}T${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

export const isPastLocalDate = (dateYmd: string, now = new Date()): boolean => {
  if (!dateYmd) return false;
  const parsed = new Date(`${dateYmd.slice(0, 10)}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) return true;
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  return parsed < todayStart;
};

export const isPastDateTime = (isoOrLocal: string, now = new Date()): boolean => {
  if (!isoOrLocal) return false;
  const parsed = new Date(isoOrLocal);
  if (Number.isNaN(parsed.getTime())) return true;
  return parsed.getTime() < now.getTime();
};
