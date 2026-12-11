import React, { useEffect, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/useScrollChoreography';

export interface ScrollStageChapter {
  sectionKey: string;
  number: string;
  label: string;
  note?: string;
}

interface ScrollContextStageProps {
  chapters: ScrollStageChapter[];
}

/**
 * Medallón botánico contextual sincronizado con el scroll.
 * Responde al capítulo activo en móvil, tablet y escritorio y gira suavemente
 * la flor de camelia al avanzar la lectura, replicando la vitalidad del Home.
 */
export const ScrollContextStage: React.FC<ScrollContextStageProps> = ({ chapters }) => {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const emblemRef = useRef<HTMLImageElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || chapters.length === 0) return;

    const handleScroll = () => {
      const y = window.scrollY;
      setVisible(y > 90);

      const docHeight = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const ratio = Math.max(0, Math.min(1, y / docHeight));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(3)})`;
      }
      if (emblemRef.current && !reducedMotion) {
        const angle = ratio * 165;
        emblemRef.current.style.transform = `rotate(${angle.toFixed(1)}deg)`;
      }

      const mid = window.innerHeight * 0.42;
      let matched = 0;
      for (let i = 0; i < chapters.length; i++) {
        const el = document.querySelector<HTMLElement>(
          `[data-stage-section="${chapters[i].sectionKey}"]`
        );
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= mid) {
          matched = i;
        }
      }
      setActiveIndex(matched);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [chapters, reducedMotion]);

  if (!visible || chapters.length === 0) return null;

  const active = chapters[activeIndex] || chapters[0];

  const jumpToNext = () => {
    const nextIdx = (activeIndex + 1) % chapters.length;
    const target = document.querySelector<HTMLElement>(
      `[data-stage-section="${chapters[nextIdx].sectionKey}"]`
    );
    target?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-30 flex justify-end lg:bottom-6 lg:right-6">
      <div className="pointer-events-auto relative flex max-w-[235px] sm:max-w-xs items-center gap-2 sm:gap-2.5 overflow-hidden rounded-full border border-[#E6DACD] bg-white/92 px-2.5 py-1.5 sm:px-3 shadow-[0_14px_34px_-12px_rgba(30,17,19,0.28)] backdrop-blur-xl transition-all dark:border-brand-gold/25 dark:bg-[#1E1113]/92">
        <span
          ref={progressBarRef}
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-brand-apricot via-brand-gold to-brand-apricot-dark"
          style={{ transform: 'scaleX(0)' }}
        />

        <button
          type="button"
          onClick={jumpToNext}
          className="flex min-w-0 items-center gap-2 sm:gap-2.5 text-left cursor-pointer"
          title="Saltar al siguiente capítulo"
        >
          <span className="relative flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-brand-apricot-soft/80 dark:bg-white/10">
            <img
              ref={emblemRef}
              src="/images/home/floral-camellia-cutout.webp"
              alt=""
              aria-hidden="true"
              className="h-5 w-5 sm:h-6 sm:w-6 object-contain will-change-transform"
            />
          </span>

          <span className="min-w-0 pr-0.5">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-apricot-dark dark:text-brand-gold-soft">
              <span>{active.number}</span>
              <span className="truncate">{active.label}</span>
            </span>
            {active.note && (
              <span className="hidden sm:block truncate text-[10px] text-stone-500 dark:text-stone-300">
                {active.note}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}
          aria-label="Volver arriba"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5EFE8] text-stone-700 transition-colors hover:bg-brand-apricot hover:text-white dark:bg-white/10 dark:text-stone-200 dark:hover:bg-brand-gold-soft dark:hover:text-stone-950 cursor-pointer"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
