import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { ProductPurchaseCondition } from '../../../types';

interface Props {
  condition: ProductPurchaseCondition;
  onChange: (next: ProductPurchaseCondition) => void;
}

const inputCls =
  'w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none';

/**
 * Configura reglas reales de compra especial condicionada (ej. "solo comprando
 * Di que Sí 2223" o "llevando 3+ unidades") y alertas de edad/seguridad clínica.
 * La tienda avisará al comprador y al vendedor dejando constancia si optan por llevarlo suelto.
 */
export const ProductPurchaseConditionFields: React.FC<Props> = ({ condition, onChange }) => {
  const update = <K extends keyof ProductPurchaseCondition>(
    key: K,
    val: ProductPurchaseCondition[K]
  ) => {
    onChange({ ...condition, [key]: val });
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-950">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
          <span>Condición de Compra / Combo & Alertas Clínicas / Edad</span>
        </span>
        <span className="text-[10px] text-amber-800">
          Si no se completa, avisa y guarda constancia
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <label className="text-[10px] font-semibold text-stone-700">
          SKU requisito para oferta/combo
          <input
            type="text"
            placeholder="Ej: 2223 (opcional)"
            value={condition.requiresSku || ''}
            onChange={(e) => update('requiresSku', e.target.value.toUpperCase())}
            className={`mt-1 font-mono ${inputCls}`}
          />
        </label>

        <label className="text-[10px] font-semibold text-stone-700">
          Línea / Categoría requisito
          <select
            value={condition.requiresCategory || ''}
            onChange={(e) => update('requiresCategory', e.target.value)}
            className={`mt-1 ${inputCls}`}
          >
            <option value="">Ninguna</option>
            <option value="rostro">Tratamiento Facial</option>
            <option value="solar">Protección Solar</option>
            <option value="perfumes">Perfumería Fina</option>
            <option value="maquillaje">Maquillaje</option>
            <option value="joyeria">Joyería Fina</option>
            <option value="cuidado">Cuidado Personal</option>
            <option value="hombre">Mundo Hombre</option>
            <option value="ninos">Bebés & Niños</option>
          </select>
        </label>

        <label className="text-[10px] font-semibold text-stone-700">
          Cantidad mínima requisito
          <input
            type="number"
            min={0}
            placeholder="Ej: 3 (para 3+ jabones)"
            value={condition.requiresMinQty ?? ''}
            onChange={(e) =>
              update('requiresMinQty', e.target.value ? Number(e.target.value) : undefined)
            }
            className={`mt-1 ${inputCls}`}
          />
        </label>
      </div>

      <input
        type="text"
        placeholder="Texto del aviso de combo / condición (ej: Precio especial comprando Di que Sí Parfum Cód. 2223)"
        value={condition.conditionText || ''}
        onChange={(e) => update('conditionText', e.target.value)}
        className={inputCls}
      />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          type="text"
          placeholder="Restricción de edad (ej: Bebés >3 meses, Niños >=2 años)"
          value={condition.ageWarning || ''}
          onChange={(e) => update('ageWarning', e.target.value)}
          className={inputCls}
        />
        <input
          type="text"
          placeholder="Advertencia clínica (ej: No aplicar sobre piel irritada)"
          value={condition.safetyWarning || ''}
          onChange={(e) => update('safetyWarning', e.target.value)}
          className={inputCls}
        />
      </div>
    </div>
  );
};
