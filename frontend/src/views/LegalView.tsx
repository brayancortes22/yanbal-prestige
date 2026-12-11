import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { PageAtmosphericHeader } from '../components/common/PageAtmosphericHeader';
import { AtmosphericChapterSection } from '../components/common/AtmosphericChapterSection';
import { useConfig } from '../context/ConfigContext';
import {
  usePrefersReducedMotion,
  useScrollChoreography,
} from '../hooks/useScrollChoreography';
import type { LegalKind } from '../types';

const ORDER: LegalKind[] = ['terminos', 'privacidad', 'cookies', 'devoluciones'];
const LABELS: Record<LegalKind, string> = {
  terminos: 'Términos y Condiciones',
  privacidad: 'Política de Privacidad',
  cookies: 'Política de Cookies',
  devoluciones: 'Devoluciones y Reembolsos',
};

export const LegalView: React.FC<{ kind: LegalKind }> = ({ kind }) => {
  const { legalDocs, footerConfig } = useConfig();
  const reducedMotion = usePrefersReducedMotion();
  useScrollChoreography(reducedMotion, kind);
  const content = legalDocs[kind];

  return (
    <div className="min-h-[75vh] bg-brand-cream animate-fadeIn">
      <PageAtmosphericHeader
        tone="silk"
        stageNumber="01"
        petal="orchid"
        eyebrow={content.tag}
        title={content.title}
        subtitle={content.intro}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {ORDER.map((item) => (
              <Link
                key={item}
                to={`/${item}`}
                className={`rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  item === kind
                    ? 'border-[#1E1113] bg-[#1E1113] text-[#FAF8F5] dark:border-brand-gold-soft dark:bg-brand-gold-soft dark:text-stone-950 shadow-sm'
                    : 'border-[#E6DACD] bg-white/85 text-stone-600 hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-stone-200 dark:hover:bg-white/15'
                }`}
              >
                {LABELS[item]}
              </Link>
            ))}
          </div>
          <span className="text-[10px] text-stone-500 dark:text-stone-400">
            Última actualización: noviembre de 2026 · Documento informativo.
          </span>
        </div>
      </PageAtmosphericHeader>

      <AtmosphericChapterSection
        sectionKey="legal-document"
        theme="light"
        petal="camellia"
        petalSide="left"
        compact
      >
        <div className="stage-reveal mx-auto max-w-4xl">
          <article className="specular-glass-warm space-y-6 rounded-3xl p-6 sm:p-10">
            <div className="divide-y divide-[#EADFD3] dark:divide-white/10">
              {content.sections.map((section, idx) => (
                <section key={section.heading} className="space-y-2 py-5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-[11px] font-bold text-brand-apricot-dark dark:text-brand-gold-soft">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h2 className="font-editorial text-lg sm:text-xl font-bold text-stone-900 dark:text-[#FAF8F5]">
                      {section.heading}
                    </h2>
                  </div>
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/90 dark:border-emerald-700/40 dark:bg-emerald-950/45 p-3.5 text-xs text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <span>
                Tus datos y tus compras están protegidos bajo Ley 1581 de Habeas Data. Si algo no coincide con lo prometido, escríbenos y lo resolvemos por el canal oficial.
              </span>
            </div>
          </article>
        </div>
      </AtmosphericChapterSection>

      <AtmosphericChapterSection
        sectionKey="legal-contact"
        theme="dark"
        chapterNumber="02"
        petal="orchid"
        petalSide="right"
        compact
      >
        <div className="stage-reveal flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-gold-soft">
              Transparencia & Soporte Oficial
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#FAF8F5]">
              ¿Tienes inquietudes sobre privacidad o pedidos?
            </h2>
            <p className="text-xs sm:text-sm text-stone-300">
              Escríbenos a {footerConfig.contactEmail} o contáctanos directamente por nuestro canal verificado.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={footerConfig.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-apricot px-6 py-3 text-xs font-semibold text-white hover:bg-brand-apricot-dark transition-colors"
            >
              <span>Canal WhatsApp Oficial</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </AtmosphericChapterSection>
    </div>
  );
};
