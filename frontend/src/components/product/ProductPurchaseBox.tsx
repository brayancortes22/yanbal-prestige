import React, { useState } from 'react';
import { Tag, Plus, Minus, ShoppingBag, MessageCircle, Truck, ShieldCheck, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useConfig } from '../../context/ConfigContext';
import type { Product } from '../../types';
import { formatUnitPrice } from '../../utils/promoConditions';
import { ProductVariantSelector } from './ProductVariantSelector';
import { BRAND_CONFIG } from '../../data/brandConfig';

interface Props {
  product: Product;
}

export const ProductPurchaseBox: React.FC<Props> = ({ product }) => {
  const { addToCart } = useCart();
  const { footerConfig } = useConfig();
  const [quantity, setQuantity] = useState(1);
  const [variantNote, setVariantNote] = useState('');
  const [addedAnimation, setAddedAnimation] = useState(false);

  const isOutOfStock =
    product.active === false || (typeof product.stock === 'number' && product.stock <= 0);
  const maxQty =
    typeof product.stock === 'number' && product.stock > 0 ? product.stock : 99;
  const promoText =
    product.promoType === 'combo'
      ? 'Combo Especial'
      : product.promoType === 'dos_por_uno'
        ? 'Promoción 2x1 combinable'
        : product.promoType === 'con_obsequio'
          ? `Incluye Obsequio${product.giftName ? `: ${product.giftName}` : ''}`
          : product.promoType === 'compra_especial'
            ? product.purchaseCondition?.conditionText || 'Compra Especial Condicionada de Cartilla'
            : '';
  const unitMeasureLabel = formatUnitPrice(
    product.price,
    product.netContentValue,
    product.netContentUnit
  );

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    for (let i = 0; i < quantity; i++) {
      addToCart(product, variantNote);
    }
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 2000);
  };

  const wpMsg = encodeURIComponent(
    `Hola Asesora Zorvela! Me interesa comprar el producto: "${product.name}" (Código SKU: ${product.code})${variantNote ? ` [${variantNote}]` : ''} por un valor de $${product.price.toLocaleString('es-CO')} COP que vi en Zorvela.`
  );

  return (
    <div className="space-y-6">
      
      {/* Código SKU & Categoría */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-amber-800 bg-amber-50 dark:bg-white/10 dark:text-brand-gold-soft dark:border-brand-gold/30 px-2.5 py-1 rounded-lg border border-amber-200 inline-flex items-center gap-1">
            <Tag className="w-3 h-3 text-amber-600 dark:text-brand-gold-soft" />
            <span>SKU: {product.code}</span>
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-brand-gold-soft">
            {product.categoryLabel}
          </span>
        </div>

        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-stone-900 dark:text-[#FAF8F5] leading-tight">
          {product.name}
        </h1>

        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed pt-1">
          {product.description}
        </p>
      </div>

      {/* Precios */}
      <div className="p-5 rounded-2xl specular-glass-warm flex flex-wrap items-baseline gap-3">
        <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-[#FAF8F5]">
          ${product.price.toLocaleString('es-CO')} COP
        </span>
        {product.originalPrice && (
          <span className="text-sm text-stone-400 line-through">
            ${product.originalPrice.toLocaleString('es-CO')} COP
          </span>
        )}
        {unitMeasureLabel && (
          <span className="text-[11px] font-medium text-stone-500 dark:text-stone-300">
            ({unitMeasureLabel})
          </span>
        )}
        <span className="ml-auto text-xs font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/40 px-2 py-0.5 rounded-full border border-emerald-200">
          {isOutOfStock
            ? 'Agotado'
            : typeof product.stock === 'number' && product.stock <= (product.minStockAlert ?? 3)
              ? `¡Quedan ${product.stock}!`
              : 'Disponible'}
        </span>
      </div>

      {promoText && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
          {promoText}
          {product.campaignName ? ` · ${product.campaignName}` : ''}
        </div>
      )}

      {/* Selector de Cantidad & Botón Carrito */}
      {!isOutOfStock ? (
        <div className="space-y-3">
          <ProductVariantSelector
            code={product.code}
            variants={product.variants}
            variantSkus={product.variantSkus}
            value={variantNote}
            onChange={setVariantNote}
          />
          <div className="flex items-center gap-3">
            <div className="flex items-center border border-[#E6DACD] rounded-2xl bg-white/90 dark:border-white/15 dark:bg-[#231417] shadow-xs p-1">
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.max(prev - 1, 1))}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-stone-600 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/10 cursor-pointer transition-colors"
                title="Reducir cantidad"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-10 text-center font-bold text-sm text-stone-900 dark:text-[#FAF8F5]">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.min(prev + 1, maxQty))}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-stone-600 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/10 cursor-pointer transition-colors"
                title="Aumentar cantidad"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={handleAddToCart}
              className={`flex-1 py-3 px-6 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-[0_12px_28px_-12px_rgba(232,93,54,0.65)] transition-all cursor-pointer ${
                addedAnimation
                  ? 'bg-emerald-600 text-white'
                  : 'bg-brand-apricot hover:bg-brand-apricot-dark text-white hover:scale-[1.01]'
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>¡Añadido ({quantity})!</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Añadir al Carrito</span>
                </>
              )}
            </button>
          </div>

          {/* Botón WhatsApp Directo */}
          <a
            href={`${footerConfig.whatsappUrl}${footerConfig.whatsappUrl.includes('?') ? '&' : '?'}text=${wpMsg}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3 px-6 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/45 dark:hover:bg-emerald-900/60 dark:text-emerald-200 dark:border-emerald-700/45 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
            <span>Pedir Asesoría Directa por WhatsApp</span>
          </a>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-700/40 text-xs text-amber-800 dark:text-amber-200 text-center">
          Esta referencia se encuentra pausada o agotada temporalmente en campaña.
        </div>
      )}

      {/* Reaseguros de compra */}
      <div className="pt-2 border-t border-stone-100 dark:border-white/10 space-y-2 text-xs text-stone-500 dark:text-stone-300">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-stone-400" />
          <span>
            Envíos a toda Colombia • Gratis por compras desde $
            {BRAND_CONFIG.freeShippingThreshold.toLocaleString('es-CO')} COP
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-stone-400" />
          <span>Pago contra entrega o transferencia directa con tu consultora</span>
        </div>
      </div>

    </div>
  );
};
