import React from 'react';
import { ArrowRight, CheckCircle2, Flame } from 'lucide-react';
import type { LineAccordionItem, Product } from '../../types';
import { formatCop } from '../../utils/payments';

const FALLBACK_LINE_IMG =
  'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80';

interface Props {
  line: LineAccordionItem;
  index: number;
  allLines?: LineAccordionItem[];
  bestSeller?: Product;
  onJumpLine?: (lineId: string) => void;
  onExploreLine: (category: string) => void;
  onSelectProduct: (productId: string) => void;
}

/**
 * Capítulo narrativo alimentado por `linesAccordion` del CMS.
 * Mitad estricta (6 columnas) para tipografía en `z-30` y mitad opuesta
 * despejada para el recorrido del sérum flotante sin solapamientos.
 */
export const BotanicalChapterCard: React.FC<Props> = ({
  line,
  index,
  allLines,
  bestSeller,
  onJumpLine,
  onExploreLine,
  onSelectProduct,
}) => {
  const numLabel = String(index + 1).padStart(2, '0');
  const isDark = index % 4 === 1;
  const contentRight = index % 2 === 0;
  const petalSrc =
    index % 2 === 0
      ? '/images/home/petal-marigold-cutout.webp'
      : '/images/home/petal-orchid-cutout.webp';

  return (
    <article
      id={`linea-${line.id}`}
      data-stage-section={`chapter-${index}`}
      data-stage-category={line.categoryFilter}
      data-stage-theme={isDark ? 'dark' : 'light'}
      className={`relative flex min-h-[78svh] items-center overflow-hidden border-b transition-colors duration-500 ${
        isDark
          ? 'border-stone-800 bg-[#1E1113] text-[#FAF8F5]'
          : 'border-stone-200/70 bg-brand-cream text-stone-900 dark:border-white/10 dark:bg-[#140C0E] dark:text-[#FAF8F5]'
      }`}
    >
      {isDark ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="/images/home/chapter-nocturnal-bokeh.webp"
            alt=""
            className="h-full w-full object-cover opacity-85"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(22,12,14,0.90) 0%, rgba(22,12,14,0.72) 52%, rgba(22,12,14,0.22) 100%)',
            }}
          />
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 z-0">
          <div
            className="hidden dark:block absolute inset-0"
            style={{
              background: contentRight
                ? 'radial-gradient(circle at 22% 50%, rgba(232,93,54,0.12), transparent 54%)'
                : 'radial-gradient(circle at 78% 50%, rgba(201,162,39,0.14), transparent 54%)',
            }}
          />
          <div
            className="absolute inset-0 dark:hidden"
            style={{
              background: contentRight
                ? 'radial-gradient(circle at 22% 50%, rgba(232,93,54,0.10), transparent 52%)'
                : 'radial-gradient(circle at 78% 50%, rgba(201,162,39,0.12), transparent 52%)',
            }}
          />
        </div>
      )}

      {/* Recorte botánico en esquina inferior opuesta */}
      <img
        src={petalSrc}
        alt=""
        aria-hidden="true"
        data-parallax-speed={contentRight ? '-0.2' : '0.18'}
        data-parallax-rotate={contentRight ? '8' : '-8'}
        className={`pointer-events-none absolute bottom-3 z-[6] w-24 select-none opacity-75 md:drop-shadow-2xl sm:w-28 md:w-32 lg:w-36 xl:w-48 ${
          contentRight ? 'left-3 md:left-6' : 'right-3 md:right-6'
        }`}
      />

      <div className="relative z-30 mx-auto w-full max-w-7xl px-5 pt-14 pb-48 sm:px-10 md:py-20 lg:px-14 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          {contentRight && (
            <div className="hidden min-h-[240px] md:col-span-5 md:block lg:col-span-6 lg:min-h-[280px]" aria-hidden="true" />
          )}

          <div
            className={`stage-reveal max-w-xl space-y-5 md:col-span-7 lg:col-span-6 ${
              contentRight ? '' : 'md:order-1'
            }`}
          >
            {index === 0 && allLines && allLines.length > 1 && onJumpLine && (
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                {allLines.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onJumpLine(item.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      item.id === line.id
                        ? 'border-brand-apricot bg-brand-apricot text-white'
                        : 'border-stone-300/80 bg-white/85 text-stone-700 hover:border-brand-apricot dark:border-white/15 dark:bg-white/10 dark:text-stone-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-bold">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{item.title}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-end gap-4">
              <span
                data-parallax-speed="0.1"
                className="stage-numeral block"
                style={{
                  color: isDark ? 'var(--stage-num-dark)' : 'var(--stage-num-light)',
                }}
              >
                {numLabel}
              </span>
                <span
                  className={`mb-2 inline-block text-[11px] font-bold uppercase tracking-[0.2em] ${
                    isDark ? 'text-brand-gold-soft' : 'text-brand-apricot-dark dark:text-brand-gold-soft'
                  }`}
                >
                  {line.tagline}
                </span>
              </div>

              <h2 className="font-editorial text-3xl font-bold leading-tight sm:text-4xl lg:text-[2.6rem] min-w-0 break-words">
                {line.title}
              </h2>

              <p
                className={`max-w-lg text-sm font-medium leading-relaxed sm:text-base ${
                  isDark ? 'text-stone-200' : 'text-stone-700 dark:text-stone-300'
                }`}
              >
                {line.description}
              </p>

            <div className="flex flex-wrap gap-2">
              {line.claims.map((claim, idx) => (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-medium ${
                    isDark
                      ? 'specular-glass-dark text-stone-100'
                      : 'specular-glass-warm text-stone-800'
                  }`}
                >
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isDark ? 'text-brand-gold-soft' : 'text-brand-apricot'
                    }`}
                  />
                  {claim}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {bestSeller && (
                <button
                  type="button"
                  onClick={() => onSelectProduct(bestSeller.id)}
                  className={`flex w-full max-w-sm cursor-pointer items-center gap-3 rounded-2xl p-2.5 pr-4 text-left transition-transform duration-200 hover:-translate-y-0.5 ${
                    isDark ? 'specular-glass-dark text-white' : 'specular-glass-warm text-stone-900'
                  }`}
                >
                  <img
                    src={bestSeller.image?.trim() || FALLBACK_LINE_IMG}
                    alt={bestSeller.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_LINE_IMG;
                    }}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider ${
                        isDark ? 'text-brand-gold-soft' : 'text-brand-apricot-dark'
                      }`}
                    >
                      <Flame className="h-3 w-3" />
                      {line.pinnedProductId ? 'Destacado de la línea' : 'El más vendido'}
                    </span>
                    <span className="block truncate text-xs font-semibold">
                      {bestSeller.name}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        isDark ? 'text-stone-300' : 'text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {formatCop(bestSeller.price)}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand-apricot" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onExploreLine(line.categoryFilter)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold shadow-lg transition-transform duration-200 hover:-translate-y-0.5 ${
                  isDark
                    ? 'bg-brand-gold-soft text-stone-950 hover:bg-amber-200'
                    : 'bg-brand-apricot text-white hover:bg-brand-apricot-dark'
                }`}
              >
                <span>Ver Productos de {line.title}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!contentRight && (
            <div className="hidden min-h-[240px] md:order-2 md:col-span-5 md:block lg:col-span-6 lg:min-h-[280px]" aria-hidden="true" />
          )}
        </div>
      </div>
    </article>
  );
};
