import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ProductVariantOption } from '../../../types';

interface Props {
  variantSkus: ProductVariantOption[];
  setVariantSkus: (next: ProductVariantOption[]) => void;
  variantsText: string;
  setVariantsText: (next: string) => void;
}

const inputCls =
  'w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none';

/**
 * Permite registrar variantes de cartilla que tienen SKU propio (tallas de sortijas,
 * iniciales A-Z, tonos + acabado hidratante/matificante o pares 2x1 combinables).
 */
export const ProductVariantMatrix: React.FC<Props> = ({
  variantSkus,
  setVariantSkus,
  variantsText,
  setVariantsText,
}) => {
  const [label, setLabel] = useState('');
  const [sku, setSku] = useState('');
  const [subtone, setSubtone] = useState('');

  const syncPlainVariants = (list: ProductVariantOption[]) => {
    const labels = list.map((v) => (v.sku ? `${v.label} (Cód. ${v.sku})` : v.label));
    if (labels.length > 0) setVariantsText(labels.join('\n'));
  };

  const handleAdd = () => {
    if (!label.trim()) return;
    const next = [
      ...variantSkus,
      {
        label: label.trim(),
        sku: sku.trim().toUpperCase() || undefined,
        subtone: subtone.trim() || undefined,
      },
    ];
    setVariantSkus(next);
    syncPlainVariants(next);
    setLabel('');
    setSku('');
    setSubtone('');
  };

  const handleRemove = (idx: number) => {
    const next = variantSkus.filter((_, i) => i !== idx);
    setVariantSkus(next);
    syncPlainVariants(next);
  };

  return (
    <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-stone-800">
          Variantes / Tonos / Tallas con SKU propio ({variantSkus.length})
        </span>
        <span className="text-[10px] text-stone-400">
          Ej: Talla 6 → 43846 · 1N Hidratante → 5187
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
        <input
          type="text"
          placeholder="Nombre (ej. Talla 6 o 1N Hidratante)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          className={`sm:col-span-5 ${inputCls}`}
        />
        <input
          type="text"
          placeholder="SKU propio (opcional)"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          className={`sm:col-span-3 font-mono ${inputCls}`}
        />
        <input
          type="text"
          placeholder="Subtono (C/N/F)"
          value={subtone}
          onChange={(e) => setSubtone(e.target.value)}
          className={`sm:col-span-2 ${inputCls}`}
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!label.trim()}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white disabled:bg-stone-300 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Añadir</span>
        </button>
      </div>

      {variantSkus.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {variantSkus.map((v, idx) => (
            <span
              key={`${v.label}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-800"
            >
              <span>{v.label}</span>
              {v.sku && <strong className="font-mono text-amber-800">#{v.sku}</strong>}
              {v.subtone && <span className="text-[10px] text-stone-500">({v.subtone})</span>}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                className="text-stone-400 hover:text-red-500 cursor-pointer"
                aria-label={`Eliminar variante ${v.label}`}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {variantSkus.length === 0 && (
        <input
          type="text"
          placeholder="O escribe variantes simples separadas por | (ej: Talla 6 | Talla 7)"
          value={variantsText}
          onChange={(e) => setVariantsText(e.target.value)}
          className={inputCls}
        />
      )}
    </div>
  );
};
