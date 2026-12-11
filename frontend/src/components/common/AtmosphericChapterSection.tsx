import React from 'react';
import { FloralAmbientLayer, type FloralAssetKind } from './FloralAmbientLayer';

interface AtmosphericChapterSectionProps {
  id?: string;
  sectionKey: string;
  theme?: 'light' | 'dark';
  chapterNumber?: string;
  petal?: FloralAssetKind;
  petalSide?: 'left' | 'right';
  compact?: boolean;
  children: React.ReactNode;
}

/**
 * Sección capítulo inspirada en la cadencia visual del Home ZORVELA:
 * alterna Silk Champagne (#FAF8F5) / Espresso Nocturno (#1E1113), responde al
 * modo Claro/Oscuro del dispositivo, preserva flores y numerales en móvil y añade
 * movimiento parallax fluido al hacer scroll.
 */
export const AtmosphericChapterSection: React.FC<AtmosphericChapterSectionProps> = ({
  id,
  sectionKey,
  theme = 'light',
  chapterNumber,
  petal = 'none',
  petalSide = 'right',
  compact = false,
  children,
}) => {
  const isDarkChapter = theme === 'dark';

  return (
    <section
      id={id}
      data-stage-section={sectionKey}
      data-stage-theme={theme}
      className={`relative overflow-hidden border-b transition-colors duration-500 ${
        isDarkChapter
          ? 'border-white/10 bg-[#1E1113] text-[#FAF8F5]'
          : 'border-[#E9DFD3] bg-brand-cream text-stone-900 dark:border-white/10 dark:bg-[#140C0E] dark:text-[#FAF8F5]'
      }`}
    >
      {isDarkChapter ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="/images/home/chapter-nocturnal-bokeh.webp"
            alt=""
            className="h-full w-full object-cover opacity-75"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(105deg, rgba(22,12,14,0.92) 0%, rgba(22,12,14,0.78) 55%, rgba(22,12,14,0.52) 100%)',
            }}
          />
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 z-0">
          <div
            className="absolute inset-0 dark:opacity-55"
            style={{
              background:
                petalSide === 'left'
                  ? 'radial-gradient(circle at 18% 45%, rgba(232,93,54,0.10), transparent 54%)'
                  : 'radial-gradient(circle at 82% 45%, rgba(201,162,39,0.12), transparent 54%)',
            }}
          />
        </div>
      )}

      <FloralAmbientLayer petal={petal} petalSide={petalSide} isDark={isDarkChapter} />

      {chapterNumber && (
        <span
          aria-hidden="true"
          data-parallax-speed="0.08"
          className={`pointer-events-none absolute top-2 z-[2] font-bold leading-none tracking-tighter text-5xl sm:text-7xl lg:text-8xl lg:top-4 select-none ${
            petalSide === 'left' ? 'right-3 sm:right-8' : 'left-3 sm:left-8'
          } ${
            isDarkChapter
              ? 'text-brand-gold-soft/20'
              : 'text-brand-apricot/15 dark:text-brand-gold-soft/20'
          }`}
        >
          {chapterNumber}
        </span>
      )}

      <div
        className={`relative z-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-10 sm:py-14' : 'py-12 sm:py-16 lg:py-20'
        }`}
      >
        {children}
      </div>
    </section>
  );
};
