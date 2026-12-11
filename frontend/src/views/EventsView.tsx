import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, ArrowRight } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { MediaGallery } from '../components/media/MediaGallery';
import { EventListCard } from '../components/events/EventListCard';
import { buildEventReserveHref } from '../components/events/eventUtils';
import { PageAtmosphericHeader } from '../components/common/PageAtmosphericHeader';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import { ScrollContextStage, type ScrollStageChapter } from '../components/common/ScrollContextStage';
import { PaginationControls } from '../components/common/PaginationControls';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';

const EVENTS_PAGE_SIZE = 4;

const EVENTS_STAGE_CHAPTERS: ScrollStageChapter[] = [
  { sectionKey: 'events-spotlight', number: '02', label: 'Sesión Destacada', note: 'Cupos vigentes' },
  { sectionKey: 'events-agenda', number: '03', label: 'Agenda VIP', note: 'Talleres & Encuentros' },
];

export const EventsView: React.FC = () => {
  const { events } = useConfig();
  const [searchParams, setSearchParams] = useSearchParams();
  const reducedMotion = usePrefersReducedMotion();
  const currentPage = Math.max(1, Number(searchParams.get('page') || '1') || 1);

  const totalPages = Math.max(1, Math.ceil(events.length / EVENTS_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * EVENTS_PAGE_SIZE;
    return events.slice(start, start + EVENTS_PAGE_SIZE);
  }, [events, safePage]);

  useScrollChoreography(reducedMotion, `${safePage}-${paginatedEvents.length}`);

  const handlePageChange = (page: number) => {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) next.delete('page');
    else next.set('page', String(page));
    setSearchParams(next, { replace: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const leadEvent = safePage === 1 ? paginatedEvents[0] : undefined;
  const secondaryEvents = safePage === 1 ? paginatedEvents.slice(1) : paginatedEvents;

  return (
    <div className="bg-brand-cream min-h-[75vh] animate-fadeIn">
      <ScrollContextStage chapters={EVENTS_STAGE_CHAPTERS} />
      <PageAtmosphericHeader
        tone="nocturnal"
        stageNumber="01"
        petal="camellia"
        eyebrow="Agenda de Capacitaciones & Lanzamientos"
        title="Talleres &"
        emphasis="Eventos VIP"
        subtitle="Participa en nuestras masterclasses exclusivas de automaquillaje y conferencias virtuales de crecimiento empresarial."
      />

      {events.length === 0 ? (
        <AtmosphericChapterSection sectionKey="events-empty" theme="light" compact>
          <div className="p-12 text-center specular-glass-warm rounded-3xl text-stone-500 text-xs">
            No hay talleres programados en este momento. Consulta con tu líder de zona.
          </div>
        </AtmosphericChapterSection>
      ) : (
        <>
          {leadEvent && (
            <AtmosphericChapterSection
              sectionKey="events-spotlight"
              theme="light"
              chapterNumber="02"
              petal="orchid"
              petalSide="right"
            >
              <div className="stage-reveal grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-6 relative rounded-3xl overflow-hidden shadow-2xl border border-[#E6DACD] bg-[#F5EFE8]">
                  <MediaGallery
                    media={leadEvent.media}
                    fallback={leadEvent.image}
                    alt={leadEvent.title}
                    aspect="aspect-[16/11]"
                  />
                  <span className="absolute top-4 left-4 bg-[#1E1113]/90 text-brand-gold-soft border border-brand-gold/30 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full pointer-events-none">
                    {leadEvent.modality}
                  </span>
                </div>

                <div className="lg:col-span-6 space-y-5">
                  <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-apricot-dark dark:text-brand-gold-soft">
                    Próxima sesión destacada
                  </span>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-stone-900 dark:text-[#FAF8F5] leading-tight">
                    {leadEvent.title}
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">{leadEvent.description}</p>

                  <div className="divide-y divide-[#E6DACD] border-y border-[#E6DACD] dark:divide-white/10 dark:border-white/10 text-xs">
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-brand-apricot dark:text-brand-gold-soft" /> Fecha</span>
                      <strong className="text-stone-900 dark:text-[#FAF8F5]">{leadEvent.date}</strong>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <span className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-brand-apricot dark:text-brand-gold-soft" /> Horario</span>
                      <strong className="text-stone-900 dark:text-[#FAF8F5]">{leadEvent.time}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <span className="text-stone-500 dark:text-stone-400 flex items-center gap-1.5 shrink-0"><MapPin className="w-3.5 h-3.5 text-brand-apricot dark:text-brand-gold-soft" /> Lugar</span>
                      <strong className="text-stone-900 dark:text-[#FAF8F5] text-right">{leadEvent.location}</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{leadEvent.spots}</span>
                    <a
                      href={buildEventReserveHref(leadEvent)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-apricot hover:bg-brand-apricot-dark px-6 py-3 text-xs font-semibold text-white shadow-[0_12px_28px_-12px_rgba(232,93,54,0.75)] transition-colors"
                    >
                      <span>Reservar Cupo por WhatsApp</span>
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
              {secondaryEvents.length === 0 && (
                <div className="pt-8">
                  <PaginationControls currentPage={safePage} totalPages={totalPages} totalItems={events.length} pageSize={EVENTS_PAGE_SIZE} onPageChange={handlePageChange} itemName="eventos" />
                </div>
              )}
            </AtmosphericChapterSection>
          )}

          {secondaryEvents.length > 0 && (
            <AtmosphericChapterSection
              sectionKey="events-agenda"
              theme={leadEvent ? 'dark' : 'light'}
              chapterNumber={leadEvent ? '03' : '02'}
              petal="marigold"
              petalSide="left"
            >
              <div className="space-y-8">
                <div className="space-y-1">
                  <span className={`text-xs font-bold uppercase tracking-widest ${leadEvent ? 'text-brand-gold-soft' : 'text-brand-apricot-dark'}`}>
                    Agenda de Campaña
                  </span>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold">
                    Más encuentros y talleres disponibles
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {secondaryEvents.map((ev) => (
                    <EventListCard key={ev.id} event={ev} darkCard={Boolean(leadEvent)} />
                  ))}
                </div>
                <PaginationControls currentPage={safePage} totalPages={totalPages} totalItems={events.length} pageSize={EVENTS_PAGE_SIZE} onPageChange={handlePageChange} itemName="eventos" />
              </div>
            </AtmosphericChapterSection>
          )}
        </>
      )}
    </div>
  );
};
