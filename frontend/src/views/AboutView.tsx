import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ArrowRight } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { DEFAULT_ABOUT_SCENES, DEFAULT_ABOUT_TIMELINE } from '../data/aboutScenes';
import { PageAtmosphericHeader } from '../components/common/PageAtmosphericHeader';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import { ScrollContextStage, type ScrollStageChapter } from '../components/common/ScrollContextStage';
import { AboutTimelineChapter } from '../components/about/AboutTimelineChapter';
import { AboutWorkShowcase } from '../components/about/AboutWorkShowcase';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';

const ABOUT_STAGE_CHAPTERS: ScrollStageChapter[] = [
  { sectionKey: 'about-work', number: '02', label: 'Así Trabajamos', note: 'Escenas reales' },
  { sectionKey: 'about-timeline', number: '03', label: 'Trayectoria', note: 'Pilares ZORVELA' },
  { sectionKey: 'about-manifesto', number: '04', label: 'Nuestra Misión', note: 'Asesoría cutánea' },
  { sectionKey: 'about-impact', number: '05', label: 'Nuestro Impacto', note: 'Comunidad viva' },
];

export const AboutView: React.FC = () => {
  const navigate = useNavigate();
  const { aboutContent } = useConfig();
  const reducedMotion = usePrefersReducedMotion();
  const timelineItems =
    aboutContent.timeline?.length ? aboutContent.timeline : DEFAULT_ABOUT_TIMELINE;
  const workScenes =
    aboutContent.workScenes?.length ? aboutContent.workScenes : DEFAULT_ABOUT_SCENES;

  useScrollChoreography(reducedMotion, `${timelineItems.length}-${workScenes.length}`);

  return (
    <div className="bg-brand-cream min-h-[75vh] animate-fadeIn">
      <ScrollContextStage chapters={ABOUT_STAGE_CHAPTERS} />

      <PageAtmosphericHeader
        tone="silk"
        stageNumber="01"
        petal="camellia"
        eyebrow={aboutContent.historyTag}
        title={aboutContent.historyTitle}
        subtitle={aboutContent.historyDesc}
      />

      {/* Capítulo 02 · Consultoras en Acción (Escenas Reales Editables por CMS) */}
      <AtmosphericChapterSection
        sectionKey="about-work"
        theme="light"
        chapterNumber="02"
        petal="marigold"
        petalSide="left"
      >
        <AboutWorkShowcase scenes={workScenes} />
      </AtmosphericChapterSection>

      {/* Capítulo 03 · Trayectoria continua y Pilares en Espresso Nocturno */}
      <AboutTimelineChapter timelineItems={timelineItems} />

      {/* Capítulo 04 · Manifiesto de Equipo & Asesoría Fisiológica */}
      <AtmosphericChapterSection
        sectionKey="about-manifesto"
        theme="light"
        chapterNumber="04"
        petal="camellia"
        petalSide="right"
      >
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="stage-reveal space-y-6 lg:col-span-7">
            <span className="inline-block text-xs font-bold uppercase tracking-widest text-brand-apricot-dark dark:text-brand-gold-soft">
              {aboutContent.missionTag}
            </span>
            <h2 className="font-editorial text-3xl font-bold leading-tight text-stone-900 dark:text-[#FAF8F5] sm:text-4xl">
              {aboutContent.missionTitle}
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-stone-600 dark:text-stone-300 sm:text-base">
              {aboutContent.missionDesc}
            </p>

            <div className="flex items-center gap-4 border-t border-[#E6DACD] pt-6 dark:border-white/10">
              <div className="flex -space-x-3">
                <img
                  className="h-12 w-12 rounded-full border-2 border-brand-cream object-cover shadow-xs dark:border-[#1E1113]"
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                  alt="Líder"
                />
                <img
                  className="h-12 w-12 rounded-full border-2 border-brand-cream object-cover shadow-xs dark:border-[#1E1113]"
                  src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80"
                  alt="Directora"
                />
                <img
                  className="h-12 w-12 rounded-full border-2 border-brand-cream object-cover shadow-xs dark:border-[#1E1113]"
                  src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80"
                  alt="Consultora"
                />
              </div>
              <div>
                <span className="block text-sm font-bold text-stone-900 dark:text-[#FAF8F5]">
                  {aboutContent.consultantsCountText}
                </span>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  Capacitadas continuamente en dermocosmética
                </span>
              </div>
            </div>
          </div>

          <div className="stage-reveal specular-glass-warm flex flex-col justify-between space-y-6 rounded-3xl p-7 sm:p-8 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-apricot-soft text-brand-apricot-dark dark:bg-white/10 dark:text-brand-gold-soft">
                <Award className="h-6 w-6" />
              </div>
              <span className="block text-[11px] font-bold uppercase tracking-wider text-brand-apricot-dark dark:text-brand-gold-soft">
                {aboutContent.adviceTag}
              </span>
              <h3 className="font-editorial text-2xl font-bold text-stone-900 dark:text-[#FAF8F5]">
                {aboutContent.adviceTitle}
              </h3>
              <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300 sm:text-sm">
                {aboutContent.adviceDesc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/unete')}
              className="group inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-brand-apricot-dark transition-colors hover:text-brand-apricot dark:text-brand-gold-soft"
            >
              <span>Conoce el Plan de Carrera</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </AtmosphericChapterSection>

      {/* Capítulo 05 · Impacto & Cierre en Espresso Nocturno */}
      <AtmosphericChapterSection
        sectionKey="about-impact"
        theme="dark"
        chapterNumber="05"
        petal="orchid"
        petalSide="left"
        compact
      >
        <div className="stage-reveal specular-glass-dark rounded-3xl p-7 sm:p-10">
          <div className="grid grid-cols-2 gap-6 border-b border-white/15 pb-7 sm:grid-cols-4">
            {[
              { value: '6+', label: 'Años acompañando clientas' },
              { value: '4', label: 'Líneas de belleza' },
              { value: '100%', label: 'Producto original Yanbal' },
              { value: '30 días', label: 'Para reembolsos verificados' },
            ].map((stat) => (
              <div key={stat.label}>
                <strong className="font-editorial block text-3xl font-bold text-brand-gold-soft">
                  {stat.value}
                </strong>
                <span className="text-xs text-stone-300">{stat.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-lg text-xs text-stone-300 sm:text-sm">
              Explora nuestras líneas vigentes o postúlate para construir ingresos con acompañamiento real.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/catalogo')}
                className="cursor-pointer rounded-full bg-brand-gold-soft px-6 py-2.5 text-xs font-bold text-stone-950 shadow-xl transition-colors hover:bg-amber-200"
              >
                Ver catálogo de campaña
              </button>
              <button
                type="button"
                onClick={() => navigate('/unete')}
                className="cursor-pointer rounded-full border border-brand-gold/35 bg-white/10 px-6 py-2.5 text-xs font-semibold text-[#FAF8F5] transition-colors hover:bg-white/20"
              >
                Quiero unirme al equipo
              </button>
            </div>
          </div>
        </div>
      </AtmosphericChapterSection>
    </div>
  );
};
