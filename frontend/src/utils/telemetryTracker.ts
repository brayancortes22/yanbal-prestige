import { buildApiUrl, isApiConfigured } from './apiBase';

const SESSION_KEY = 'yp_telemetry_sid';
const MAX_BATCH = 8;
const FLUSH_MS = 3000;

export type TelemetryCategory =
  | 'navigation'
  | 'action'
  | 'download'
  | 'invoice'
  | 'publish'
  | 'js_error'
  | 'api_error'
  | 'maintenance';

export type TelemetrySeverity = 'info' | 'warning' | 'error' | 'critical';

export interface TelemetryTrackInput {
  category: TelemetryCategory;
  action: string;
  route?: string;
  detail?: string;
  severity?: TelemetrySeverity;
  metadata?: Record<string, unknown>;
}

interface QueuedEvent {
  sessionId: string;
  category: TelemetryCategory;
  severity: TelemetrySeverity;
  route: string;
  actionName: string;
  detail?: string;
  metadataJson?: string;
}

const getSessionId = (): string => {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated = `anon_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return 'anon_session';
  }
};

const scrubText = (raw?: string, maxLen = 600): string | undefined => {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, 'Bearer [REDACTADO]')
    .replace(/\b(password|clave|token|secret|jwt|pin)\s*[:=]\s*[^\s,"}]+/gi, '$1=[REDACTADO]')
    .trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
};

let queue: QueuedEvent[] = [];
let flushTimer: number | null = null;
let listenersInstalled = false;
let lastRouteKey = '';
let lastRouteAt = 0;

export const flushTelemetryQueue = (): void => {
  if (flushTimer !== null) {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!isApiConfigured() || queue.length === 0) return;

  const batch = queue.slice(0, 25);
  queue = queue.slice(25);

  const token =
    localStorage.getItem('yanbal_auth_token') || localStorage.getItem('auth_token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  void fetch(buildApiUrl('/api/Telemetry/events'), {
    method: 'POST',
    headers,
    body: JSON.stringify({ events: batch }),
    keepalive: true,
  }).catch(() => {
    // La telemetría jamás interrumpe la experiencia del usuario
  });
};

export const trackActivity = (input: TelemetryTrackInput): void => {
  if (typeof window === 'undefined' || !isApiConfigured()) return;

  const currentRoute = input.route || window.location.pathname || '/';
  const metadataJson = input.metadata
    ? scrubText(JSON.stringify(input.metadata), 1800)
    : undefined;

  queue.push({
    sessionId: getSessionId(),
    category: input.category,
    severity: input.severity || (input.category.includes('error') ? 'error' : 'info'),
    route: currentRoute.slice(0, 200),
    actionName: input.action.slice(0, 100),
    detail: scrubText(input.detail, 700),
    metadataJson,
  });

  if (queue.length >= MAX_BATCH) {
    flushTelemetryQueue();
    return;
  }

  if (flushTimer === null) {
    flushTimer = window.setTimeout(flushTelemetryQueue, FLUSH_MS);
  }
};

export const trackRouteView = (pathname: string): void => {
  const now = Date.now();
  if (pathname === lastRouteKey && now - lastRouteAt < 1500) return;
  lastRouteKey = pathname;
  lastRouteAt = now;

  trackActivity({
    category: 'navigation',
    action: 'VISTA_RUTA',
    route: pathname,
    detail: `Navegó a ${pathname}`,
    severity: 'info',
  });
};

export type BackendAvailabilityReason = 'offline' | 'db_unavailable' | 'maintenance';

export interface BackendStatusSignal {
  online: boolean;
  reason?: BackendAvailabilityReason;
  message?: string;
}

export const MAINTENANCE_CHANNEL_NAME = 'zorvela_maintenance';
export const MAINTENANCE_SYNC_KEY = 'yp_maintenance_sync';

export const dispatchMaintenanceSignal = (payload: {
  active: boolean;
  message?: string;
  estimatedReturnAt?: string | null;
}): void => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('zorvela:maintenance', { detail: payload }));
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(MAINTENANCE_CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    }
    localStorage.setItem(MAINTENANCE_SYNC_KEY, String(Date.now()));
  } catch {
    // Ignorar si BroadcastChannel o storage están restringidos
  }
};

export const dispatchBackendStatusSignal = (payload: BackendStatusSignal): void => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('zorvela:backend-status', { detail: payload }));
};

const isTransientHmrError = (message: string, filename = ''): boolean => {
  if (!import.meta.env.DEV) return false;
  if (filename.includes('?t=')) return true;
  return /(?:debe usarse dentro de|must be used within)\s+\w+Provider/i.test(message);
};

export const installGlobalErrorListeners = (): void => {
  if (typeof window === 'undefined' || listenersInstalled) return;
  listenersInstalled = true;

  window.addEventListener('error', (ev) => {
    const message = ev.message || 'Error en script';
    const filename = ev.filename || 'app';
    if (isTransientHmrError(message, filename)) return;
    trackActivity({
      category: 'js_error',
      severity: 'error',
      action: 'JS_RUNTIME_ERROR',
      detail: `${message} (${filename}:${ev.lineno || 0})`,
    });
  });

  window.addEventListener('unhandledrejection', (ev) => {
    const reason =
      ev.reason instanceof Error
        ? ev.reason.message
        : typeof ev.reason === 'string'
          ? ev.reason
          : 'Promesa rechazada sin capturar';
    if (isTransientHmrError(reason)) return;
    trackActivity({
      category: 'js_error',
      severity: 'error',
      action: 'UNHANDLED_PROMISE',
      detail: reason,
    });
  });

  window.addEventListener('pagehide', () => flushTelemetryQueue());
};
