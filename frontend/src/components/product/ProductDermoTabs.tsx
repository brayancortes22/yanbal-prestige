import React from 'react';
import { Sparkles, CheckCircle2, Lightbulb, HeartHandshake, ShieldCheck, Leaf } from 'lucide-react';
import type { Product } from '../../types';
import { ProductSpecsSummary } from './ProductSpecsSummary';

interface Props {
  product: Product;
}

export const ProductDermoTabs: React.FC<Props> = ({ product }) => {
  const botanicalTitle = product.botanicalTitle || 'Fórmula Botánica';
  const botanicalDesc = product.botanicalDesc || 'Ingredientes activos puros';
  const warrantyTitle = product.warrantyTitle || '100% Original Yanbal';
  const warrantyDesc = product.warrantyDesc || 'Garantía oficial de fábrica';
  const commitmentTitle = product.commitmentTitle || 'Compromiso Yanbal Prestige';
  const commitmentText = product.commitmentText || 'Fórmulas no testeadas en animales (Cruelty-Free), hipoalergénicas y enriquecidas con extractos botánicos de la biodiversidad andina.';

  const defaultSteps = [
    'Paso 1: Limpia tu rostro en la mañana y en la noche con gel o espuma suave.',
    'Paso 2: Aplica de 2 a 3 gotas en pómulos, frente y cuello.',
    'Paso 3: Realiza masajes ascendentes desde el centro hacia afuera hasta su absorción completa.'
  ];
  const steps = product.usageSteps && product.usageSteps.length > 0 ? product.usageSteps : defaultSteps;

  return (
    <div className="space-y-6 pt-10 border-t border-[#E6DACD] dark:border-white/10">
      <ProductSpecsSummary product={product} />

      {/* 1. Tarjetas Superiores de Fórmula Botánica y Garantía Oficial */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 sm:p-5 rounded-2xl specular-glass-warm flex items-center gap-3.5 transition-all hover:border-brand-apricot/35">
          <div className="w-10 h-10 rounded-xl bg-brand-apricot-soft text-brand-apricot-dark dark:bg-white/10 dark:text-brand-gold-soft flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-stone-900 dark:text-[#FAF8F5]">{botanicalTitle}</h4>
            <p className="text-xs text-stone-500 dark:text-stone-300">{botanicalDesc}</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl specular-glass-warm flex items-center gap-3.5 transition-all hover:border-emerald-300">
          <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-stone-900 dark:text-[#FAF8F5]">{warrantyTitle}</h4>
            <p className="text-xs text-stone-500 dark:text-stone-300">{warrantyDesc}</p>
          </div>
        </div>
      </div>

      {/* 2. Modo de Uso Clínico y Consejos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl specular-glass-warm space-y-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-4 h-4 text-brand-apricot dark:text-brand-gold-soft" />
            <h3 className="font-editorial text-lg font-bold text-stone-900 dark:text-[#FAF8F5]">
              Modo de Uso Recomendado
            </h3>
          </div>

          <div className="space-y-3">
            {steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3 text-xs text-stone-600 dark:text-stone-200 bg-brand-cream/85 dark:bg-white/5 p-3 rounded-2xl border border-[#EADFD3] dark:border-white/10">
                <CheckCircle2 className="w-4 h-4 text-brand-apricot dark:text-brand-gold-soft shrink-0 mt-0.5" />
                <span className="leading-relaxed">{step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 flex flex-col justify-between">
          <div className="p-6 rounded-3xl bg-[#FFF8EA]/90 dark:bg-[#271816] border border-brand-gold/30 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-amber-900 dark:text-brand-gold-soft">
              <Lightbulb className="w-4 h-4 text-brand-gold" />
              <h4 className="font-editorial text-base font-bold">Consejo de Belleza de tu Consultora</h4>
            </div>
            <p className="text-xs text-stone-700 dark:text-stone-200 leading-relaxed italic">
              "{product.consultantTip || 'Aplica antes de tu crema hidratante y nunca olvides tu protector solar de día.'}"
            </p>
          </div>

          <div className="p-6 rounded-3xl specular-glass-warm space-y-2">
            <div className="flex items-center gap-2 text-stone-900 dark:text-[#FAF8F5]">
              <HeartHandshake className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
              <h4 className="font-editorial text-base font-bold">{commitmentTitle}</h4>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-300 leading-relaxed">
              {commitmentText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
