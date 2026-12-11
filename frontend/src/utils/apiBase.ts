const RAW_API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const LOCAL_LOOPBACK_API_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

const isUsingLanProxy = (): boolean =>
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  LOCAL_LOOPBACK_API_RE.test(RAW_API_URL) &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1';

/** Indica si el entorno tiene backend configurado (incluso bajo proxy LAN en dev). */
export const isApiConfigured = (): boolean => Boolean(RAW_API_URL);

/** En LAN Wi-Fi local (ej. celular en casa) usa proxy mismo-origen de Vite (`''`). */
export const getApiBaseUrl = (): string => (isUsingLanProxy() ? '' : RAW_API_URL);

/** Construye la URL efectiva para un endpoint (`/api/...`, `/health`, `/uploads/...`). */
export const buildApiUrl = (path: string): string => `${getApiBaseUrl()}${path}`;

/** Adapta URLs `/uploads/...` guardadas con `localhost` cuando se navega desde LAN. */
export const resolveMediaUrl = (url: string): string => {
  if (!url) return url;
  if (isUsingLanProxy()) {
    return url.replace(/^https?:\/\/(?:localhost|127\.0\.0\.1):\d+(\/uploads\/)/i, '$1');
  }
  return url;
};
