import React, { useMemo } from 'react';
import { AlertTriangle, Sparkles, Plus, HelpCircle, ShieldAlert } from 'lucide-react';
import type { ConsultantClient, OrderItem, Product } from '../../types';
import { formatCop } from '../../utils/payments';

interface SaleAdvisorPanelProps {
  selectedClient?: ConsultantClient;
  cartItems: OrderItem[];
  products: Product[];
  onQuickAdd: (product: Product) => void;
}

export const SaleAdvisorPanel: React.FC<SaleAdvisorPanelProps> = ({
  selectedClient,
  cartItems,
  products,
  onQuickAdd,
}) => {
  const cartIds = useMemo(() => new Set(cartItems.map((i) => i.productId)), [cartItems]);
  const cartProducts = useMemo(
    () => products.filter((p) => cartIds.has(p.id)),
    [products, cartIds]
  );

  const questions = useMemo(() => {
    const out: Array<{ sku: string; question: string }> = [];
    cartProducts.forEach((p) => {
      (p.consultationQuestions || []).forEach((q) => {
        if (q.trim()) out.push({ sku: p.code, question: q.trim() });
      });
    });
    return out;
  }, [cartProducts]);

  const recommendations = useMemo(() => {
    const recs = new Map<string, { product: Product; reason: string }>();
    const activeById = new Map(
      products
        .filter((p) => p.active && (typeof p.stock !== 'number' || p.stock > 0))
        .map((p) => [p.id, p])
    );

    cartProducts.forEach((p) => {
      (p.relatedProducts || []).forEach((rel) => {
        const candidate = activeById.get(rel.relatedId);
        if (candidate && !cartIds.has(candidate.id) && !recs.has(candidate.id)) {
          recs.set(candidate.id, {
            product: candidate,
            reason: rel.reason || `Potencia los resultados junto a ${p.name}`,
          });
        }
      });
    });

    if (recs.size === 0 && cartProducts.length > 0) {
      const cat = cartProducts[0].category;
      const fallbackCat = cat === 'rostro' ? 'solar' : cat;
      products
        .filter(
          (p) =>
            p.active &&
            (typeof p.stock !== 'number' || p.stock > 0) &&
            !cartIds.has(p.id) &&
            p.category === fallbackCat
        )
        .slice(0, 3)
        .forEach((candidate) => {
          recs.set(candidate.id, {
            product: candidate,
            reason:
              cat === 'rostro'
                ? 'Protege y sella tu rutina facial para mejores resultados'
                : `Complemento ideal de la línea ${candidate.categoryLabel}`,
          });
        });
    }

    return Array.from(recs.values()).slice(0, 4);
  }, [cartProducts, products, cartIds]);

  const clinicalAlerts = useMemo(() => {
    const out: Array<{ sku: string; alert: string }> = [];
    cartProducts.forEach((p) => {
      const age = p.purchaseCondition?.ageWarning?.trim();
      const safety = p.purchaseCondition?.safetyWarning?.trim();
      if (age) out.push({ sku: p.code, alert: `Edad / Apto: ${age}` });
      if (safety) out.push({ sku: p.code, alert: safety });
    });
    return out;
  }, [cartProducts]);

  const hasSafetyNotes =
    Boolean(selectedClient?.allergies?.trim()) ||
    Boolean(selectedClient?.skinSubtone) ||
    Boolean(selectedClient?.hairType?.trim()) ||
    Boolean(selectedClient?.ringSize?.trim()) ||
    Boolean(selectedClient?.makeupPreference?.trim()) ||
    Boolean(selectedClient?.fragrancePreference?.trim()) ||
    Boolean(selectedClient?.jewelryPreference?.trim());

  if (!selectedClient && cartItems.length === 0) return null;

  return (
    <section className="space-y-3 rounded-3xl border border-amber-200/80 bg-amber-50/40 p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-orange-600" />
        <h3 className="font-editorial text-base font-bold text-stone-900">
          Asistente Inteligente de Asesoría en Campo
        </h3>
      </div>

      {selectedClient && (
        <div
          className={`rounded-2xl border p-3 text-xs ${
            selectedClient.allergies?.trim()
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : 'border-stone-200 bg-white text-stone-700'
          }`}
        >
          <div className="flex items-start gap-2">
            {selectedClient.allergies?.trim() ? (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <div className="space-y-1">
              <p className="font-bold">
                Perfil de {selectedClient.name} · Piel {selectedClient.skinType}
                {selectedClient.skinSubtone ? ` (${selectedClient.skinSubtone})` : ''}
              </p>
              {selectedClient.allergies?.trim() && (
                <p className="font-semibold text-rose-700">
                  ¡Precaución / Alergias registradas!: {selectedClient.allergies}
                </p>
              )}
              {hasSafetyNotes && (
                <p className="text-[11px] text-stone-600">
                  {[
                    selectedClient.hairType && `Cabello: ${selectedClient.hairType}`,
                    selectedClient.ringSize && `Anillo: ${selectedClient.ringSize}`,
                    selectedClient.makeupPreference && `Maquillaje: ${selectedClient.makeupPreference}`,
                    selectedClient.fragrancePreference && `Aroma: ${selectedClient.fragrancePreference}`,
                    selectedClient.jewelryPreference && `Joyería: ${selectedClient.jewelryPreference}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {clinicalAlerts.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 space-y-1">
          <p className="font-bold flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
            <span>Advertencias de edad y seguridad en el pedido</span>
          </p>
          {clinicalAlerts.map((item, idx) => (
            <p key={idx} className="text-[11px]">
              <strong className="font-mono">[{item.sku}]</strong> {item.alert}
            </p>
          ))}
        </div>
      )}

      {questions.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5 space-y-1.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-700">
            <HelpCircle className="h-3.5 w-3.5 text-orange-600" />
            <span>Preguntas clave antes de cerrar el pedido</span>
          </p>
          <ul className="space-y-1 text-xs text-stone-600">
            {questions.slice(0, 5).map((q, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="font-mono text-[10px] font-bold text-orange-700">[{q.sku}]</span>
                <span>{q.question}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-white p-3.5 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Productos recomendados para mejorar efectividad
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {recommendations.map(({ product, reason }) => (
              <div
                key={product.id}
                className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50/70 p-2.5 text-xs"
              >
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-11 w-11 rounded-lg border border-stone-200 object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-stone-900">{product.name}</p>
                  <p className="text-[10px] text-emerald-700 line-clamp-2">{reason}</p>
                  <span className="font-mono text-[10px] font-bold text-stone-600">
                    {formatCop(product.price)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickAdd(product)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-emerald-700 cursor-pointer shrink-0"
                >
                  <Plus className="h-3 w-3" /> Añadir
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
