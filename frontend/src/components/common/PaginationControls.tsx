import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemName?: string;
  className?: string;
}

export const PaginationControls: React.FC<PaginationControlsProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemName = 'registros',
  className = '',
}) => {
  if (totalItems <= pageSize && totalPages <= 1) return null;

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white/80 dark:bg-[#231417]/90 backdrop-blur rounded-2xl border border-stone-200/80 dark:border-white/15 shadow-xs text-xs text-stone-600 dark:text-stone-300 ${className}`}
    >
      <div className="flex items-center gap-1.5 font-medium">
        <span>Mostrando</span>
        <strong className="text-stone-900 dark:text-[#FAF8F5]">{startItem}-{endItem}</strong>
        <span>de</span>
        <strong className="text-stone-900 dark:text-[#FAF8F5]">{totalItems}</strong>
        <span>{itemName}</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Página anterior"
          className="inline-flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[34px] px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white dark:border-white/15 dark:bg-white/10 font-semibold text-stone-700 dark:text-[#FAF8F5] transition hover:bg-stone-50 dark:hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Anterior</span>
        </button>

        <span className="px-3 py-1 font-semibold text-stone-900 dark:text-[#FAF8F5] bg-stone-100 dark:bg-white/10 rounded-xl">
          Página {currentPage} de {Math.max(1, totalPages)}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Página siguiente"
          className="inline-flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[34px] px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white dark:border-white/15 dark:bg-white/10 font-semibold text-stone-700 dark:text-[#FAF8F5] transition hover:bg-stone-50 dark:hover:bg-white/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span className="hidden sm:inline">Siguiente</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
