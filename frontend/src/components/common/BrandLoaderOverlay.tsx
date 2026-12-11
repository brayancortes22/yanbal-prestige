import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useGlobalLoading } from '../../hooks/useGlobalLoading';
import { pulseRouteTransition } from '../../utils/loadingBus';
import { BrandLogo } from './BrandLogo';

/**
 * Sistema unificado de carga profesional:
 * 1) Cortina inicial transparente ZORVELA (claro u oscuro automático).
 * 2) Barra superior luminosa continua al navegar entre rutas o consultar datos.
 * 3) Cápsula especular de acción cuando el usuario envía/guarda una operación.
 */
export const BrandLoaderOverlay: React.FC = () => {
  const location = useLocation();
  const { readCount, mutationCount, routeActive, label, bootVisible } = useGlobalLoading();

  useEffect(() => {
    pulseRouteTransition(340);
  }, [location.pathname, location.search]);

  const showTopBar = routeActive || readCount > 0 || mutationCount > 0;
  const showActionPill = mutationCount > 0;

  return (
    <>
      {/* 1. Cortina elegante de apertura adaptable a Claro y Oscuro */}
      <div
        aria-hidden={!bootVisible}
        className={`pointer-events-none fixed inset-0 z-[130] flex flex-col items-center justify-center gap-4 bg-brand-cream dark:bg-[#140C0E] transition-opacity duration-500 ${
          bootVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="relative flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-brand-apricot/20 dark:border-brand-gold/20" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand-apricot border-r-brand-gold dark:border-t-brand-gold-soft dark:border-r-brand-apricot" />
          <BrandLogo variant="auto" size="sm" showTagline={false} iconOnly />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-stone-600 dark:text-brand-gold-soft">
          ZORVELA · Belleza &amp; Catálogo
        </span>
      </div>

      {/* 2. Barra superior continua de navegación y lecturas */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-[140] h-[3px] overflow-hidden transition-opacity duration-200 ${
          showTopBar ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="h-full w-1/2 animate-loader-slide rounded-full bg-gradient-to-r from-brand-apricot via-brand-gold to-brand-apricot shadow-[0_0_12px_rgba(232,93,54,0.65)]" />
      </div>

      {/* 3. Indicador profesional flotante en acciones/mutaciones */}
      {showActionPill && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 right-6 z-[135] animate-fadeIn"
        >
          <div className="specular-glass-warm flex items-center gap-3 rounded-full px-4 py-2.5 text-xs font-semibold text-stone-900 dark:text-[#FAF8F5] shadow-xl">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-apricot/25 border-t-brand-apricot dark:border-brand-gold/25 dark:border-t-brand-gold-soft" />
            <span>{label}</span>
          </div>
        </div>
      )}
    </>
  );
};
