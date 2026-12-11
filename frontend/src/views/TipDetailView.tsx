import React, { useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, ChevronRight, Clock, MessageCircle, User } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { TipContent } from '../components/tips/TipContent';
import { TipCard } from '../components/tips/TipCard';
import { formatTipDate, readingMinutes } from '../components/tips/tipUtils';
import { MediaGallery } from '../components/media/MediaGallery';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';
import type { MediaItem } from '../types';

export const TipDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { tips, footerConfig } = useConfig();
  const reducedMotion = usePrefersReducedMotion();

  const tip = tips.find((item) => item.id === id);
  useScrollChoreography(reducedMotion, tip?.id);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  const gallery = useMemo<MediaItem[]>(() => {
    if (!tip) return [];
    const items: MediaItem[] = [{ id: `${tip.id}-cover`, url: tip.image, type: 'image', alt: tip.title }];
    if (tip.videoUrl) {
      items.push({ id: `${tip.id}-video`, url: tip.videoUrl, type: 'video', alt: tip.title });
    }
    return items;
  }, [tip]);

  const related = useMemo(
    () =>
      tips
        .filter((item) => item.active && item.id !== tip?.id)
        .sort((a, b) => a.order - b.order)
        .slice(0, 3),
    [tips, tip?.id]
  );

  if (!tip) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 bg-brand-cream text-center space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-stone-900 dark:text-[#FAF8F5]">Consejo no encontrado</h2>
        <p className="text-xs text-stone-500 dark:text-stone-300 max-w-sm">
          Este tip no existe o fue retirado de la colección.
        </p>
        <button
          type="button"
          onClick={() => navigate('/tips')}
          className="px-5 py-2.5 rounded-full bg-stone-900 dark:bg-brand-gold-soft dark:text-stone-950 text-white text-xs font-semibold cursor-pointer"
        >
          Ver todos los tips
        </button>
      </div>
    );
  }

  return (
    <div className="bg-brand-cream min-h-[85vh] animate-fadeIn">
      <AtmosphericChapterSection
        sectionKey="tip-article"
        theme="light"
        chapterNumber="01"
        petal="orchid"
        petalSide="right"
        compact
      >
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="specular-glass-warm rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-300">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link to="/" className="hover:text-stone-900 dark:hover:text-white transition-colors">Inicio</Link>
              <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              <Link to="/tips" className="hover:text-stone-900 dark:hover:text-white transition-colors">Tips & Consejos</Link>
              <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-brand-apricot-dark dark:text-brand-gold-soft font-semibold">{tip.category}</span>
            </div>

            <Link
              to="/tips"
              className="self-start sm:self-auto inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a los tips</span>
            </Link>
          </div>

          <header className="space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-brand-apricot-soft text-brand-apricot-dark border border-brand-apricot/20 dark:bg-white/10 dark:text-brand-gold-soft dark:border-brand-gold/30 text-[10px] font-bold uppercase tracking-widest">
              {tip.category}
            </span>

            <h1 className="font-editorial text-3xl sm:text-4xl text-stone-900 dark:text-[#FAF8F5] font-bold leading-tight">
              {tip.title}
            </h1>

            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">{tip.summary}</p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-stone-500 dark:text-stone-400 pt-1">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> {tip.author}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> {formatTipDate(tip.createdAt)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> {readingMinutes(tip.content)} min de lectura
              </span>
            </div>
          </header>

          <MediaGallery
            media={gallery}
            fallback={tip.image}
            alt={tip.title}
            aspect="aspect-[16/10]"
          />

          <article className="stage-reveal specular-glass-warm rounded-3xl p-6 sm:p-10 max-w-none">
            <TipContent content={tip.content} />
          </article>
        </div>
      </AtmosphericChapterSection>

      <AtmosphericChapterSection
        sectionKey="tip-concierge"
        theme="dark"
        chapterNumber="02"
        petal="marigold"
        petalSide="left"
        compact
      >
        <div className="stage-reveal max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
              Asesoría personalizada
            </span>
            <h2 className="font-editorial text-2xl font-bold text-[#FAF8F5]">
              ¿Quieres aplicar este consejo con acompañamiento?
            </h2>
          </div>
          <a
            href={footerConfig.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 px-6 py-3 rounded-full bg-brand-apricot hover:bg-brand-apricot-dark text-white text-xs font-semibold inline-flex items-center gap-2 shadow-[0_12px_28px_-12px_rgba(232,93,54,0.75)] transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Escribir por WhatsApp</span>
          </a>
        </div>
      </AtmosphericChapterSection>

      {related.length > 0 && (
        <AtmosphericChapterSection
          sectionKey="tip-related"
          theme="light"
          petal="orchid"
          petalSide="right"
          compact
        >
          <section className="stage-reveal max-w-4xl mx-auto space-y-5">
            <h2 className="font-editorial text-2xl font-bold text-stone-900 dark:text-[#FAF8F5]">
              Sigue leyendo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))] gap-5">
              {related.map((item) => (
                <TipCard key={item.id} tip={item} />
              ))}
            </div>
          </section>
        </AtmosphericChapterSection>
      )}
    </div>
  );
};
