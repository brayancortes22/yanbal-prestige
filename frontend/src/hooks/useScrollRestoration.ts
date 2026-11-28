import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const STORAGE_PREFIX = 'yp_scroll:';

/**
 * Guarda y restaura la posición de scroll por ruta (`pathname + search`) en
 * `sessionStorage` para que recargar la página o volver atrás conserve el
 * punto exacto donde estaba el usuario.
 */
export const useScrollRestoration = () => {
  const { pathname, search } = useLocation();
  const routeKey = `${STORAGE_PREFIX}${pathname}${search}`;

  useEffect(() => {
    const saved = sessionStorage.getItem(routeKey);
    const targetY = saved ? Number(saved) : 0;

    if (Number.isFinite(targetY) && targetY > 0) {
      const raf = requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
      // Segundo intento breve por si el catálogo o imágenes async terminan de renderizar
      const timer = window.setTimeout(() => {
        if (Math.abs(window.scrollY - targetY) > 40) {
          window.scrollTo({ top: targetY, behavior: 'auto' });
        }
      }, 220);

      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    return undefined;
  }, [routeKey]);

  useEffect(() => {
    let timer: number | null = null;

    const persist = () => {
      try {
        sessionStorage.setItem(routeKey, String(Math.round(window.scrollY)));
      } catch {
        // Ignorar si sessionStorage está lleno o bloqueado
      }
    };

    const handleScroll = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        persist();
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('beforeunload', persist);

    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('beforeunload', persist);
    };
  }, [routeKey]);
};
