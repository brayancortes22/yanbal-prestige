import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, X } from 'lucide-react';
import { PaginationControls } from '../common/PaginationControls';
import { useConfig } from '../../context/ConfigContext';
import { useQueryPageState } from '../../hooks/usePersistedState';
import type { VideoTipItem } from '../../types';

const PAGE_SIZE = 3;
const FALLBACK_VIDEO_THUMB =
  'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80';

/**
 * Capítulo final — Tutoriales y Rituales en Video, unificado bajo la misma línea
 * visual Silk Champagne con tarjetas especulares y modal en portal para evitar
 * conflictos de apilamiento.
 */
export const VideoSection: React.FC = () => {
  const { videoTips, linesAccordion } = useConfig();
  const [activeVideo, setActiveVideo] = useState<VideoTipItem | null>(null);
  const [currentPage, setCurrentPage] = useQueryPageState('vpage');
  const activeVideos = videoTips.filter((v) => v.active);
  const displayVideos = activeVideos.length > 0 ? activeVideos : videoTips;
  const chapterNum = String(linesAccordion.length + 2).padStart(2, '0');

  const totalPages = Math.max(1, Math.ceil(displayVideos.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVideos = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return displayVideos.slice(start, start + PAGE_SIZE);
  }, [displayVideos, safePage]);

  const modalNode =
    activeVideo && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-stone-950/85 p-4 backdrop-blur-sm animate-fadeIn"
            onClick={() => setActiveVideo(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
          >
            <div
              className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-stone-800 bg-stone-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-stone-800 p-4">
                <span className="text-xs font-semibold text-stone-200">
                  Reproduciendo: {activeVideo.title}
                </span>
                <button
                  type="button"
                  aria-label="Cerrar video"
                  onClick={() => setActiveVideo(null)}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-stone-800 text-stone-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {activeVideo.videoUrl ? (
                <video
                  src={activeVideo.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  className="aspect-video w-full bg-black"
                />
              ) : (
                <div className="flex aspect-video flex-col items-center justify-center space-y-4 bg-black p-8 text-center">
                  <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-orange-600/20 text-orange-500">
                    <Play className="ml-1 h-8 w-8 fill-current" />
                  </div>
                  <p className="max-w-sm text-xs text-stone-400">
                    Este tutorial aún no tiene archivo de video. La administración puede subirlo desde Contenido CMS.
                  </p>
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section
      data-stage-section="videos"
      data-stage-category="none"
      data-stage-theme="light"
      className="relative overflow-hidden bg-brand-cream py-20 sm:py-24 dark:bg-[#140C0E]"
    >
      <div className="pointer-events-none absolute inset-0 z-0 opacity-60">
        <img
          src="/images/home/hero-bokeh-silk.webp"
          alt=""
          className="h-full w-full object-cover dark:hidden"
        />
        <img
          src="/images/home/chapter-nocturnal-bokeh.webp"
          alt=""
          className="hidden h-full w-full object-cover opacity-80 dark:block"
        />
      </div>

      <img
        src="/images/home/floral-camellia-cutout.webp"
        alt=""
        aria-hidden="true"
        data-parallax-speed="-0.15"
        data-parallax-rotate="6"
        className="pointer-events-none absolute -bottom-6 -right-4 z-[6] w-24 select-none opacity-70 md:drop-shadow-xl sm:w-32 lg:-bottom-10 lg:-right-8 lg:w-44"
      />

      <div className="relative z-30 mx-auto max-w-7xl space-y-10 px-5 sm:px-10 lg:px-14">
        <div className="stage-reveal flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1">
            <div className="flex items-end gap-3">
              <span
                className="stage-numeral block text-5xl sm:text-6xl text-brand-apricot/15 dark:text-brand-gold-soft/20"
              >
                {chapterNum}
              </span>
              <span className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-apricot-dark dark:text-brand-gold-soft">
                Tutoriales & Rituales
              </span>
            </div>
            <h2 className="font-editorial text-3xl font-bold text-stone-950 dark:text-[#FAF8F5] sm:text-4xl">
              Últimos Videos
            </h2>
          </div>
          <p className="max-w-md text-xs font-medium leading-relaxed text-stone-600 dark:text-stone-300 sm:text-sm">
            Aprende a aplicar cada tratamiento paso a paso junto a nuestras asesoras expertas.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {paginatedVideos.map((vid) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => setActiveVideo(vid)}
              className="group specular-glass-warm flex cursor-pointer flex-col overflow-hidden rounded-3xl text-left transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-200">
                <img
                  src={vid.image?.trim() || FALLBACK_VIDEO_THUMB}
                  alt={vid.title}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_VIDEO_THUMB;
                  }}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-stone-900/25 transition-colors group-hover:bg-stone-900/40" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-brand-apricot shadow-lg transition-transform duration-200 group-hover:scale-110 group-hover:bg-brand-apricot group-hover:text-white">
                    <Play className="ml-1 h-6 w-6 fill-current" />
                  </div>
                </div>
                <span className="absolute bottom-3 right-3 rounded-lg bg-stone-950/80 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-white">
                  {vid.duration}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between space-y-2 p-6">
                <h3 className="font-editorial text-base font-bold text-stone-900 dark:text-[#FAF8F5] transition-colors group-hover:text-brand-apricot dark:group-hover:text-brand-gold-soft sm:text-lg">
                  {vid.title}
                </h3>
                <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">{vid.description}</p>
              </div>
            </button>
          ))}
        </div>

        <PaginationControls
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={displayVideos.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemName="videos"
        />
      </div>

      {modalNode}
    </section>
  );
};
