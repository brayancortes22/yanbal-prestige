import React from 'react';
import { BookOpen, MessageCircle } from 'lucide-react';
import { AtmosphericChapterSection } from '../common/AtmosphericChapterSection';
import { useConfig } from '../../context/ConfigContext';

/** Capítulo nocturno final del catálogo con cartilla PDF y asesoría WhatsApp. */
export const CatalogConciergeBand: React.FC = () => {
  const { digitalCatalog, footerConfig } = useConfig();

  return (
    <AtmosphericChapterSection
      sectionKey="catalog-concierge"
      theme="dark"
      chapterNumber="02"
      petal="orchid"
      petalSide="right"
      compact
    >
      <div className="stage-reveal grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
            {digitalCatalog.badge}
          </span>
          <h2 className="font-editorial text-3xl font-bold text-[#FAF8F5] sm:text-4xl">
            {digitalCatalog.title}{' '}
            <span className="italic text-brand-gold-soft">{digitalCatalog.titleHighlight}</span>
          </h2>
          <p className="max-w-2xl text-xs leading-relaxed text-stone-300 sm:text-sm">
            {digitalCatalog.description}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
          {digitalCatalog.catalogPdfUrl && (
            <a
              href={digitalCatalog.catalogPdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-gold-soft px-6 py-3 text-xs font-bold text-stone-950 shadow-xl transition-colors hover:bg-amber-200"
            >
              <BookOpen className="h-4 w-4" />
              <span>Ver Cartilla PDF</span>
            </a>
          )}
          <a
            href={footerConfig.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-brand-gold/35 bg-white/5 px-6 py-3 text-xs font-semibold text-[#FAF8F5] transition-colors hover:bg-white/15"
          >
            <MessageCircle className="h-4 w-4 text-emerald-400" />
            <span>Asesoría por WhatsApp</span>
          </a>
        </div>
      </div>
    </AtmosphericChapterSection>
  );
};
