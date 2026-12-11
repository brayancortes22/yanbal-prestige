import React from 'react';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import type { OrderItem } from '../../types';
import { formatCop } from '../../utils/payments';

interface SaleCartTableProps {
  items: OrderItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

/**
 * Carrito compacto adaptable al panel lateral de Nueva Venta.
 * Evita recortes horizontales de controles (+ / - / quitar) en columnas estrechas.
 */
export const SaleCartTable: React.FC<SaleCartTableProps> = ({
  items,
  onUpdateQuantity,
  onRemove,
}) => {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 bg-stone-50/60 px-4 py-8 text-center">
        <ShoppingCart className="h-7 w-7 text-stone-300" />
        <p className="text-[11px] font-medium text-stone-500">Aún no has agregado productos.</p>
        <p className="text-[10px] text-stone-400">Usa la tabla de productos para armar el pedido.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white">
      {items.map((item) => (
        <div key={item.productId} className="p-3 transition-colors hover:bg-stone-50/50">
          <div className="flex items-start gap-2.5">
            {item.productImage ? (
              <img
                src={item.productImage}
                alt={item.productName}
                className="h-10 w-10 shrink-0 rounded-xl border border-stone-200 object-cover"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100">
                <ShoppingCart className="h-4 w-4 text-stone-400" />
              </span>
            )}

            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-xs font-semibold leading-snug text-stone-900">
                {item.productName}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-stone-400">
                {item.productCode} · {formatCop(item.unitPrice)} c/u
              </p>
            </div>

            <button
              type="button"
              onClick={() => onRemove(item.productId)}
              className="shrink-0 cursor-pointer rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Quitar ${item.productName}`}
              title="Quitar producto del pedido"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 pl-[50px]">
            <div className="inline-flex items-center rounded-xl border border-stone-200 bg-stone-50">
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                className="cursor-pointer px-2 py-1 text-stone-500 transition-colors hover:text-brand-apricot"
                aria-label={
                  item.quantity <= 1
                    ? `Quitar ${item.productName}`
                    : `Restar una unidad de ${item.productName}`
                }
                title={item.quantity <= 1 ? 'Quitar producto' : 'Restar 1'}
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-7 text-center font-mono text-[11px] font-bold text-stone-800">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                className="cursor-pointer px-2 py-1 text-stone-500 transition-colors hover:text-brand-apricot"
                aria-label={`Agregar una unidad de ${item.productName}`}
                title="Agregar 1"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <span className="text-xs font-bold tabular-nums text-stone-900">
              {formatCop(item.subtotal)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
