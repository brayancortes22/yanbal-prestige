import React from 'react';
import { AlertTriangle, CheckCircle2, PlusCircle } from 'lucide-react';
import type { Product } from '../../types';
import type { CartPromoWarning } from '../../utils/promoConditions';
import { formatCop } from '../../utils/payments';

interface Props {
  warnings: CartPromoWarning[];
  actor: 'cliente' | 'vendedora';
  acknowledged?: boolean;
  onAcknowledgeChange?: (checked: boolean) => void;
  onAddMissingProduct?: (product: Product) => void;
}

/**
 * Aviso transparente de combos / compras condicionadas: no bloquea la compra,
 * ofrece completar la promoción en un clic o dejar constancia verificable
 * cuando el comprador o vendedor decide llevar los productos por separado.
 */
export const PromoConditionBanner: React.FC<Props> = ({
  warnings,
  actor,
  acknowledged = false,
  onAcknowledgeChange,
  onAddMissingProduct,
}) => {
  if (warnings.length === 0) return null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 text-xs text-amber-950">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div className="space-y-1 flex-1 min-w-0">
          <p className="font-bold text-amber-950">
            Aviso de Combo / Promoción de Cartilla ({warnings.length})
          </p>
          <p className="text-[11px] text-amber-900">
            Puedes completar el combo para aprovechar la promoción, o decidir llevar el producto por separado.
          </p>
        </div>
      </div>

      <ul className="space-y-2">
        {warnings.map((w) => (
          <li
            key={w.productId}
            className="rounded-xl border border-amber-200/80 bg-white/90 p-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="font-semibold text-stone-900 text-[11px] truncate">
                [{w.productCode}] {w.productName}
              </p>
              <p className="text-[11px] text-amber-800 leading-snug">{w.message}</p>
            </div>
            {w.missingProduct && onAddMissingProduct && (
              <button
                type="button"
                onClick={() => onAddMissingProduct(w.missingProduct!)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer transition-colors"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Completar ({formatCop(w.missingProduct.price)})</span>
              </button>
            )}
          </li>
        ))}
      </ul>

      {onAcknowledgeChange && (
        <label className="flex items-start gap-2 rounded-xl border border-amber-300/80 bg-white p-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => onAcknowledgeChange(e.target.checked)}
            className="mt-0.5 rounded border-amber-400 text-amber-600 focus:ring-amber-500"
          />
          <span className="text-[11px] leading-snug text-stone-700">
            {actor === 'cliente'
              ? 'Confirmo que fui informado(a) de las condiciones de combo/promoción y decido llevar estos artículos por separado (quedará constancia en mi comprobante).'
              : 'Confirmo que informé a la clienta sobre el combo/promoción vigente y optó por compra individual (se guardará constancia en el pedido ante cualquier reclamo).'}
          </span>
          {acknowledged && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />}
        </label>
      )}
    </div>
  );
};
