import { useEffect, useRef } from 'react';

export interface PointerState {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  active: boolean;
}

/**
 * Rastrea el puntero normalizado [-1..1] sin provocar re-renders en React.
 * Se desactiva automáticamente si el dispositivo prefiere movimiento reducido.
 */
export function usePointerParallax(reducedMotion: boolean) {
  const pointerRef = useRef<PointerState>({
    tx: 0,
    ty: 0,
    sx: 0,
    sy: 0,
    active: false,
  });

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    if (window.matchMedia('(hover: none)').matches) return;

    const onMove = (ev: PointerEvent) => {
      const nx = (ev.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (ev.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerRef.current.tx = Math.max(-1, Math.min(1, nx));
      pointerRef.current.ty = Math.max(-1, Math.min(1, ny));
      pointerRef.current.active = true;
    };

    const onLeave = () => {
      pointerRef.current.tx = 0;
      pointerRef.current.ty = 0;
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
    };
  }, [reducedMotion]);

  return pointerRef;
}
