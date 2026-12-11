import React from 'react';
import { BookOpen, ShieldAlert, Sparkles } from 'lucide-react';
import type { Product } from '../../types';
import { formatUnitPrice } from '../../utils/promoConditions';

interface Props {
  product: Product;
}

/** Muestra en PDP las especificaciones de cartilla según categoría y alertas clínicas. */
export const ProductSpecsSummary: React.FC<Props> = ({ product }) => {
  const specs = product.categorySpecs;
  const cond = product.purchaseCondition;
  const unitPrice = formatUnitPrice(
    product.price,
    product.netContentValue,
    product.netContentUnit
  );

  const pairs: Array<{ label: string; value: string }> = [
    product.brandLine ? { label: 'Línea / Colección', value: product.brandLine } : null,
    product.netContentValue && product.netContentUnit
      ? {
          label: 'Contenido neto',
          value: `${product.netContentValue} ${product.netContentUnit}${unitPrice ? ` (${unitPrice})` : ''}`,
        }
      : null,
    product.catalogPage ? { label: 'Cartilla C12', value: `Pág. ${product.catalogPage}` } : null,
    specs?.concentration ? { label: 'Concentración', value: specs.concentration } : null,
    specs?.olfactoryFamily ? { label: 'Familia olfativa', value: specs.olfactoryFamily } : null,
    specs?.olfactoryNotes ? { label: 'Notas', value: specs.olfactoryNotes } : null,
    specs?.intensity ? { label: 'Intensidad', value: specs.intensity } : null,
    specs?.layeringComplements
      ? { label: 'Capas sugeridas', value: specs.layeringComplements }
      : null,
    specs?.platingMaterial ? { label: 'Material / Baño', value: specs.platingMaterial } : null,
    specs?.stones ? { label: 'Piedras / Cristales', value: specs.stones } : null,
    specs?.dimensions ? { label: 'Medidas', value: specs.dimensions } : null,
    specs?.closureType ? { label: 'Cierre', value: specs.closureType } : null,
    specs?.makeupZone ? { label: 'Zona', value: specs.makeupZone } : null,
    specs?.subtone ? { label: 'Subtono', value: specs.subtone } : null,
    specs?.finish ? { label: 'Acabado', value: specs.finish } : null,
    specs?.durationHours ? { label: 'Duración', value: specs.durationHours } : null,
    specs?.waterproof ? { label: 'Resistencia', value: 'A prueba de agua / No transfer' } : null,
    specs?.skinOrHairType ? { label: 'Tipo piel / cabello', value: specs.skinOrHairType } : null,
    specs?.routineMoment ? { label: 'Rutina', value: specs.routineMoment } : null,
    specs?.keyActives ? { label: 'Activos clave', value: specs.keyActives } : null,
    specs?.spfSpectrum ? { label: 'Protección / Filtros', value: specs.spfSpectrum } : null,
  ].filter((x): x is { label: string; value: string } => Boolean(x));

  const hasAlerts = Boolean(cond?.ageWarning || cond?.safetyWarning);
  const tags = specs?.freeOfTags || [];

  if (pairs.length === 0 && !hasAlerts && tags.length === 0) return null;

  return (
    <div className="space-y-3 rounded-3xl specular-glass-warm p-5">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-[#FAF8F5]">
        <BookOpen className="h-4 w-4 text-brand-apricot dark:text-brand-gold-soft" />
        <span>Especificaciones de Cartilla</span>
      </div>

      {pairs.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {pairs.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#EADFD3] bg-white/85 dark:border-white/10 dark:bg-white/5 px-3.5 py-2.5 text-xs"
            >
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-400">
                {item.label}
              </span>
              <strong className="text-stone-800 dark:text-[#FAF8F5] font-semibold">{item.value}</strong>
            </div>
          ))}
        </div>
      )}

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 dark:border-emerald-700/40 dark:bg-emerald-950/50 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200"
            >
              <Sparkles className="h-3 w-3" />
              {tag}
            </span>
          ))}
        </div>
      )}

      {hasAlerts && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/80 dark:border-rose-700/40 dark:bg-rose-950/40 p-3 text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {cond?.ageWarning && <p className="font-semibold">Edad / Apto: {cond.ageWarning}</p>}
            {cond?.safetyWarning && <p>{cond.safetyWarning}</p>}
          </div>
        </div>
      )}
    </div>
  );
};
