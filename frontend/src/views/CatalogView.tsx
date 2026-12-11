import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CatalogFilters } from '../components/catalog/CatalogFilters';
import { CatalogLoadMoreBar } from '../components/catalog/CatalogLoadMoreBar';
import { CatalogConciergeBand } from '../components/catalog/CatalogConciergeBand';
import { ProductCard } from '../components/catalog/ProductCard';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import { CampaignCountdown } from '../components/common/CampaignCountdown';
import { PageAtmosphericHeader } from '../components/common/PageAtmosphericHeader';
import { ScrollContextStage, type ScrollStageChapter } from '../components/common/ScrollContextStage';
import { ProductCardSkeleton } from '../components/common/skeletons/ProductCardSkeleton';
import { useConfig } from '../context/ConfigContext';
import { BRAND_CONFIG } from '../data/brandConfig';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';

const BATCH_SIZE = 12;
const LIMIT_STORAGE_KEY = 'yp_catalog_visible_v1';

interface CatalogViewProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

function readStoredLimit(filterSignature: string): number {
  try {
    const raw = sessionStorage.getItem(LIMIT_STORAGE_KEY);
    if (!raw) return BATCH_SIZE;
    const parsed = JSON.parse(raw) as { sig?: string; count?: number };
    if (parsed.sig === filterSignature && typeof parsed.count === 'number' && parsed.count >= BATCH_SIZE) {
      return parsed.count;
    }
  } catch {
    // Ignorar errores de sessionStorage
  }
  return BATCH_SIZE;
}

function saveStoredLimit(filterSignature: string, count: number): void {
  try {
    sessionStorage.setItem(LIMIT_STORAGE_KEY, JSON.stringify({ sig: filterSignature, count }));
  } catch {
    // Ignorar errores de sessionStorage
  }
}

const CATALOG_STAGE_CHAPTERS: ScrollStageChapter[] = [
  { sectionKey: 'catalog-grid', number: '01', label: 'Vitrina Botánica', note: 'Filtra & elige tonos' },
  { sectionKey: 'catalog-concierge', number: '02', label: 'Asesoría & Cartilla', note: 'Ayuda por WhatsApp' },
];

export const CatalogView: React.FC<CatalogViewProps> = ({ searchQuery, onSearchChange }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, announcements } = useConfig();
  const reducedMotion = usePrefersReducedMotion();

  const selectedCategory = searchParams.get('cat') || 'all';
  const sortBy = searchParams.get('sort') || 'default';
  const promoOnly = searchParams.get('promo') === '1';
  const filterSignature = `${selectedCategory}|${sortBy}|${promoOnly ? '1' : '0'}|${searchQuery}`;

  const [limitState, setLimitState] = useState<{ sig: string; count: number }>(() => ({
    sig: filterSignature,
    count: readStoredLimit(filterSignature),
  }));
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  const visibleCount = limitState.sig === filterSignature ? limitState.count : BATCH_SIZE;

  const updateParams = (
    updates: { cat?: string; sort?: string; promo?: boolean },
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
    next.delete('page');
    setSearchParams(next, { replace });
  };

  const resetVisibleCount = (nextSig: string) => {
    setLimitState({ sig: nextSig, count: BATCH_SIZE });
    saveStoredLimit(nextSig, BATCH_SIZE);
  };

  const handleSelectCategory = (cat: string) => {
    setIsTransitioning(true);
    updateParams({ cat });
    resetVisibleCount(`${cat}|${sortBy}|${promoOnly ? '1' : '0'}|${searchQuery}`);
    setTimeout(() => setIsTransitioning(false), 220);
  };

  const handleSortChange = (nextSort: string) => {
    updateParams({ sort: nextSort });
    resetVisibleCount(`${selectedCategory}|${nextSort}|${promoOnly ? '1' : '0'}|${searchQuery}`);
  };

  const handleSearchChange = (q: string) => {
    onSearchChange(q);
    resetVisibleCount(`${selectedCategory}|${sortBy}|${promoOnly ? '1' : '0'}|${q}`);
  };

  const handleTogglePromo = () => {
    const nextPromo = !promoOnly;
    updateParams({ promo: nextPromo });
    resetVisibleCount(`${selectedCategory}|${sortBy}|${nextPromo ? '1' : '0'}|${searchQuery}`);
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

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  useScrollChoreography(reducedMotion, `${selectedCategory}-${visibleProducts.length}`);

  const handleLoadMore = () => {
    const nextCount = Math.min(filteredProducts.length, visibleCount + BATCH_SIZE);
    setLimitState({ sig: filterSignature, count: nextCount });
    saveStoredLimit(filterSignature, nextCount);
  };

  return (
    <div className="bg-brand-cream min-h-[75vh] animate-fadeIn">
      <ScrollContextStage chapters={CATALOG_STAGE_CHAPTERS} />
      <PageAtmosphericHeader
        tone="silk"
        stageNumber="01"
        petal="camellia"
        eyebrow={`${BRAND_CONFIG.name} · ${announcements.campaignName}`}
        title="Catálogo de"
        emphasis="Cosmética & Belleza"
        subtitle={`Mostrando ${visibleProducts.length} de ${filteredProducts.length} productos disponibles · Promociones y líneas vigentes`}
        rightSlot={
          (announcements.campaignCountdownActive ?? true) && !announcements.topBannerActive ? (
            <CampaignCountdown
              endDateIso={announcements.campaignEndDate}
              campaignName={announcements.campaignName}
              variant="card"
              tone="light"
            />
          ) : undefined
        }
      />

      {/* Capítulo 01 · Vitrina & Filtros sobre lienzo Silk Champagne */}
      <AtmosphericChapterSection
        sectionKey="catalog-grid"
        theme="light"
        petal="marigold"
        petalSide="left"
        compact
      >
        <div className="space-y-10">
          <CatalogFilters
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            sortBy={sortBy}
            onSortChange={handleSortChange}
            promoOnly={promoOnly}
            onTogglePromo={handleTogglePromo}
          />

          {isTransitioning ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(4,minmax(0,1fr))] gap-6">
              <ProductCardSkeleton count={6} />
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="specular-glass-warm rounded-3xl text-center py-16 px-6 space-y-3">
              <p className="font-editorial text-xl text-stone-800 dark:text-[#FAF8F5]">No encontramos productos con esos filtros</p>
              <p className="text-xs text-stone-500 dark:text-stone-300">Prueba ajustando el término de búsqueda o selecciona otra categoría.</p>
              <button
                onClick={() => {
                  updateParams({ cat: 'all', sort: 'default', promo: false });
                  onSearchChange('');
                  resetVisibleCount('all|default|0|');
                }}
                className="mt-2 px-5 py-2.5 rounded-full bg-[#1E1113] hover:bg-stone-800 dark:bg-brand-gold-soft dark:text-stone-950 text-[#FAF8F5] text-xs font-semibold cursor-pointer transition-colors"
              >
                Restablecer Filtros
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(4,minmax(0,1fr))] gap-6">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              <CatalogLoadMoreBar
                visibleCount={visibleProducts.length}
                totalItems={filteredProducts.length}
                batchSize={BATCH_SIZE}
                onLoadMore={handleLoadMore}
              />
            </div>
          )}
        </div>
      </AtmosphericChapterSection>

      {/* Capítulo 02 · Asesoría personalizada y Cartilla Digital en Espresso Nocturno */}
      <CatalogConciergeBand />
    </div>
  );
};
