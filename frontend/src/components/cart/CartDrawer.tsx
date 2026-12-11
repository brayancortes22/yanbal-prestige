import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X, ShoppingBag, ArrowRight, ShieldCheck, Truck, Sparkles, Trash2,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useConfig } from '../../context/ConfigContext';
import { BRAND_CONFIG } from '../../data/brandConfig';
import { evaluatePromoConditions } from '../../utils/promoConditions';
import { PromoConditionBanner } from './PromoConditionBanner';
import { OrderCheckoutModal } from './OrderCheckoutModal';
import { CartItemRow } from './CartItemRow';

export const CartDrawer: React.FC = () => {
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const navigate = useNavigate();
  const { products } = useConfig();
  const {
    cart, isOpen, closeCart, addToCart, removeFromCart,
    updateQuantity, updateVariantNote, clearCart, totalPrice, totalItems,
  } = useCart();

  useEffect(() => {
    if (!isOpen || isCheckoutOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isCheckoutOpen, closeCart]);

  const promoWarnings = useMemo(
    () =>
      evaluatePromoConditions(
        cart.map((c) => ({
          productId: c.product.id,
          code: c.product.code,
          name: c.product.name,
          quantity: c.quantity,
        })),
        products
      ),
    [cart, products]
  );

  const freeShippingThreshold = BRAND_CONFIG.freeShippingThreshold;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - totalPrice);
  const shippingProgress = Math.min(100, Math.round((totalPrice / freeShippingThreshold) * 100));
  const qualifiesFreeShipping = totalPrice >= freeShippingThreshold && cart.length > 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] overflow-hidden" role="dialog" aria-modal="true" aria-label="Carrito de pedido">
      <div
        onClick={closeCart}
        className="absolute inset-0 bg-stone-950/65 backdrop-blur-sm transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-6 sm:pl-10">
        <div className="relative flex w-screen max-w-md flex-col border-l border-[#E6DACD] bg-brand-cream shadow-2xl dark:border-brand-gold/25 dark:bg-[#170C0E]">
          {/* Brillo atmosférico superior */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-brand-terracotta/10 via-brand-gold/5 to-transparent dark:from-brand-gold/10 dark:via-transparent" />

          {/* Header del Carrito */}
          <div className="relative border-b border-[#E6DACD] bg-white/90 px-5 py-4 backdrop-blur-md dark:border-brand-gold/20 dark:bg-[#221215]/95">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-brand-terracotta/25 bg-brand-terracotta/10 text-brand-terracotta dark:border-brand-gold/30 dark:bg-brand-gold/15 dark:text-brand-gold-soft">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-editorial text-lg font-bold text-stone-900 dark:text-[#FAF8F5]">
                      Tu Pedido
                    </h3>
                    <span className="inline-flex items-center rounded-full border border-[#E6DACD] bg-brand-cream px-2 py-0.5 text-[11px] font-bold tabular-nums text-brand-umber dark:border-brand-gold/30 dark:bg-white/10 dark:text-brand-gold-soft">
                      {totalItems} {totalItems === 1 ? 'ítem' : 'ítems'}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Selección oficial {BRAND_CONFIG.displayName}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCart}
                aria-label="Cerrar carrito"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E6DACD] bg-white text-stone-500 transition-colors hover:border-brand-terracotta/40 hover:text-stone-900 dark:border-white/15 dark:bg-white/5 dark:text-stone-300 dark:hover:border-brand-gold/40 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {cart.length > 0 && (
              <div className="mt-3.5 rounded-2xl border border-[#E6DACD]/80 bg-brand-cream/85 px-3.5 py-2.5 dark:border-brand-gold/20 dark:bg-[#190D10]">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-stone-700 dark:text-stone-200">
                    <Truck
                      className={`h-3.5 w-3.5 shrink-0 ${
                        qualifiesFreeShipping
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-brand-terracotta dark:text-brand-gold-soft'
                      }`}
                    />
                    {qualifiesFreeShipping ? (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        ¡Desbloqueaste envío gratis en Colombia!
                      </span>
                    ) : (
                      <span>
                        Te faltan{' '}
                        <strong className="font-bold tabular-nums text-brand-terracotta dark:text-brand-gold-soft">
                          ${remainingForFreeShipping.toLocaleString('es-CO')} COP
                        </strong>{' '}
                        para envío gratis
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-bold tabular-nums text-stone-500 dark:text-stone-400">
                    {shippingProgress}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-white/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      qualifiesFreeShipping
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : 'bg-gradient-to-r from-brand-terracotta via-brand-amber to-brand-gold'
                    }`}
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Lista de Productos */}
          <div className="relative flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border border-[#E6DACD] bg-white text-brand-terracotta shadow-sm dark:border-brand-gold/25 dark:bg-[#231417] dark:text-brand-gold-soft">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h4 className="font-editorial text-xl font-bold text-stone-900 dark:text-[#FAF8F5]">
                  Tu bolsa está vacía
                </h4>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-stone-500 dark:text-stone-300">
                  Agrega fragancias, tratamientos faciales o maquillaje del catálogo vigente para coordinar tu pedido.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closeCart();
                    navigate('/catalogo');
                  }}
                  className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-brand-terracotta px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-all hover:bg-brand-terracotta/90 dark:bg-brand-gold dark:text-[#160C0E] dark:hover:bg-brand-gold-soft"
                >
                  <span>Explorar Catálogo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                {cart.map(({ product, quantity, variantNote }) => (
                  <CartItemRow
                    key={product.id}
                    product={product}
                    quantity={quantity}
                    variantNote={variantNote}
                    onRemove={removeFromCart}
                    onUpdateQuantity={updateQuantity}
                    onUpdateVariantNote={updateVariantNote}
                    onNavigateProduct={closeCart}
                  />
                ))}

                <div className="rounded-2xl border border-dashed border-[#E6DACD] bg-white/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-stone-500 dark:border-white/12 dark:bg-white/[0.03] dark:text-stone-400">
                  Puedes especificar tono, aroma o talla en cada producto antes de enviar tu solicitud por WhatsApp.
                </div>
              </>
            )}
          </div>

          {/* Footer del Carrito & Checkout a WhatsApp */}
          {cart.length > 0 && (
            <div className="relative border-t border-[#E6DACD] bg-white/95 px-5 py-4 backdrop-blur-md space-y-3.5 dark:border-brand-gold/20 dark:bg-[#221215]/95">
              <PromoConditionBanner
                warnings={promoWarnings}
                actor="cliente"
                onAddMissingProduct={(prod) => addToCart(prod)}
              />

              <div className="space-y-1.5 rounded-2xl border border-[#E6DACD]/80 bg-brand-cream/70 p-3.5 dark:border-white/10 dark:bg-[#170C0E]/90">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span>Envío estimado</span>
                  <span className={qualifiesFreeShipping ? 'font-semibold text-emerald-600 dark:text-emerald-400' : ''}>
                    {qualifiesFreeShipping ? 'Gratis en cobertura' : 'Se coordina con tu consultora'}
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-1 border-t border-[#E6DACD]/60 dark:border-white/10">
                  <span className="text-sm font-medium text-stone-700 dark:text-stone-200">Subtotal</span>
                  <span className="font-editorial text-2xl font-bold tabular-nums text-stone-900 dark:text-[#FAF8F5]">
                    ${totalPrice.toLocaleString('es-CO')}{' '}
                    <span className="font-sans text-xs font-semibold text-stone-500 dark:text-brand-gold-soft">COP</span>
                  </span>
                </div>
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-brand-gold-soft" />
                <span>Pago contra entrega o transferencia directa con tu Consultora.</span>
              </p>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(true)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 py-3.5 text-xs font-bold tracking-wide text-white shadow-lg shadow-emerald-950/25 transition-all hover:from-emerald-500 hover:to-teal-500 active:scale-[0.99]"
                >
                  <span>Confirmar Pedido & WhatsApp</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={clearCart}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-transparent py-2 text-[11px] font-medium text-stone-500 transition-colors hover:border-red-500/20 hover:bg-red-500/5 hover:text-red-500 dark:text-stone-400 dark:hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Vaciar carrito</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <OrderCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => {
          setIsCheckoutOpen(false);
          if (cart.length === 0) closeCart();
        }}
        cart={cart}
        totalPrice={totalPrice}
        onOrderSuccess={() => {
          clearCart();
        }}
      />
    </div>
  );
};
