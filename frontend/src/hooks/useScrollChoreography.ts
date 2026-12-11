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
 * Calcula el progreso continuo entre secciones `[data-stage-section]`, actualiza
 * capas `[data-parallax-speed]` en GPU sin provocar re-renders en React y activa
 * `.is-revealed` en bloques `.stage-reveal`.
 */
export function useScrollChoreography(reducedMotion: boolean, refreshKey?: unknown) {
  const stageRef = useRef<ScrollStageSnapshot>({
    progress: 0,
    darkFactor: 0,
    sectionKeys: ['hero'],
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const getSections = () =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-stage-section]'));

    const syncSectionKeys = () => {
      const sections = getSections();
      if (sections.length === 0) return;
      stageRef.current.sectionKeys = sections.map((sec) => {
        const attr = sec.dataset.stageCategory || sec.dataset.stageSection;
        if (attr === 'videos' || attr === 'catalog' || attr === 'none') return 'none';
        return resolveStageSubjectKey(attr);
      });
    };

    const updateScroll = () => {
      const sections = getSections();
      if (sections.length === 0) return;

      const vh = Math.max(window.innerHeight, 1);
      const viewportMid = vh * 0.48;

      let progress = 0;
      let darkTarget = 0;

      for (let i = 0; i < sections.length; i++) {
        const rect = sections[i].getBoundingClientRect();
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
          const nextRect = sections[i + 1].getBoundingClientRect();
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

      if (reducedMotion) return;

      const parallaxEls = document.querySelectorAll<HTMLElement>('[data-parallax-speed]');
      parallaxEls.forEach((el) => {
        const speed = Number.parseFloat(el.dataset.parallaxSpeed || '0');
        const rot = Number.parseFloat(el.dataset.parallaxRotate || '0');
        const host = el.closest<HTMLElement>('[data-stage-section]') || el;
        const rect = host.getBoundingClientRect();
        const normalized = (viewportMid - (rect.top + rect.height * 0.5)) / vh;
        const clamped = Math.max(-1.2, Math.min(1.2, normalized));
        const ty = clamped * speed * 115;
        const angle = clamped * rot;
        el.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg)`;
      });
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

    syncSectionKeys();
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
      observer?.disconnect();
    };
  }, [reducedMotion, refreshKey]);

  return stageRef;
}
