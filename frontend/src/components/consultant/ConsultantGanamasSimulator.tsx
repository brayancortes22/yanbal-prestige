import React, { useMemo, useState } from 'react';
import { Award, Calculator, Gift, Sparkles } from 'lucide-react';
import {
  C12_CONSULTANT_TOOLS,
  C12_DEMO_PACKS,
  C12_DISCOUNT_SCALES,
  C12_GANAMAS_TIERS,
  C12_VENDE_Y_GANA,
} from '../../data/c12CommercialRules';
import { formatCop } from '../../utils/payments';

interface Props {
  periodSalesTotal: number;
}

/**
 * Panel privado para consultoras y líderes (ENTRENOS_C12): progreso hacia
 * Escala 25%/30%/35%, Niveles Ganamás NE..N4, Vende y Gana y calculadora de
 * paquetes combinables de demostradores y complementos de asesoría.
 */
export const ConsultantGanamasSimulator: React.FC<Props> = ({ periodSalesTotal }) => {
  const [packId, setPackId] = useState<'perfumes' | 'facial_cuidado' | 'solar'>('perfumes');
  const [demoQty, setDemoQty] = useState(5);

  const activeScale = useMemo(() => {
    const reached = [...C12_DISCOUNT_SCALES]
      .reverse()
      .find((s) => periodSalesTotal >= s.minAmount);
    return reached ?? null;
  }, [periodSalesTotal]);

  const nextGanamas = useMemo(
    () => C12_GANAMAS_TIERS.find((t) => periodSalesTotal < t.minAmount) || null,
    [periodSalesTotal]
  );

  const reachedGanamas = useMemo(
    () => [...C12_GANAMAS_TIERS].reverse().find((t) => periodSalesTotal >= t.minAmount) || null,
    [periodSalesTotal]
  );

  const selectedPack = C12_DEMO_PACKS.find((p) => p.id === packId) || C12_DEMO_PACKS[0];
  const isBulk = demoQty >= selectedPack.bulkMinUnits;
  const demoUnitCost = isBulk ? selectedPack.bulkUnitPrice : selectedPack.unitPrice;
  const demoTotalCost = demoQty * demoUnitCost;

  return (
    <section className="space-y-4 rounded-3xl border border-amber-200/80 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-600" />
          <div>
            <h3 className="font-editorial text-lg font-bold text-stone-900">
              Mi Entrenos C12 · Escalas, Ganamás y Demostradores
            </h3>
            <p className="text-[11px] text-stone-500">
              Información comercial exclusiva para trabajadoras. Calcula ganancias, metas y sachets combinables.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
          {activeScale ? activeScale.label : 'Acumulado hacia Escala 25% ($230.000)'}
        </span>
      </div>

      {/* Niveles Ganamás NE..N4 */}
      <div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-stone-800">
            Acumulado personal: <span className="text-orange-600">{formatCop(periodSalesTotal)}</span>
            {reachedGanamas && ` · Nivel alcanzado: ${reachedGanamas.level} (${reachedGanamas.label})`}
          </span>
          {nextGanamas && (
            <span className="text-[11px] font-semibold text-amber-800">
              Faltan {formatCop(nextGanamas.minAmount - periodSalesTotal)} para {nextGanamas.level}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {C12_GANAMAS_TIERS.map((tier) => {
            const achieved = periodSalesTotal >= tier.minAmount;
            return (
              <div
                key={tier.level}
                className={`rounded-xl border p-2.5 text-[11px] ${
                  achieved
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-stone-200 bg-white text-stone-700'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>{tier.level} · {tier.label}</span>
                  <span>{formatCop(tier.minAmount)}</span>
                </div>
                <p className="mt-1 text-[10px] opacity-90">{tier.rewardSummary}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vende y Gana + Calculadora de Demostradores */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2.5 rounded-2xl border border-orange-200/70 bg-orange-50/35 p-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-900">
            <Gift className="h-4 w-4 text-orange-600" />
            <span>Ofertas Vende y Gana C12 (Pedido personal 3+ unid.)</span>
          </span>
          {C12_VENDE_Y_GANA.map((offer) => (
            <div key={offer.id} className="rounded-xl border border-orange-200/70 bg-white p-3 text-xs space-y-1">
              <strong className="block text-stone-900">{offer.title}</strong>
              <p className="text-[11px] text-emerald-700 font-semibold">{offer.rewardName}</p>
              <p className="text-[10px] text-stone-500">
                Pedido mínimo {formatCop(offer.minOrderAmount)} incluyendo {offer.minUnits}+ unidades combinables:
                {' '}<span className="font-mono font-bold text-stone-700">{offer.skus.join(', ')}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/50 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-stone-900">
              <Calculator className="h-4 w-4 text-amber-700" />
              <span>Calculadora Demostradores & Sachets</span>
            </span>
            <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 text-[10px] font-bold text-stone-700">
              {isBulk ? 'Tarifa 5+ unid. aplicada' : 'Tarifa unitaria (< 5)'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              value={packId}
              onChange={(e) => setPackId(e.target.value as Props['periodSalesTotal'] extends number ? typeof packId : never)}
              className="sm:col-span-2 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs"
            >
              {C12_DEMO_PACKS.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={100}
              value={demoQty}
              onChange={(e) => setDemoQty(Math.max(1, Number(e.target.value) || 1))}
              className="rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs font-bold text-center"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2 text-[11px]">
            <span>
              {demoQty} × {formatCop(demoUnitCost)} ({isBulk ? 'ahorro 5+' : `pide ${selectedPack.bulkMinUnits}+ a ${formatCop(selectedPack.bulkUnitPrice)}`})
            </span>
            <strong className="text-sm text-amber-900">Total: {formatCop(demoTotalCost)}</strong>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {selectedPack.samples.map((s) => (
              <span key={s.code} className="rounded-lg bg-white border border-stone-200 px-2 py-1 text-[10px] text-stone-700">
                <strong className="font-mono text-amber-800">{s.code}</strong> {s.name}
              </span>
            ))}
          </div>

          <div className="pt-1 border-t border-stone-200/70 flex flex-wrap gap-2 text-[10px] text-stone-600">
            <span className="inline-flex items-center gap-1 font-bold text-stone-700">
              <Sparkles className="h-3 w-3 text-orange-600" /> Complementos:
            </span>
            {C12_CONSULTANT_TOOLS.map((tool) => (
              <span key={tool.code} className="font-mono">
                [{tool.code}] {tool.name} ({formatCop(tool.price)})
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
