import React from 'react';

export type FloralAssetKind = 'orchid' | 'marigold' | 'camellia' | 'none';

interface FloralAmbientLayerProps {
  petal?: FloralAssetKind;
  petalSide?: 'left' | 'right';
  isDark?: boolean;
  subtleSprig?: boolean;
}

const FLORAL_ASSETS: Record<Exclude<FloralAssetKind, 'none'>, string> = {
  orchid: '/images/home/petal-orchid-cutout.webp',
  marigold: '/images/home/petal-marigold-cutout.webp',
  camellia: '/images/home/floral-camellia-cutout.webp',
};

/**
 * Capa botánica femenina reutilizable visible en móvil, tablet y escritorio.
 * Animada en GPU mediante `data-parallax-speed` sin interceptar toques ni clics.
 */
export const FloralAmbientLayer: React.FC<FloralAmbientLayerProps> = ({
  petal = 'none',
  petalSide = 'right',
  isDark = false,
  subtleSprig = true,
}) => {
  return (
    <>
      {subtleSprig && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          data-parallax-speed={petalSide === 'left' ? '0.1' : '-0.1'}
          className={`pointer-events-none absolute top-4 z-[2] h-20 w-20 sm:h-28 sm:w-28 select-none transition-opacity duration-500 ${
            petalSide === 'left' ? 'right-3 sm:right-6' : 'left-3 sm:left-6'
          } ${
            isDark
              ? 'text-brand-gold-soft/20'
              : 'text-brand-apricot/20 dark:text-brand-gold-soft/20'
          }`}
          fill="none"
        >
          <path
            d="M18 96C42 74 62 46 84 18M56 54C42 46 36 32 42 20C54 24 62 36 56 54ZM68 42C82 36 96 42 100 54C86 60 72 54 68 42ZM40 74C26 68 18 54 24 44C36 48 44 60 40 74Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="88" cy="18" r="2.5" fill="currentColor" />
          <circle cx="96" cy="28" r="1.5" fill="currentColor" />
        </svg>
      )}

      {petal !== 'none' && (
        <img
          src={FLORAL_ASSETS[petal]}
          alt=""
          aria-hidden="true"
          data-parallax-speed={petalSide === 'left' ? '-0.18' : '0.16'}
          data-parallax-rotate={petalSide === 'left' ? '8' : '-8'}
          className={`pointer-events-none absolute bottom-2 sm:bottom-3 z-[3] w-20 sm:w-28 lg:w-40 xl:w-44 select-none md:drop-shadow-2xl ${
            petal === 'camellia' ? 'w-24 sm:w-32 lg:w-44' : ''
          } ${
            petalSide === 'left' ? 'left-1 sm:left-4' : 'right-1 sm:right-4'
          } ${
            isDark
              ? 'opacity-65 sm:opacity-75'
              : 'opacity-60 sm:opacity-75 dark:opacity-65'
          }`}
        />
      )}
    </>
  );
};
