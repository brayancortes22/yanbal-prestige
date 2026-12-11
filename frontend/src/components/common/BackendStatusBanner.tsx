import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { RefreshCw, WifiOff, X } from 'lucide-react';
import { api, BACKEND_OFFLINE_MESSAGE, isApiConfigured } from '../../services/api';
import { isOperationalRoute } from '../../utils/routeScope';
import type { BackendStatusSignal } from '../../utils/telemetryTracker';

/**
 * Aviso operativo no bloqueante cuando el servidor (.NET API) está apagado
 * o cuando MySQL responde indisponible (HTTP 503). Se limita a rutas
 * internas (/admin/*, /consultora/*, /recuperar-clave) para no exponer
 * diagnósticos de infraestructura al usuario final en la tienda pública.
 */
export const BackendStatusBanner: React.FC = () => {
  const { pathname } = useLocation();
  const isVisibleScope = isOperationalRoute(pathname);
  const [offlineState, setOfflineState] = useState<BackendStatusSignal | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const probeHealth = useCallback(async () => {
    if (!isApiConfigured()) return;
    setRetrying(true);
    try {
      const health = await api.checkHealth();
      if (health?.status) {
        setOfflineState(null);
        setDismissed(false);
      }
    } finally {
      setRetrying(false);
    }
  }, []);

  useEffect(() => {
    const onStatus = (ev: Event) => {
      const detail = (ev as CustomEvent<BackendStatusSignal>).detail;
      if (!detail) return;
      if (detail.online) {
        setOfflineState(null);
        setDismissed(false);
      } else {
        setOfflineState(detail);
        setDismissed(false);
      }
    };

    window.addEventListener('zorvela:backend-status', onStatus);
    return () => window.removeEventListener('zorvela:backend-status', onStatus);
  }, []);

  useEffect(() => {
    if (!isVisibleScope || !offlineState || offlineState.online) return;
    const timer = window.setInterval(() => {
      void probeHealth();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [isVisibleScope, offlineState, probeHealth]);

  if (!isVisibleScope || !offlineState || offlineState.online || dismissed) return null;

  const isDbDown = offlineState.reason === 'db_unavailable';
  const headline = isDbDown
    ? 'Base de datos temporalmente no disponible:'
    : 'Sin conexión con el servidor:';

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-rose-950 text-rose-50 border-b border-rose-800 px-4 py-2.5 text-xs z-50"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <WifiOff className="w-4 h-4 text-rose-300 shrink-0" />
          <p className="leading-snug">
            <strong>{headline}</strong>{' '}
            <span>{offlineState.message || BACKEND_OFFLINE_MESSAGE}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={retrying}
            onClick={() => void probeHealth()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-100 text-rose-950 hover:bg-white px-3 py-1 text-[11px] font-bold disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${retrying ? 'animate-spin' : ''}`} />
            {retrying ? 'Verificando...' : 'Reintentar'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Ocultar aviso de conexión"
            className="rounded-lg p-1 text-rose-200 hover:bg-rose-900 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
