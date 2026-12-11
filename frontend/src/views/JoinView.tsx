import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { PageAtmosphericHeader } from '../components/common/PageAtmosphericHeader';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import { ScrollContextStage, type ScrollStageChapter } from '../components/common/ScrollContextStage';
import { JoinFlipCards } from '../components/join/JoinFlipCards';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';

const JOIN_STAGE_CHAPTERS: ScrollStageChapter[] = [
  { sectionKey: 'join-cards', number: '02', label: 'Elige tu Camino', note: 'Consultora o Directora' },
  { sectionKey: 'join-support', number: '03', label: 'Respaldo Real', note: 'Conoce la línea' },
];

export const JoinView: React.FC = () => {
  const navigate = useNavigate();
  const { joinContent } = useConfig();
  const reducedMotion = usePrefersReducedMotion();
  useScrollChoreography(reducedMotion, joinContent.updatedAt);

  return (
    <div className="bg-brand-cream min-h-[75vh] animate-fadeIn">
      <ScrollContextStage chapters={JOIN_STAGE_CHAPTERS} />
      <PageAtmosphericHeader
        tone="nocturnal"
        stageNumber="01"
        petal="camellia"
        eyebrow={joinContent.tag || 'Carrera de Emprendimiento & Liderazgo'}
        title={joinContent.title || 'Sé Parte de Nuestro Equipo'}
        subtitle={
          joinContent.subtitle ||
          'Elige la modalidad que mejor se adapte a tus metas: vende de forma libre con rentabilidad inmediata o construye una carrera corporativa liderando tu propio grupo de consultoras.'
        }
      />

      <AtmosphericChapterSection
        sectionKey="join-cards"
        theme="light"
        chapterNumber="02"
        petal="orchid"
        petalSide="left"
      >
        <div className="stage-reveal max-w-6xl mx-auto">
          {/* Módulo de Tarjetas 3D Flip Cards con Formulario al Reverso */}
          <JoinFlipCards />
        </div>
      </AtmosphericChapterSection>

      <AtmosphericChapterSection
        sectionKey="join-support"
        theme="dark"
        chapterNumber="03"
        petal="marigold"
        petalSide="right"
        compact
      >
        <div className="stage-reveal flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
              Acompañamiento real desde el día uno
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#FAF8F5]">
              ¿Quieres conocer primero los productos que vas a recomendar?
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Explora nuestras colecciones vigentes de tratamiento facial, perfumería y joyería para conocer los precios y promociones de campaña.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/catalogo')}
            className="shrink-0 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-gold-soft px-6 py-3 text-xs font-bold text-stone-950 shadow-xl transition-colors hover:bg-amber-200 cursor-pointer"
          >
            <span>Explorar Catálogo Vigente</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </AtmosphericChapterSection>
    </div>
  );
};
