import React from 'react';
import { FloralAmbientLayer, type FloralAssetKind } from './FloralAmbientLayer';

interface PageAtmosphericHeaderProps {
  tone?: 'silk' | 'nocturnal';
  eyebrow?: string;
  title: string;
  emphasis?: string;
  subtitle?: string;
  stageNumber?: string;
  petal?: FloralAssetKind;
  topSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * Cabecera editorial reutilizable para las vistas públicas de la tienda.
 * Integra placas bokeh Silk Champagne (#FAF8F5) / Espresso Nocturno (#1E1113),
 * detalles botánicos visibles también en móvil y adaptación automática Claro/Oscuro.
 */
export const PageAtmosphericHeader: React.FC<PageAtmosphericHeaderProps> = ({
  tone = 'silk',
  eyebrow,
  title,
  emphasis,
  subtitle,
  stageNumber,
  petal = 'orchid',
  topSlot,
  rightSlot,
  children,
}) => {
  const isNocturnal = tone === 'nocturnal';

  return (
    <section
      className={`relative overflow-hidden border-b transition-colors duration-500 ${
        isNocturnal
          ? 'border-white/10 bg-[#1E1113] text-[#FAF8F5]'
          : 'border-[#E9DFD3] bg-brand-cream text-stone-900 dark:border-white/10 dark:bg-[#180E10] dark:text-[#FAF8F5]'
      }`}
    >
      {/* Placa bokeh: clara en Silk Claro, nocturna en Espresso Nocturno o modo Oscuro */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {!isNocturnal && (
          <>
            <img
              src="/images/home/hero-bokeh-silk.webp"
              alt=""
              className="h-full w-full object-cover opacity-90 dark:hidden"
            />
            <div
              className="absolute inset-0 dark:hidden"
              style={{
                background:
                  'linear-gradient(100deg, rgba(250,248,245,0.95) 0%, rgba(250,248,245,0.82) 60%, rgba(250,248,245,0.48) 100%)',
              }}
            />
            <div
              className="absolute inset-0 dark:hidden"
              style={{
                background:
                  'linear-gradient(180deg, rgba(250,248,245,0.12) 0%, #FAF8F5 100%)',
              }}
            />
          </>
        )}

        <img
          src="/images/home/chapter-nocturnal-bokeh.webp"
          alt=""
          className={`h-full w-full object-cover opacity-80 ${
            isNocturnal ? 'block' : 'hidden dark:block'
          }`}
        />
        <div
          className={`absolute inset-0 ${isNocturnal ? 'block' : 'hidden dark:block'}`}
          style={{
            background:
              'linear-gradient(100deg, rgba(20,12,14,0.93) 0%, rgba(20,12,14,0.78) 60%, rgba(20,12,14,0.45) 100%)',
          }}
        />
      </div>

      <FloralAmbientLayer petal={petal} petalSide="right" isDark={isNocturnal} />

      {stageNumber && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-2 z-[1] font-bold leading-none tracking-tighter text-5xl sm:text-7xl lg:text-8xl lg:right-8 lg:top-3 select-none opacity-80"
          style={{
            color: isNocturnal
              ? 'var(--stage-num-dark)'
              : undefined,
          }}
        >
          <span
            className={
              isNocturnal
                ? 'text-brand-gold-soft/20'
                : 'text-brand-apricot/15 dark:text-brand-gold-soft/20'
            }
          >
            {stageNumber}
          </span>
        </span>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {topSlot && <div className="mb-4">{topSlot}</div>}

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-3 pr-10 sm:pr-0">
            {eyebrow && (
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] ${
                  isNocturnal
                    ? 'border-brand-gold/30 bg-white/5 text-brand-gold-soft'
                    : 'border-brand-apricot/25 bg-white/85 text-brand-apricot-dark dark:border-brand-gold/30 dark:bg-white/10 dark:text-brand-gold-soft'
                }`}
              >
                {eyebrow}
              </span>
            )}

            <h1 className="hero-line-mask font-editorial text-3xl font-bold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
              <span className="hero-line-span">
                {title}
                {emphasis && (
                  <>
                    {' '}
                    <em
                      className={
                        isNocturnal
                          ? 'italic text-brand-gold-soft'
                          : 'italic text-brand-apricot dark:text-brand-gold-soft'
                      }
                    >
                      {emphasis}
                    </em>
                  </>
                )}
              </span>
            </h1>

            {subtitle && (
              <p
                className={`max-w-2xl text-xs leading-relaxed sm:text-sm ${
                  isNocturnal ? 'text-stone-300' : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>

          {rightSlot && <div className="relative z-20 shrink-0">{rightSlot}</div>}
        </div>

        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
};
