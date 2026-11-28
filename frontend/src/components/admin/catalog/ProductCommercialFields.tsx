import React from 'react';
import { BookOpen, Calculator, Lock, Tag } from 'lucide-react';
import { C12_DISCOUNT_SCALES } from '../../../data/c12CommercialRules';
import { formatUnitPrice } from '../../../utils/promoConditions';
import { formatCop } from '../../../utils/payments';

interface Props {
  price: number;
  brandLine: string;
  setBrandLine: (v: string) => void;
  netContentValue: string;
  setNetContentValue: (v: string) => void;
  netContentUnit: string;
  setNetContentUnit: (v: string) => void;
  catalogPage: string;
  setCatalogPage: (v: string) => void;
  capitalizationPrice: string;
  setCapitalizationPrice: (v: string) => void;
}

const inputCls =
  'w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none';

/**
 * Datos comerciales oficiales extraídos de las cartillas COL C12 y Entrenos:
 * línea interna, contenido neto con costo por unidad (pág. 148), página de
 * referencia y precio de capitalización privado para cálculo de ganancia.
 */
export const ProductCommercialFields: React.FC<Props> = ({
  price,
  brandLine,
  setBrandLine,
  netContentValue,
  setNetContentValue,
  netContentUnit,
  setNetContentUnit,
  catalogPage,
  setCatalogPage,
  capitalizationPrice,
  setCapitalizationPrice,
}) => {
  const numContent = Number(netContentValue);
  const unitPricePreview = formatUnitPrice(
    price,
    Number.isFinite(numContent) && numContent > 0 ? numContent : null,
    netContentUnit || null
  );
  const capNum = Number(capitalizationPrice);
  const baseForMargin = Number.isFinite(capNum) && capNum > 0 ? capNum : price;

  return (
    <section className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70 pb-2">
        <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
          <BookOpen className="h-4 w-4 text-orange-600" />
          <span>Ficha Comercial de Cartilla & Unidad de Medida</span>
        </div>
        {unitPricePreview && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
            <Tag className="h-3 w-3" />
            Medida legal: {unitPricePreview}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-[10px] font-semibold text-stone-600 lg:col-span-2">
          Línea / Marca interna (opcional)
          <input
            type="text"
            placeholder="Ej: Extracto Divino, Total Block, Hydra-Lip, Verena"
            value={brandLine}
            onChange={(e) => setBrandLine(e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>

        <label className="text-[10px] font-semibold text-stone-600">
          Contenido neto
          <input
            type="number"
            min={0}
            step="0.01"
            placeholder="Ej: 50, 750, 3.6"
            value={netContentValue}
            onChange={(e) => setNetContentValue(e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>

        <label className="text-[10px] font-semibold text-stone-600">
          Unidad de medida
          <select
            value={netContentUnit}
            onChange={(e) => setNetContentUnit(e.target.value)}
            className={`mt-1 ${inputCls}`}
          >
            <option value="">Sin medida</option>
            <option value="ml">ml (mililitros)</option>
            <option value="g">g (gramos)</option>
            <option value="unid">unid (pieza)</option>
            <option value="cm">cm (joyería/bolsa)</option>
            <option value="kit">kit / set</option>
          </select>
        </label>

        <label className="text-[10px] font-semibold text-stone-600">
          Pág. cartilla
          <input
            type="number"
            min={1}
            max={500}
            placeholder="Ej: 83"
            value={catalogPage}
            onChange={(e) => setCatalogPage(e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
            <Lock className="h-3.5 w-3.5 text-emerald-700" />
            <span>Precio de Capitalización Entrenos (Privado — Nunca visible al público)</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700">
            <Calculator className="h-3 w-3" />
            Calcula ganancia por escala automáticamente
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-4 items-center">
          <label className="text-[10px] font-semibold text-emerald-900">
            P. Capitalización (COP)
            <input
              type="number"
              min={0}
              placeholder="Ej: 108500 (vacío = usar P. Venta)"
              value={capitalizationPrice}
              onChange={(e) => setCapitalizationPrice(e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>

          {C12_DISCOUNT_SCALES.map((scale) => {
            const buyCost = Math.round(baseForMargin * (1 - scale.rate));
            const profit = Math.max(0, price - buyCost);
            return (
              <div
                key={scale.rate}
                className="rounded-xl border border-emerald-200/80 bg-white px-3 py-2 text-[10px]"
              >
                <span className="block font-bold text-stone-700">Escala {Math.round(scale.rate * 100)}%</span>
                <span className="text-stone-500">Compra: {formatCop(buyCost)}</span>
                <strong className="block text-emerald-700">Gana: {formatCop(profit)}</strong>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
