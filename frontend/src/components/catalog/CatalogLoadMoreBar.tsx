import React from 'react';
import { ArrowUp, ChevronDown } from 'lucide-react';

interface CatalogLoadMoreBarProps {
  visibleCount: number;
  totalItems: number;
  batchSize: number;
  onLoadMore: () => void;
}

/**
 * Barra inferior progresiva del catálogo público: permite cargar más referencias
 * bajo demanda manteniendo el acceso al pie de página y conservando el scroll.
 */
export const CatalogLoadMoreBar: React.FC<CatalogLoadMoreBarProps> = ({
  visibleCount,
  totalItems,
  batchSize,
  onLoadMore,
}) => {
  if (totalItems === 0) return null;

  const shown = Math.min(visibleCount, totalItems);
  const remaining = Math.max(0, totalItems - shown);
  const nextBatch = Math.min(batchSize, remaining);
  const progressPct = Math.min(100, Math.round((shown / totalItems) * 100));

  return (
    <div className="flex flex-col items-center gap-4 pt-4 pb-2">
      <div className="w-full max-w-md space-y-2 text-center">
        <p className="text-xs font-medium text-stone-500">
          Mostrando <strong className="text-stone-900">{shown}</strong> de{' '}
          <strong className="text-stone-900">{totalItems}</strong> productos
        </p>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80">
          <div
            className="h-full rounded-full bg-brand-apricot transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {remaining > 0 ? (
          <button
            type="button"
            onClick={onLoadMore}
            className="inline-flex items-center gap-2 rounded-full bg-brand-espresso hover:bg-stone-800 px-6 py-3 text-xs font-semibold text-white shadow-sm transition-all cursor-pointer active:scale-[0.99]"
          >
            <span>Cargar más productos ({nextBatch} más · quedan {remaining})</span>
            <ChevronDown className="h-4 w-4" />
          </button>
        ) : (
          totalItems > batchSize && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-[11px] font-semibold text-emerald-700">
              Ya viste todos los {totalItems} productos disponibles
            </span>
          )
        )}

        {shown > batchSize && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white hover:bg-stone-50 px-4 py-3 text-xs font-semibold text-stone-600 transition-colors cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Subir arriba</span>
          </button>
        )}
      </div>
    </div>
  );
};
