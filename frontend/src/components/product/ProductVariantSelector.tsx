import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { ProductVariantOption } from '../../types';
import { getProductVariantConfig } from '../../data/productVariants';

interface ProductVariantSelectorProps {
  code: string;
  variants?: string[];
  variantSkus?: ProductVariantOption[];
  value: string;
  onChange: (value: string) => void;
}

export const ProductVariantSelector: React.FC<ProductVariantSelectorProps> = ({
  code,
  variants,
  variantSkus,
  value,
  onChange,
}) => {
  const preset = getProductVariantConfig(code);
  const structuredOptions = (variantSkus || [])
    .filter((v) => v.label?.trim())
    .map((v) => (v.sku ? `${v.label.trim()} (Cód. ${v.sku.trim()})` : v.label.trim()));
  const dynamicOptions = (variants || []).map((v) => v.trim()).filter(Boolean);
  const mergedOptions = structuredOptions.length > 0 ? structuredOptions : dynamicOptions;
  const config =
    preset ||
    (mergedOptions.length > 0
      ? {
          label: 'Variantes disponibles (tono / talla / presentación)',
          options: mergedOptions,
          allowCustom: true,
          placeholder: 'O especifica otra preferencia',
        }
      : null);

  if (!config) {
    return (
      <div className="space-y-1.5">
        <label className="text-[11px] font-semibold text-stone-600 block">
          Tono, talla o nota de pedido (opcional)
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ej: Empaque regalo, tono o preferencia"
          maxLength={80}
          className="w-full rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none"
        />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-orange-200/80 bg-orange-50/60 p-3.5 space-y-2.5">
      <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
        <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
        <span>{config.label}</span>
      </div>

      {config.options.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {config.options.map((opt) => {
            const active = value === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChange(active ? '' : opt)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'bg-white text-stone-700 border border-stone-200 hover:border-orange-400'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {config.allowCustom && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={config.placeholder}
          maxLength={80}
          className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:border-orange-500 focus:outline-none"
        />
      )}
    </div>
  );
};
