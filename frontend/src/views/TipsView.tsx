import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import type { TipCategory } from '../types';
import { TipCard } from '../components/tips/TipCard';
import { PageAtmosphericHeader } from '../components/common/PageAtmosphericHeader';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import { ScrollContextStage, type ScrollStageChapter } from '../components/common/ScrollContextStage';
import { PaginationControls } from '../components/common/PaginationControls';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';

const ALL = 'Todas' as const;
type Filter = typeof ALL | TipCategory;
const TIPS_PAGE_SIZE = 6;

const TIPS_STAGE_CHAPTERS: ScrollStageChapter[] = [
  { sectionKey: 'tips-collection', number: '02', label: 'Tips & Rituales', note: 'Rutinas paso a paso' },
  { sectionKey: 'tips-concierge', number: '03', label: 'Asesoría de Piel', note: 'Gratuita por WhatsApp' },
];

export const TipsView: React.FC = () => {
  const { tips, footerConfig } = useConfig();
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();
  const filter = (searchParams.get('cat') as Filter) || ALL;
  const currentPage = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const updateParams = (nextFilter: Filter, nextPage: number, replace = true) => {
    const next = new URLSearchParams(searchParams);
    if (nextFilter === ALL) next.delete('cat');
    else next.set('cat', nextFilter);
    if (nextPage <= 1) next.delete('page');
    else next.set('page', String(nextPage));
    setSearchParams(next, { replace });
  };

  const activeTips = useMemo(
    () => tips.filter((tip) => tip.active).sort((a, b) => a.order - b.order),
    [tips]
  );

  const categories = useMemo<Filter[]>(() => {
    const present = Array.from(new Set(activeTips.map((tip) => tip.category)));
    return [ALL, ...present];
  }, [activeTips]);

  const visible = useMemo(
    () => (filter === ALL ? activeTips : activeTips.filter((tip) => tip.category === filter)),
    [activeTips, filter]
  );

  const featured = visible.find((tip) => tip.featured);
  const rest = visible.filter((tip) => tip.id !== featured?.id);
  const totalPages = Math.max(1, Math.ceil(rest.length / TIPS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRest = useMemo(() => {
    const start = (safePage - 1) * TIPS_PAGE_SIZE;
    return rest.slice(start, start + TIPS_PAGE_SIZE);
  }, [rest, safePage]);

  useScrollChoreography(reducedMotion, `${filter}-${safePage}-${visible.length}`);

  const handlePageChange = (page: number) => {
    updateParams(filter, page, false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-brand-cream min-h-[75vh] animate-fadeIn">
      <ScrollContextStage chapters={TIPS_STAGE_CHAPTERS} />
      <PageAtmosphericHeader
        tone="silk"
        stageNumber="01"
        petal="camellia"
        eyebrow="Consejos de nuestras expertas"
        title="Tips & Consejos"
        emphasis="de Belleza"
        subtitle="Rutinas, técnicas de maquillaje y consejos de negocio explicados paso a paso por nuestras Directoras y Consultoras. Sin promesas imposibles: solo lo que funciona en la vida real."
      >
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categories.map((category) => {
            const isActive = filter === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => updateParams(category, 1)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#1E1113] text-[#FAF8F5] border-[#1E1113] dark:bg-brand-gold-soft dark:text-stone-950 dark:border-brand-gold-soft shadow-md'
                    : 'bg-white/85 text-stone-600 border-[#E6DACD] hover:bg-white dark:bg-white/10 dark:text-stone-200 dark:border-white/15 dark:hover:bg-white/15'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </PageAtmosphericHeader>

      <AtmosphericChapterSection
        sectionKey="tips-collection"
        theme="light"
        chapterNumber="02"
        petal="marigold"
        petalSide="left"
      >
        {visible.length === 0 ? (
          <div className="p-12 text-center specular-glass-warm rounded-3xl text-stone-500 dark:text-stone-300 text-xs">
            Todavía no hay consejos publicados en esta categoría. Vuelve pronto.
          </div>
        ) : (
          <div className="space-y-10">
            {featured && safePage === 1 && (
              <div className="stage-reveal">
                <TipCard tip={featured} variant="featured" />
              </div>
            )}

            {rest.length > 0 && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))] gap-6">
                  {paginatedRest.map((tip) => (
                    <TipCard key={tip.id} tip={tip} />
                  ))}
                </div>

                <PaginationControls
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={rest.length}
                  pageSize={TIPS_PAGE_SIZE}
                  onPageChange={handlePageChange}
                  itemName="consejos"
                />
              </div>
            )}
          </div>
        )}
      </AtmosphericChapterSection>

      <AtmosphericChapterSection
        sectionKey="tips-concierge"
        theme="dark"
        chapterNumber="03"
        petal="orchid"
        petalSide="right"
        compact
      >
        <div className="stage-reveal flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
              Consultoría Dermocosmética
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#FAF8F5]">
              ¿Tienes una duda sobre tu piel?
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 max-w-xl leading-relaxed">
              Escríbenos y te ayudamos a armar una rutina según tu tipo de piel, tu edad y tu
              presupuesto. La asesoría no tiene costo.
            </p>
          </div>
          <a
            href={footerConfig.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 px-6 py-3 rounded-full bg-brand-apricot hover:bg-brand-apricot-dark text-white text-xs font-semibold inline-flex items-center gap-2 shadow-[0_12px_28px_-12px_rgba(232,93,54,0.75)] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Pedir asesoría por WhatsApp</span>
          </a>
        </div>
      </AtmosphericChapterSection>
    </div>
  );
};
