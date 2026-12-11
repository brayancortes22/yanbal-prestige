import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext';
import { CampaignCountdown } from '../common/CampaignCountdown';

const FALLBACK_CATALOG_COVER =
  'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80';

/**
 * Capítulo 05 — Catálogo Digital y Campaña Vigente, integrado por completo en
 * la estética nocturna Espresso Gold de los capítulos botánicos y alimentado
 * dinámicamente por `digitalCatalog` y `announcements` del CMS.
 */
export const DigitalCatalogBanner: React.FC = () => {
  const navigate = useNavigate();
  const { digitalCatalog, announcements, linesAccordion } = useConfig();
  const chapterNum = String(linesAccordion.length + 1).padStart(2, '0');

  return (
    <section
      data-stage-section="catalog"
      data-stage-category="none"
      data-stage-theme="dark"
      className="relative flex min-h-[76svh] items-center overflow-hidden border-b border-stone-800 bg-[#1E1113] text-[#FAF8F5]"
    >
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/images/home/chapter-nocturnal-bokeh.webp"
          alt=""
          className="h-full w-full object-cover opacity-80"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(22,12,14,0.92) 0%, rgba(22,12,14,0.74) 55%, rgba(22,12,14,0.34) 100%)',
          }}
        />
      </div>

      <img
        src="/images/home/petal-marigold-cutout.webp"
        alt=""
        aria-hidden="true"
        data-parallax-speed="-0.18"
        data-parallax-rotate="-8"
        className="pointer-events-none absolute -bottom-4 right-2 z-[6] w-24 select-none opacity-75 md:drop-shadow-2xl sm:w-32 lg:-bottom-6 lg:right-6 lg:w-44"
      />

      <div className="relative z-30 mx-auto w-full max-w-7xl px-5 py-16 sm:px-10 sm:py-24 lg:px-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="stage-reveal max-w-xl space-y-5 lg:col-span-6">
            <div className="flex items-end gap-4">
              <span
                data-parallax-speed="0.1"
                className="stage-numeral block"
                style={{ color: 'var(--stage-num-dark)' }}
              >
                {chapterNum}
              </span>
              <span className="mb-2 inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-brand-gold-soft">
                {digitalCatalog.badge}
              </span>
            </div>

            <h2 className="font-editorial text-3xl font-bold leading-tight sm:text-4xl lg:text-[2.7rem]">
              {digitalCatalog.title}{' '}
              <span className="italic font-serif text-brand-gold-soft">
                {digitalCatalog.titleHighlight}
              </span>
            </h2>

            <p className="text-sm font-medium leading-relaxed text-stone-300 sm:text-base">
              {digitalCatalog.description}
            </p>

            {(announcements.campaignCountdownActive ?? true) && (
              <div className="pt-1">
                <CampaignCountdown
                  endDateIso={announcements.campaignEndDate}
                  campaignName={announcements.campaignName}
                  variant="card"
                />
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  navigate('/catalogo');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-brand-gold-soft px-6 py-3 text-xs font-bold text-stone-950 shadow-xl transition-transform duration-200 hover:-translate-y-0.5 hover:bg-amber-200"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Explorar Tienda & Campaña Vigente</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-6">
            <div className="specular-glass-dark relative w-full max-w-[320px] -rotate-2 overflow-hidden rounded-3xl p-2.5 transition-transform duration-500 hover:rotate-0">
              <div className="overflow-hidden rounded-2xl bg-stone-900">
                <img
                  src={digitalCatalog.coverImage?.trim() || FALLBACK_CATALOG_COVER}
                  alt="Portada Catálogo Digital Yanbal"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = FALLBACK_CATALOG_COVER;
                  }}
                  className="h-72 w-full object-cover"
                />
                <div className="space-y-1 p-4 text-center">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-brand-gold-soft">
                    <Sparkles className="h-3 w-3" /> Edición Digital
                  </span>
                  <span className="block text-xs font-bold uppercase tracking-wider text-white">
                    {digitalCatalog.specialEditionText}
                  </span>
                  <span className="block text-[11px] text-stone-300">
                    {digitalCatalog.discountText}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
