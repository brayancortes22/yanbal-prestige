import { useEffect, useRef, useState } from 'react';
import { resolveStageSubjectKey, type StageSubjectKey } from '../data/homeStageSubjects';

export interface ScrollStageSnapshot {
  progress: number;
  darkFactor: number;
  sectionKeys: Array<StageSubjectKey | 'none'>;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Calcula progreso continuo sin provocar layout thrashing:
 * agrupa lecturas DOM (`getBoundingClientRect`) y luego escrituras GPU (`transform`),
 * coalesceado en un único `requestAnimationFrame` por cuadro.
 */
export function useScrollChoreography(reducedMotion: boolean, refreshKey?: unknown) {
  const stageRef = useRef<ScrollStageSnapshot>({
    progress: 0,
    darkFactor: 0,
    sectionKeys: ['hero'],
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-stage-section]'));
    const parallaxItems = Array.from(
      document.querySelectorAll<HTMLElement>('[data-parallax-speed]')
    ).map((el) => ({
      el,
      speed: Number.parseFloat(el.dataset.parallaxSpeed || '0'),
      rot: Number.parseFloat(el.dataset.parallaxRotate || '0'),
      host: el.closest<HTMLElement>('[data-stage-section]') || el,
    }));

    if (sections.length > 0) {
      stageRef.current.sectionKeys = sections.map((sec) => {
        const attr = sec.dataset.stageCategory || sec.dataset.stageSection;
        if (attr === 'videos' || attr === 'catalog' || attr === 'none') return 'none';
        return resolveStageSubjectKey(attr);
      });
    }

    let isMobile =
      window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
    let vh = Math.max(window.innerHeight, 1);
    let scrollRafId = 0;

    const runUpdate = () => {
      scrollRafId = 0;
      if (sections.length === 0) return;

      // Fase 1: Lectura DOM pura
      const secRects = sections.map((sec) => sec.getBoundingClientRect());
      const parallaxRects =
        !reducedMotion && !isMobile
          ? parallaxItems.map((item) => item.host.getBoundingClientRect())
          : null;

      // Fase 2: Cálculo en memoria
      const viewportMid = vh * 0.48;
      let progress = 0;
      let darkTarget = 0;

      for (let i = 0; i < sections.length; i++) {
        const rect = secRects[i];
        const isDark = sections[i].dataset.stageTheme === 'dark';

        if (i === 0 && rect.top >= 0) {
          progress = 0;
          darkTarget = isDark ? 1 : 0;
          break;
        }
        if (rect.top <= viewportMid && rect.bottom >= viewportMid) {
          const span = Math.max(rect.height, 1);
          const localFrac = Math.max(0, Math.min(1, (viewportMid - rect.top) / span));
          progress = i + localFrac * 0.45;
          darkTarget = isDark ? 1 : 0;
          break;
        }
        if (i < sections.length - 1) {
          const nextRect = secRects[i + 1];
          if (rect.bottom < viewportMid && nextRect.top > viewportMid) {
            const gap = Math.max(nextRect.top - rect.bottom, 1);
            const gapFrac = (viewportMid - rect.bottom) / gap;
            progress = i + 0.45 + gapFrac * 0.55;
            const nextDark = sections[i + 1].dataset.stageTheme === 'dark' ? 1 : 0;
            darkTarget = (isDark ? 1 : 0) * (1 - gapFrac) + nextDark * gapFrac;
            break;
          }
        }
        if (i === sections.length - 1 && rect.top < viewportMid) {
          progress = i;
          darkTarget = isDark ? 1 : 0;
        }
      }

      stageRef.current.progress = progress;
      stageRef.current.darkFactor = darkTarget;

      if (!parallaxRects) return;

      // Fase 3: Escrituras CSS agrupadas
      for (let i = 0; i < parallaxItems.length; i++) {
        const { el, speed, rot } = parallaxItems[i];
        const rect = parallaxRects[i];
        const normalized = (viewportMid - (rect.top + rect.height * 0.5)) / vh;
        const clamped = Math.max(-1.2, Math.min(1.2, normalized));
        const ty = clamped * speed * 115;
        const angle = clamped * rot;
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg)`;
      }
    };

    const scheduleUpdate = () => {
      if (!scrollRafId) scrollRafId = window.requestAnimationFrame(runUpdate);
    };

    const onResize = () => {
      const nextH = Math.max(window.innerHeight, 1);
      isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
      if (!isMobile || Math.abs(nextH - vh) > 120) vh = nextH;
      scheduleUpdate();
    };

    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('.stage-reveal'));
    let observer: IntersectionObserver | null = null;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
      );
      revealEls.forEach((el) => observer?.observe(el));
    }

    runUpdate();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', onResize);
      if (scrollRafId) window.cancelAnimationFrame(scrollRafId);
      observer?.disconnect();
    };
  }, [reducedMotion, refreshKey]);

  return stageRef;
}
