import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Plus, Minus, Tag } from 'lucide-react';
import type { Product } from '../../types';

interface CartItemRowProps {
  product: Product;
  quantity: number;
  variantNote?: string;
  onRemove: (id: string) => void;
  onUpdateQuantity: (id: string, qty: number) => void;
  onUpdateVariantNote: (id: string, note: string) => void;
  onNavigateProduct: () => void;
}

/**
 * Boutique line item card inside the slide-over cart drawer.
 */
export const CartItemRow: React.FC<CartItemRowProps> = ({
  product,
  quantity,
  variantNote,
  onRemove,
  onUpdateQuantity,
  onUpdateVariantNote,
  onNavigateProduct,
}) => {
  return (
    <div className="group flex gap-3.5 rounded-2xl border border-[#E6DACD]/90 bg-white p-3.5 shadow-xs transition-all duration-300 hover:border-brand-terracotta/45 dark:border-brand-gold/20 dark:bg-[#231417]/95 dark:hover:border-brand-gold/45">
      <Link
        to={`/producto/${product.id}`}
        onClick={onNavigateProduct}
        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E6DACD]/70 bg-[#FAF8F5] p-1 shadow-xs dark:border-white/15 dark:bg-white"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="h-full w-full rounded-lg object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="mb-0.5 flex items-center gap-1.5">
                {product.code && (
                  <span className="inline-flex items-center rounded-md border border-[#E6DACD] bg-brand-cream px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-brand-umber dark:border-brand-gold/25 dark:bg-white/5 dark:text-brand-gold-soft">
                    #{product.code}
                  </span>
                )}
                {product.category && (
                  <span className="truncate text-[10px] font-medium uppercase tracking-[0.12em] text-stone-400 dark:text-stone-400">
                    {product.category}
                  </span>
                )}
              </div>
              <Link
                to={`/producto/${product.id}`}
                onClick={onNavigateProduct}
                className="line-clamp-2 text-xs font-bold leading-snug text-stone-900 transition-colors hover:text-brand-terracotta dark:text-[#FAF8F5] dark:hover:text-brand-gold-soft"
              >
                {product.name}
              </Link>
            </div>

            <button
              type="button"
              onClick={() => onRemove(product.id)}
              aria-label={`Eliminar ${product.name}`}
              title="Eliminar producto"
              className="shrink-0 cursor-pointer rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative mt-2">
            <Tag className="pointer-events-none absolute top-1/2 left-2.5 h-3 w-3 -translate-y-1/2 text-stone-400 dark:text-stone-500" />
            <input
              type="text"
              value={variantNote || ''}
              onChange={(e) => onUpdateVariantNote(product.id, e.target.value)}
              placeholder="Tono, talla o nota (opcional)"
              aria-label={`Nota o variante para ${product.name}`}
              maxLength={80}
              className="w-full rounded-xl border border-[#E6DACD] bg-brand-cream/55 py-1.5 pr-2.5 pl-7 text-[11px] text-stone-700 placeholder:text-stone-400 focus:border-brand-terracotta focus:outline-none dark:border-white/12 dark:bg-[#170C0E] dark:text-[#FAF8F5] dark:placeholder:text-stone-500 dark:focus:border-brand-gold"
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-[#E6DACD] bg-brand-cream/70 p-0.5 dark:border-brand-gold/25 dark:bg-[#170C0E]">
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, quantity - 1)}
              aria-label={`Disminuir cantidad de ${product.name}`}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-white hover:text-brand-terracotta dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-brand-gold-soft"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-5 text-center text-xs font-bold tabular-nums text-stone-800 dark:text-[#FAF8F5]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(product.id, quantity + 1)}
              aria-label={`Aumentar cantidad de ${product.name}`}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-white hover:text-brand-terracotta dark:text-stone-300 dark:hover:bg-white/10 dark:hover:text-brand-gold-soft"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <div className="text-right">
            <span className="block text-[10px] tabular-nums text-stone-400 dark:text-stone-400">
              ${product.price.toLocaleString('es-CO')} c/u
            </span>
            <span className="text-xs font-bold tabular-nums text-brand-terracotta dark:text-brand-gold-soft">
              ${(product.price * quantity).toLocaleString('es-CO')} COP
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
