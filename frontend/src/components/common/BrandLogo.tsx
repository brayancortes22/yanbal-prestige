import React from 'react';
import { BRAND_CONFIG } from '../../data/brandConfig';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-9',
  md: 'h-11',
  lg: 'h-14',
} as const;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'light',
  size = 'md',
  showTagline = true,
}) => {
  const isDark = variant === 'dark';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`flex items-center justify-center rounded-xl overflow-hidden px-1.5 py-0.5 ${
          isDark ? 'bg-stone-900' : 'bg-white'
        }`}
      >
        <img
          src={BRAND_CONFIG.logoUrl}
          alt={`Logo ${BRAND_CONFIG.name}`}
          className={`${SIZE_CLASSES[size]} w-auto object-contain ${
            isDark ? 'invert mix-blend-screen' : 'mix-blend-multiply'
          }`}
        />
      </div>
      {showTagline && (
        <div className="hidden sm:block leading-tight">
          <span
            className={`block text-[10px] tracking-[0.18em] uppercase font-semibold ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            {BRAND_CONFIG.tagline}
          </span>
        </div>
      )}
    </div>
  );
};
