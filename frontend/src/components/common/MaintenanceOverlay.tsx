import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Clock, RefreshCw, ShieldAlert, Wrench } from 'lucide-react';
import { BRAND_CONFIG } from '../../data/brandConfig';
import { BrandLogo } from './BrandLogo';
import type { MaintenanceStatusData } from '../admin/maintenance/MaintenanceSwitchCard';

interface BannerProps {
  active: boolean;
}

/** Barra superior visible únicamente cuando el Desarrollador verificado navega durante mantenimiento. */
export const DeveloperMaintenanceBanner: React.FC<BannerProps> = ({ active }) => {
  const location = useLocation();
  if (!active) return null;

  return (
    <div
      role="status"
      className="z-50 flex flex-wrap items-center justify-between gap-2 border-b border-amber-700 bg-amber-950 px-4 py-2 text-xs text-amber-100"
    >
      <div className="flex items-center gap-2 font-medium">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong>MODO MANTENIMIENTO ACTIVO:</strong> El público y el equipo tienen bloqueado el acceso; tú (Desarrollador) conservas control total.
        </span>
      </div>
      {location.pathname !== '/admin/mantenimiento' && (
        <Link
          to="/admin/mantenimiento"
          className="rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-bold text-stone-950 hover:bg-amber-400"
        >
          Ir a Mantenimiento
        </Link>
      )}
    </div>
  );
};

interface ScreenProps {
  status: MaintenanceStatusData;
  retrying: boolean;
  onRetry: () => void;
}

/**
 * Pantalla independiente de bloqueo por mantenimiento. Se renderiza en reemplazo
 * completo de las rutas y de la interfaz operativa para que no exista DOM oculto
 * manipulable desde el inspector del navegador.
 */
export const MaintenanceScreen: React.FC<ScreenProps> = ({ status, retrying, onRetry }) => (
  <main
    role="main"
    aria-labelledby="maintenance-heading"
    className="flex flex-1 items-center justify-center bg-brand-cream p-6 animate-fadeIn"
  >
    <div className="w-full max-w-lg space-y-5 rounded-3xl border border-stone-200 bg-white p-8 text-center shadow-2xl">
      <div className="flex justify-center">
        <BrandLogo variant="light" size="lg" showTagline={false} />
      </div>

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-700">
        <Wrench className="h-7 w-7" />
      </div>

      <div className="space-y-2">
        <span className="inline-block rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
          Mantenimiento Técnico en Curso
        </span>
        <h1 id="maintenance-heading" className="font-editorial text-2xl font-bold text-stone-900">
          Volvemos en unos minutos
        </h1>
        <p className="text-sm leading-relaxed text-stone-600">
          {status.message ||
            `Estamos realizando ajustes en ${BRAND_CONFIG.name} para ofrecerte una experiencia segura y sin errores.`}
        </p>
      </div>

      {status.estimatedReturnAt && (
        <div className="inline-flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2 text-xs font-semibold text-stone-700">
          <Clock className="h-4 w-4 text-orange-600" />
          <span>Retorno estimado: {new Date(status.estimatedReturnAt).toLocaleString('es-CO')}</span>
        </div>
      )}

      <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={retrying}
          onClick={onRetry}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-espresso px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-stone-800 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
          <span>Comprobar disponibilidad</span>
        </button>
        <Link
          to="/admin/login"
          className="inline-flex items-center justify-center rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-100"
        >
          Acceso Desarrollador
        </Link>
      </div>

      <p className="text-[11px] text-stone-400">
        Tu carrito de compras permanece guardado en este navegador.
      </p>
    </div>
  </main>
);
