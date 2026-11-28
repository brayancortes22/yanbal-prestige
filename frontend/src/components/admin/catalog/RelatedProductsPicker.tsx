import React, { useMemo, useState } from 'react';
import { Layers, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { Product, ProductRelationItem } from '../../../types';
import { SearchableSelect } from '../../common/SearchableSelect';
import { formatCop } from '../../../utils/payments';

interface Props {
  allProducts: Product[];
  currentProductId?: string;
  currentCategory?: Product['category'];
  currentBrandLine?: string;
  relatedProducts: ProductRelationItem[];
  setRelatedProducts: (items: ProductRelationItem[]) => void;
}

const inputCls =
  'w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none';

/**
 * Buscador rápido multi-criterio (SKU, nombre, línea interna y categoría) para
 * vincular productos relacionados/combos sin pelear con `<select>` largos, más
 * sugerencias automáticas en 1 clic.
 */
export const RelatedProductsPicker: React.FC<Props> = ({
  allProducts,
  currentProductId,
  currentCategory,
  currentBrandLine,
  relatedProducts,
  setRelatedProducts,
}) => {
  const [candidateId, setCandidateId] = useState('');
  const [reason, setReason] = useState('');

  const availableTargets = useMemo(() => {
    const linked = new Set(relatedProducts.map((r) => r.relatedId));
    return allProducts.filter((p) => p.id !== currentProductId && !linked.has(p.id));
  }, [allProducts, currentProductId, relatedProducts]);

  const options = useMemo(
    () =>
      availableTargets.map((p) => ({
        value: p.id,
        label: `[${p.code}] ${p.name}`,
        hint: `${p.categoryLabel}${p.brandLine ? ` · ${p.brandLine}` : ''} · ${formatCop(p.price)}`,
        keywords: `${p.code} ${p.name} ${p.brandLine || ''} ${p.categoryLabel} ${p.category}`,
      })),
    [availableTargets]
  );

  const quickSuggestions = useMemo(() => {
    const normLine = (currentBrandLine || '').trim().toLowerCase();
    return availableTargets
      .filter(
        (p) =>
          (normLine && p.brandLine?.toLowerCase() === normLine) ||
          (currentCategory && p.category === currentCategory)
      )
      .slice(0, 4);
  }, [availableTargets, currentBrandLine, currentCategory]);

  const linkProduct = (target: Product, customReason?: string) => {
    const finalReason =
      (customReason ?? reason).trim() ||
      (target.brandLine && currentBrandLine && target.brandLine === currentBrandLine
        ? `Complemento misma línea ${target.brandLine}`
        : 'Complemento sugerido para mejor efectividad');

    setRelatedProducts([
      ...relatedProducts,
      {
        relatedId: target.id,
        code: target.code,
        name: target.name,
        price: target.price,
        image: target.image,
        reason: finalReason,
      },
    ]);
    setCandidateId('');
    setReason('');
  };

  const handleLinkSelected = () => {
    const target = availableTargets.find((p) => p.id === candidateId);
    if (target) linkProduct(target);
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-stone-800">
          <Layers className="h-3.5 w-3.5 text-orange-600" />
          <span>Productos Relacionados / Combos Recomendados ({relatedProducts.length})</span>
        </span>
        <span className="text-[10px] text-stone-400">
          Busca por SKU, nombre, línea o categoría ({availableTargets.length} disponibles)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
        <div className="sm:col-span-6">
          <SearchableSelect
            options={options}
            value={candidateId}
            onChange={setCandidateId}
            placeholder="Buscar SKU o producto complementario..."
            emptyMessage="Sin coincidencias en catálogo"
            clearable
          />
        </div>
        <input
          type="text"
          placeholder="Motivo (ej: Sella hidratación / Rutina PM)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={`sm:col-span-4 ${inputCls}`}
        />
        <button
          type="button"
          onClick={handleLinkSelected}
          disabled={!candidateId}
          className="sm:col-span-2 px-3 py-2 rounded-xl bg-stone-900 disabled:bg-stone-300 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Vincular</span>
        </button>
      </div>

      {quickSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800">
            <Sparkles className="h-3 w-3" /> Sugeridos:
          </span>
          {quickSuggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => linkProduct(s)}
              className="rounded-full border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-[10px] font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer transition-colors"
              title={`Vincular [${s.code}] ${s.name}`}
            >
              + [{s.code}] {s.name.length > 26 ? `${s.name.slice(0, 26)}…` : s.name}
            </button>
          ))}
        </div>
      )}

      {relatedProducts.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {relatedProducts.map((rel) => (
            <div
              key={rel.relatedId}
              className="flex items-center justify-between gap-2 rounded-xl bg-stone-50 px-3 py-1.5 text-[11px] border border-stone-100"
            >
              <div className="flex items-center gap-2 min-w-0">
                {rel.image && (
                  <img
                    src={rel.image}
                    alt=""
                    className="h-7 w-7 rounded-md border border-stone-200 object-cover shrink-0"
                    onError={(e) => {
                      e.currentTarget.style.visibility = 'hidden';
                    }}
                  />
                )}
                <div className="min-w-0">
                  <strong className="text-stone-800 block truncate">
                    [{rel.code}] {rel.name}
                  </strong>
                  <span className="text-stone-500 block truncate">{rel.reason}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Desvincular ${rel.name}`}
                onClick={() =>
                  setRelatedProducts(relatedProducts.filter((r) => r.relatedId !== rel.relatedId))
                }
                className="text-stone-400 hover:text-red-500 cursor-pointer shrink-0 p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
