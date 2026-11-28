import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CatalogFilters } from '../components/catalog/CatalogFilters';
import { ProductCard } from '../components/catalog/ProductCard';
import { CampaignCountdown } from '../components/common/CampaignCountdown';
import { PaginationControls } from '../components/common/PaginationControls';
import { ProductCardSkeleton } from '../components/common/skeletons/ProductCardSkeleton';
import { useConfig } from '../context/ConfigContext';
import { BRAND_CONFIG } from '../data/brandConfig';

const PAGE_SIZE = 12;

interface CatalogViewProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({ searchQuery, onSearchChange }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, announcements } = useConfig();

  const selectedCategory = searchParams.get('cat') || 'all';
  const sortBy = searchParams.get('sort') || 'default';
  const promoOnly = searchParams.get('promo') === '1';
  const currentPage = Math.max(1, Number(searchParams.get('page') || '1') || 1);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  const updateParams = (
    updates: { cat?: string; sort?: string; promo?: boolean; page?: number },
    replace = true
  ) => {
    const next = new URLSearchParams(searchParams);
    if (updates.cat !== undefined) {
      if (updates.cat === 'all') next.delete('cat');
      else next.set('cat', updates.cat);
    }
    if (updates.sort !== undefined) {
      if (updates.sort === 'default') next.delete('sort');
      else next.set('sort', updates.sort);
    }
    if (updates.promo !== undefined) {
      if (!updates.promo) next.delete('promo');
      else next.set('promo', '1');
    }
    if (updates.page !== undefined) {
      if (updates.page <= 1) next.delete('page');
      else next.set('page', String(updates.page));
    }
    setSearchParams(next, { replace });
  };

  // Efecto sutil de carga de esqueleto al cambiar categoría
  const handleSelectCategory = (cat: string) => {
    setIsTransitioning(true);
    updateParams({ cat, page: 1 });
    setTimeout(() => setIsTransitioning(false), 220);
  };

  const handleSortChange = (nextSort: string) => {
    updateParams({ sort: nextSort, page: 1 });
  };

  const handleSearchChange = (q: string) => {
    onSearchChange(q);
    if (currentPage !== 1) updateParams({ page: 1 });
  };

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
        const matchesPromo =
          !promoOnly ||
          (p.promoType && p.promoType !== 'ninguna') ||
          Boolean(p.originalPrice && p.originalPrice > p.price);
        const matchesSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.code.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesPromo && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        return 0;
      });
  }, [products, selectedCategory, promoOnly, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const handlePageChange = (page: number) => {
    updateParams({ page }, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="py-12 bg-white min-h-[70vh] animate-fadeIn">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-bold tracking-widest uppercase text-orange-600 block">
                {BRAND_CONFIG.name} · {announcements.campaignName}
              </span>
              <h1 className="font-editorial text-3xl sm:text-4xl text-stone-900 font-normal">
                Catálogo de Cosmética & Belleza
              </h1>
              <p className="text-xs text-stone-500 font-medium">
                Mostrando {filteredProducts.length} productos disponibles · Promociones y líneas vigentes
              </p>
            </div>

            {(announcements.campaignCountdownActive ?? true) && !announcements.topBannerActive && (
              <CampaignCountdown
                endDateIso={announcements.campaignEndDate}
                campaignName={announcements.campaignName}
                variant="compact"
                tone="light"
              />
            )}
          </div>
        </div>

        <CatalogFilters
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          promoOnly={promoOnly}
          onTogglePromo={() => updateParams({ promo: !promoOnly, page: 1 })}
        />

        {isTransitioning ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <ProductCardSkeleton count={6} />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 space-y-3">
            <p className="font-editorial text-xl text-stone-700">No encontramos productos con esos filtros</p>
            <p className="text-xs text-stone-500">Prueba ajustando el término de búsqueda o selecciona otra categoría.</p>
            <button
              onClick={() => {
                updateParams({ cat: 'all', sort: 'default', page: 1 });
                onSearchChange('');
              }}
              className="mt-2 px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-semibold cursor-pointer"
            >
              Restablecer Filtros
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginatedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>

            <PaginationControls
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredProducts.length}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
              itemName="productos"
            />
          </div>
        )}

      </div>
    </div>
  );
};
