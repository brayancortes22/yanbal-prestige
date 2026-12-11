import React from 'react';
import { AtmosphericChapterSection } from '../common/AtmosphericChapterSection';
import type { AboutTimelineItem } from '../../types';

const PILLARS = [
  {
    num: '01',
    title: 'Asesoría personalizada',
    text: 'Cada clienta recibe una recomendación según su tipo de piel, rutina y presupuesto. Sin ventas a ciegas.',
  },
  {
    num: '02',
    title: 'Productos 100 % originales',
    text: 'Trabajamos con catálogo y códigos oficiales Yanbal. Garantía de fábrica y trazabilidad por factura.',
  },
  {
    num: '03',
    title: 'Acompañamiento real',
    text: 'La consultora y su líder están disponibles por WhatsApp para resolver dudas, cambios y seguimiento.',
  },
];

interface Props {
  timelineItems: AboutTimelineItem[];
}

/** Capítulo 03 · Trayectoria continua y pilares en Espresso Nocturno. */
export const AboutTimelineChapter: React.FC<Props> = ({ timelineItems }) => (
  <AtmosphericChapterSection
    sectionKey="about-timeline"
    theme="dark"
    chapterNumber="03"
    petal="orchid"
    petalSide="right"
  >
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
      <div className="stage-reveal space-y-6 lg:col-span-7">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
            Nuestra trayectoria
          </span>
          <h2 className="font-editorial text-3xl font-bold text-[#FAF8F5] sm:text-4xl">
            Una red que crece contigo
          </h2>
        </div>

        <div className="relative space-y-7 border-l border-brand-gold/40 pl-7">
          {timelineItems.map((item, idx) => (
            <div key={`${item.year}-${idx}`} className="relative">
              <span
                aria-hidden="true"
                className="absolute -left-[33px] top-1.5 h-3 w-3 rounded-full border-2 border-[#1E1113] bg-brand-gold-soft"
              />
              <span className="font-mono text-xs font-bold tracking-wider text-brand-gold-soft">
                {item.year}
              </span>
              <h3 className="font-editorial mt-1 text-lg font-bold text-[#FAF8F5]">
                {item.title}
              </h3>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-stone-300 sm:text-sm">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="stage-reveal space-y-4 lg:col-span-5">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
          Nuestros Pilares
        </span>
        <div className="divide-y divide-white/10 border-t border-white/10">
          {PILLARS.map((pillar) => (
            <div key={pillar.num} className="space-y-2 py-5">
              <span className="font-mono text-xs font-bold text-brand-gold-soft">
                {pillar.num}
              </span>
              <h3 className="font-editorial text-lg font-bold text-[#FAF8F5]">
                {pillar.title}
              </h3>
              <p className="text-xs leading-relaxed text-stone-300">{pillar.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  </AtmosphericChapterSection>
);
