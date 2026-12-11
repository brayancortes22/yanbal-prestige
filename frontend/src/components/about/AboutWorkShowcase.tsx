import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, UserCheck } from 'lucide-react';
import type { AboutWorkScene } from '../../types';
import { resolveMediaUrl } from '../../utils/apiBase';

interface AboutWorkShowcaseProps {
  scenes: AboutWorkScene[];
}

const FALLBACK_SCENE_IMG =
  'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=900&q=80';

/**
 * Escenas reales de consultoras asesorando, aplicando tratamientos y entregando pedidos.
 * En móvil incluye selector interactivo por pasos para no perder detalles;
 * todas las fotos y textos se editan dinámicamente desde Contenido CMS.
 */
export const AboutWorkShowcase: React.FC<AboutWorkShowcaseProps> = ({ scenes }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  if (scenes.length === 0) return null;

  const safeIdx = Math.min(activeIndex, scenes.length - 1);
  const current = scenes[safeIdx];

  const handlePrev = () =>
    setActiveIndex((prev) => (prev - 1 + scenes.length) % scenes.length);
  const handleNext = () =>
    setActiveIndex((prev) => (prev + 1) % scenes.length);

  return (
    <div className="space-y-8">
      <div className="stage-reveal flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-brand-apricot-dark dark:text-brand-gold-soft">
            <Sparkles className="h-3.5 w-3.5" />
            Así trabajamos cada día
          </span>
          <h2 className="font-editorial text-3xl font-bold leading-tight text-stone-900 dark:text-[#FAF8F5] sm:text-4xl">
            Consultoras reales,{' '}
            <em className="italic text-brand-apricot dark:text-brand-gold-soft">
              cuidado cercano
            </em>
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-stone-600 dark:text-stone-300 sm:text-sm">
          Desde explicarte cómo aplicar cada tratamiento hasta entregar tu pedido empacado con dedicación.
        </p>
      </div>

      {/* Escena destacada interactiva con selector visible en móvil y tablet */}
      <div className="stage-reveal specular-glass-warm grid grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12">
        <div className="relative aspect-[4/3] overflow-hidden bg-[#F5EFE8] dark:bg-[#231417] sm:aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
          <img
            src={resolveMediaUrl(current.image?.trim() || FALLBACK_SCENE_IMG)}
            alt={current.title}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_SCENE_IMG;
            }}
            className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(20,12,14,0.12) 0%, rgba(20,12,14,0.02) 45%, rgba(20,12,14,0.65) 100%)',
            }}
          />

          <span className="absolute left-4 top-4 rounded-full border border-brand-gold/30 bg-[#1E1113]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-brand-gold-soft backdrop-blur-md">
            {current.badge}
          </span>

          {current.advisorName && (
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold backdrop-blur-md">
                <UserCheck className="h-3.5 w-3.5 text-brand-gold-soft" />
                {current.advisorName}
              </span>
              <span className="font-mono text-[11px] font-bold text-brand-gold-soft">
                {String(safeIdx + 1).padStart(2, '0')} / {String(scenes.length).padStart(2, '0')}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between gap-6 p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-brand-apricot-dark dark:text-brand-gold-soft">
                ESCENA {String(safeIdx + 1).padStart(2, '0')}
              </span>
              {scenes.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Escena anterior"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DACD] bg-white/80 text-stone-700 transition-colors hover:border-brand-apricot dark:border-white/15 dark:bg-white/10 dark:text-stone-200 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Siguiente escena"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6DACD] bg-white/80 text-stone-700 transition-colors hover:border-brand-apricot dark:border-white/15 dark:bg-white/10 dark:text-stone-200 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <h3 className="font-editorial text-2xl font-bold leading-snug text-stone-900 dark:text-[#FAF8F5]">
              {current.title}
            </h3>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300 sm:text-sm">
              {current.caption}
            </p>
          </div>

          <div className="space-y-2.5 border-t border-[#E6DACD] pt-4 dark:border-white/10">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Explorar cada momento
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              {scenes.map((scene, idx) => {
                const isSelected = idx === safeIdx;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-brand-apricot bg-brand-apricot-soft/75 text-stone-900 shadow-xs dark:border-brand-gold/45 dark:bg-white/10 dark:text-[#FAF8F5]'
                        : 'border-[#E6DACD]/80 bg-white/55 text-stone-600 hover:border-brand-apricot/40 dark:border-white/10 dark:bg-white/5 dark:text-stone-300'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(scene.image?.trim() || FALLBACK_SCENE_IMG)}
                      alt=""
                      aria-hidden="true"
                      className="h-10 w-10 shrink-0 rounded-xl object-cover"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[10px] font-bold uppercase tracking-wider text-brand-apricot-dark dark:text-brand-gold-soft">
                        {scene.badge}
                      </span>
                      <span className="block truncate text-xs font-semibold">
                        {scene.title}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
