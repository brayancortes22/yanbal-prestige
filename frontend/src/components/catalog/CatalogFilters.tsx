import React from 'react';
import { Search } from 'lucide-react';

interface CatalogFiltersProps {
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  promoOnly?: boolean;
  onTogglePromo?: () => void;
}

export const CatalogFilters: React.FC<CatalogFiltersProps> = ({
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  promoOnly = false,
  onTogglePromo,
}) => {
  const categories = [
    { id: 'all', label: 'Todos los Productos' },
    { id: 'rostro', label: 'Tratamiento Facial' },
    { id: 'solar', label: 'Protección Solar' },
    { id: 'perfumes', label: 'Perfumería Fina' },
    { id: 'maquillaje', label: 'Maquillaje' },
    { id: 'joyeria', label: 'Joyería Fina' },
    { id: 'cuidado', label: 'Cuidado Personal' },
    { id: 'hombre', label: 'Mundo Hombre' },
    { id: 'ninos', label: 'Bebés & Niños' }
  ];

  return (
    <div className="specular-glass-warm rounded-3xl p-4 sm:p-5 space-y-4">
      {/* Fila Superior: Buscador y Ordenamiento */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Buscar por nombre, código o línea..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E6DACD] focus:border-brand-apricot focus:outline-none text-xs bg-white/90 text-stone-900 dark:border-white/15 dark:bg-[#231417] dark:text-[#FAF8F5] dark:placeholder:text-stone-400 shadow-xs transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
          {onTogglePromo && (
            <button
              type="button"
              onClick={onTogglePromo}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                promoOnly
                  ? 'bg-brand-apricot text-white border-brand-apricot shadow-xs'
                  : 'bg-brand-apricot-soft text-brand-apricot-dark border-brand-apricot/25 hover:bg-orange-100 dark:bg-white/10 dark:text-brand-gold-soft dark:border-brand-gold/30'
              }`}
            >
              {promoOnly ? '✓ Ofertas & Combos' : 'Ofertas & Combos'}
            </button>
          )}
          <span className="text-xs text-stone-500 dark:text-stone-300 font-medium">Ordenar por:</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="px-3.5 py-2 rounded-full border border-[#E6DACD] text-xs bg-white/90 text-stone-700 dark:border-white/15 dark:bg-[#231417] dark:text-[#FAF8F5] focus:outline-none focus:border-brand-apricot cursor-pointer"
          >
            <option value="default">Recomendados</option>
            <option value="price-asc">Precio: Menor a Mayor</option>
            <option value="price-desc">Precio: Mayor a Menor</option>
          </select>
        </div>
      </div>

      {/* Pills de Categoría Horizontales */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-[#1E1113] text-[#FAF8F5] dark:bg-brand-gold-soft dark:text-stone-950 shadow-md'
                : 'bg-white/85 text-stone-600 hover:bg-white border border-[#E6DACD] dark:bg-white/5 dark:text-stone-300 dark:border-white/15 dark:hover:bg-white/10'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>
    </div>
  );
};
