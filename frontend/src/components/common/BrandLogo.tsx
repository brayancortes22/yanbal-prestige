import React, { useId } from 'react';
import { BRAND_CONFIG } from '../../data/brandConfig';

interface BrandLogoProps {
  variant?: 'light' | 'dark' | 'auto';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  iconOnly?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-auto',
  md: 'h-11 sm:h-12 w-auto',
  lg: 'h-14 sm:h-16 w-auto',
} as const;

const ICON_SIZE_CLASSES = {
  sm: 'h-9 w-12',
  md: 'h-11 w-14',
  lg: 'h-14 w-16',
} as const;

/**
 * Emblema vectorial transparente de ZORVELA fiel al monograma ZZ en diagonal
 * y tipografía geométrica Z O R V E L Λ. Se adapta automáticamente a fondos claros
 * (Silk Champagne) y oscuros (Espresso Nocturno) sin cajas blancas superpuestas.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showTagline = true,
  iconOnly = false,
}) => {
  const gradId = useId();
  const isDark = variant === 'dark';
  const isAuto = variant === 'auto';

  const inkClass = isDark
    ? 'text-[#FAF8F5]'
    : isAuto
      ? 'text-[#1E1113] dark:text-[#FAF8F5]'
      : 'text-[#1E1113]';

  const subtitleClass = isDark
    ? 'text-stone-300'
    : isAuto
      ? 'text-stone-600 dark:text-stone-300'
      : 'text-stone-500';

  return (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 select-none min-w-0 ${inkClass}`}>
      <svg
        viewBox={iconOnly ? '42 6 88 54' : '0 6 180 88'}
        role="img"
        aria-label={`Logo ${BRAND_CONFIG.name}`}
        className={`${iconOnly ? ICON_SIZE_CLASSES[size] : SIZE_CLASSES[size]} shrink-0 overflow-visible`}
        fill="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={isDark ? '#E8D48B' : '#C9A227'} />
            <stop offset="100%" stopColor="#E85D36" />
          </linearGradient>
        </defs>

        {/* Barra superior con serifa izquierda y diagonal paralela en acento oro-terracota */}
        <path
          d="M58 10 H112 L52 56 H46.5 L101 14 H67 C61.5 14 59 17.5 58 24 V10 Z"
          fill="currentColor"
        />
        <path
          d="M104 13.5 L112 10 L52 56 H46.5 Z"
          fill={`url(#${gradId})`}
        />

        {/* Tallo principal oblicuo y base inferior con serifa derecha */}
        <path
          d="M117.5 10 H126 L67.5 52 H116 C121 52 123 48 124 41.5 H126 V56 H57.5 L117.5 10 Z"
          fill="currentColor"
        />

        {!iconOnly && (
          <g
            stroke="currentColor"
            strokeWidth="2.05"
            strokeLinecap="square"
            strokeLinejoin="miter"
          >
            {/* Z */}
            <path d="M16 72 H28 L16 86 H28" />
            {/* O */}
            <ellipse cx="44" cy="79" rx="6.2" ry="7" />
            {/* R */}
            <path d="M62 86 V72 H68.5 C71.5 72 73 73.8 73 76 C73 78.2 71.5 79.8 68.5 79.8 H62 M68.5 79.8 L73.5 86" />
            {/* V */}
            <path d="M84.5 72 L90.5 86 L96.5 72" />
            {/* E */}
            <path d="M118 72 H108.5 V86 H118 M108.5 79 H116.5" />
            {/* L */}
            <path d="M130.5 72 V86 H139.5" />
            {/* A */}
            <path d="M150 86 L156.2 72 L162.4 86" />
          </g>
        )}
      </svg>

      {showTagline && !iconOnly && (
        <div className="min-w-0 leading-tight">
          <span
            className={`sm:hidden block text-[9px] tracking-[0.16em] uppercase font-semibold ${subtitleClass}`}
          >
            YANBAL
          </span>
          <span
            className={`hidden sm:block max-w-[170px] text-[10px] tracking-[0.15em] leading-[1.25] uppercase font-semibold ${subtitleClass}`}
          >
            {BRAND_CONFIG.tagline}
          </span>
        </div>
      )}
    </div>
  );
};
