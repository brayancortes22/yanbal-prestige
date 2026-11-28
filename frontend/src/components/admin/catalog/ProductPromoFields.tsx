import React from 'react';
import { Calendar, Gift, HelpCircle, PackageCheck } from 'lucide-react';
import type {
  CampaignItem,
  Product,
  ProductPurchaseCondition,
  ProductRelationItem,
  ProductVariantOption,
  PromoType,
} from '../../../types';
import { ProductVariantMatrix } from './ProductVariantMatrix';
import { ProductPurchaseConditionFields } from './ProductPurchaseConditionFields';
import { RelatedProductsPicker } from './RelatedProductsPicker';

interface Props {
  campaigns: CampaignItem[];
  allProducts: Product[];
  currentProductId?: string;
  currentCategory?: Product['category'];
  currentBrandLine?: string;
  isPermanent: boolean;
  setIsPermanent: (v: boolean) => void;
  campaignId: string;
  setCampaignId: (v: string) => void;
  stockValue: string;
  setStockValue: (v: string) => void;
  minStockAlert: number;
  setMinStockAlert: (v: number) => void;
  promoType: PromoType;
  setPromoType: (v: PromoType) => void;
  giftName: string;
  setGiftName: (v: string) => void;
  giftSku: string;
  setGiftSku: (v: string) => void;
  variantsText: string;
  setVariantsText: (v: string) => void;
  variantSkus: ProductVariantOption[];
  setVariantSkus: (v: ProductVariantOption[]) => void;
  purchaseCondition: ProductPurchaseCondition;
  setPurchaseCondition: (v: ProductPurchaseCondition) => void;
  questionsText: string;
  setQuestionsText: (v: string) => void;
  relatedProducts: ProductRelationItem[];
  setRelatedProducts: (items: ProductRelationItem[]) => void;
}

const inputCls = 'w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none';

export const ProductPromoFields: React.FC<Props> = ({
  campaigns, allProducts, currentProductId, currentCategory, currentBrandLine,
  isPermanent, setIsPermanent, campaignId, setCampaignId,
  stockValue, setStockValue, minStockAlert, setMinStockAlert,
  promoType, setPromoType, giftName, setGiftName, giftSku, setGiftSku,
  variantsText, setVariantsText, variantSkus, setVariantSkus,
  purchaseCondition, setPurchaseCondition, questionsText, setQuestionsText,
  relatedProducts, setRelatedProducts,
}) => {
  return (
    <section className="space-y-4 rounded-2xl border border-orange-200/80 bg-orange-50/35 p-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-3">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-stone-800">
            <Calendar className="h-3.5 w-3.5 text-orange-600" />
            <span>Disponibilidad y Temporada (Campaña)</span>
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsPermanent(true)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                isPermanent ? 'bg-stone-900 text-white border-stone-900' : 'bg-stone-50 text-stone-600 border-stone-200'
              }`}
            >
              Todo el año
            </button>
            <button
              type="button"
              onClick={() => setIsPermanent(false)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                !isPermanent ? 'bg-orange-600 text-white border-orange-600' : 'bg-stone-50 text-stone-600 border-stone-200'
              }`}
            >
              Solo Temporada
            </button>
          </div>
          <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className={inputCls}>
            <option value="">Sin campaña específica (línea regular)</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name} ({c.isActive ? 'Vigente' : 'Cerrada'})
              </option>
            ))}
          </select>
          <p className="text-[10px] text-stone-400">
            Si eliges "Solo Temporada", el producto se ocultará automáticamente al vencer la fecha fin de campaña.
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-stone-200 bg-white p-3">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-stone-800">
            <PackageCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>Control de Inventario y Agotados</span>
          </span>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] font-semibold text-stone-600">
              Unidades en Stock (vacío = bajo pedido)
              <input
                type="number"
                min={0}
                placeholder="Ej: 15 (o vacío)"
                value={stockValue}
                onChange={(e) => setStockValue(e.target.value)}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="text-[10px] font-semibold text-stone-600">
              Alerta mínimo stock
              <input
                type="number"
                min={0}
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(Math.max(0, Number(e.target.value) || 0))}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-2.5">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-stone-800">
          <Gift className="h-3.5 w-3.5 text-orange-600" />
          <span>Promoción oficial de cartilla & Variantes</span>
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select value={promoType} onChange={(e) => setPromoType(e.target.value as PromoType)} className={inputCls}>
            <option value="ninguna">Precio normal</option>
            <option value="descuento">Descuento directo</option>
            <option value="combo">Combo / Set especial</option>
            <option value="dos_por_uno">Promoción 2x1 combinable</option>
            <option value="con_obsequio">Incluye Obsequio GRATIS</option>
            <option value="compra_especial">Compra Especial Condicionada</option>
          </select>
          <input
            type="text"
            placeholder="Obsequio / Regalo incluido (si aplica)"
            value={giftName}
            onChange={(e) => setGiftName(e.target.value)}
            className={inputCls}
          />
          <input
            type="text"
            placeholder="SKU del obsequio (opcional)"
            value={giftSku}
            onChange={(e) => setGiftSku(e.target.value)}
            className={inputCls}
          />
        </div>

        <ProductVariantMatrix
          variantSkus={variantSkus}
          setVariantSkus={setVariantSkus}
          variantsText={variantsText}
          setVariantsText={setVariantsText}
        />

        <ProductPurchaseConditionFields
          condition={purchaseCondition}
          onChange={setPurchaseCondition}
        />

        <label className="text-[10px] font-semibold text-stone-600 flex flex-col">
          <span className="inline-flex items-center gap-1">
            <HelpCircle className="h-3 w-3 text-amber-600" />
            Preguntas clave para el vendedor (separar con |)
          </span>
          <input
            type="text"
            placeholder="Ej: ¿Piel sensible o alergias? | Confirmar tono"
            value={questionsText}
            onChange={(e) => setQuestionsText(e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>
      </div>

      <RelatedProductsPicker
        allProducts={allProducts}
        currentProductId={currentProductId}
        currentCategory={currentCategory}
        currentBrandLine={currentBrandLine}
        relatedProducts={relatedProducts}
        setRelatedProducts={setRelatedProducts}
      />
    </section>
  );
};
