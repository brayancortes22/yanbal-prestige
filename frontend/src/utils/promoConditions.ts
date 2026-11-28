import type { Product, PromoAcknowledgment } from '../types';

export interface CartPromoWarning {
  productId: string;
  productCode: string;
  productName: string;
  warningType: 'condicion_especial' | 'combo_sugerido';
  message: string;
  missingSku?: string;
  missingProduct?: Product;
}

export interface OrderLikeLine {
  productId: string;
  code: string;
  name: string;
  quantity: number;
}

/** Calcula costo unitario oficial ($ / ml o $ / g) exigido en pág. 148 de la cartilla. */
export const formatUnitPrice = (
  price: number,
  netValue?: number | null,
  netUnit?: string | null
): string | null => {
  if (!netValue || netValue <= 0 || !netUnit) return null;
  const perUnit = price / netValue;
  const formatted =
    perUnit >= 100
      ? Math.round(perUnit).toLocaleString('es-CO')
      : perUnit.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${netUnit} a $${formatted}`;
};

/**
 * Evalúa compras especiales condicionadas y combos incompletos dentro de un carrito.
 * No bloquea el pedido: devuelve los avisos exactos para informar y dejar constancia.
 */
export const evaluatePromoConditions = (
  lines: OrderLikeLine[],
  allProducts: Product[]
): CartPromoWarning[] => {
  if (lines.length === 0) return [];
  const skusInCart = new Set(lines.map((l) => l.code.toUpperCase()));
  const bySku = new Map(allProducts.map((p) => [p.code.toUpperCase(), p]));
  const warnings: CartPromoWarning[] = [];

  for (const line of lines) {
    const prod = allProducts.find((p) => p.id === line.productId) || bySku.get(line.code.toUpperCase());
    if (!prod) continue;

    const cond = prod.purchaseCondition;
    if (cond?.requiresSku) {
      const reqSku = cond.requiresSku.trim().toUpperCase();
      if (!skusInCart.has(reqSku)) {
        const reqProd = bySku.get(reqSku);
        warnings.push({
          productId: prod.id,
          productCode: prod.code,
          productName: prod.name,
          warningType: 'condicion_especial',
          message:
            cond.conditionText ||
            `Este artículo de cartilla aplica junto a la referencia ${reqSku}${reqProd ? ` (${reqProd.name})` : ''}.`,
          missingSku: reqSku,
          missingProduct: reqProd,
        });
        continue;
      }
    }

    if (cond?.requiresCategory && cond.requiresMinQty && cond.requiresMinQty > 0) {
      const matchingQty = lines
        .filter((l) => l.productId !== prod.id)
        .reduce((sum, l) => {
          const itemProd = allProducts.find((p) => p.id === l.productId);
          return itemProd?.category === cond.requiresCategory ? sum + l.quantity : sum;
        }, 0);
      if (matchingQty < cond.requiresMinQty) {
        warnings.push({
          productId: prod.id,
          productCode: prod.code,
          productName: prod.name,
          warningType: 'condicion_especial',
          message:
            cond.conditionText ||
            `Condición especial de cartilla: requiere llevar al menos ${cond.requiresMinQty} unidad(es) de la línea asociada.`,
        });
        continue;
      }
    }

    const firstRelated = prod.relatedProducts?.[0];
    if (firstRelated && !skusInCart.has(firstRelated.code.toUpperCase()) && prod.promoType === 'combo') {
      const targetProd = bySku.get(firstRelated.code.toUpperCase());
      warnings.push({
        productId: prod.id,
        productCode: prod.code,
        productName: prod.name,
        warningType: 'combo_sugerido',
        message: `Forma parte de combo/rutina con [${firstRelated.code}] ${firstRelated.name} (${firstRelated.reason || 'mejor efectividad'}).`,
        missingSku: firstRelated.code,
        missingProduct: targetProd,
      });
    }
  }

  return warnings;
};

/** Genera el registro auditable que prueba que el comprador/vendedor fue informado antes de cerrar. */
export const buildPromoAcknowledgmentRecords = (
  warnings: CartPromoWarning[],
  actor: 'cliente' | 'vendedora'
): PromoAcknowledgment[] => {
  const now = new Date().toISOString();
  return warnings.map((w) => ({
    productCode: w.productCode,
    productName: w.productName,
    conditionSummary: w.message,
    choice: 'compra_individual_informada',
    actor,
    acknowledgedAt: now,
  }));
};

export const formatConstanciaNote = (records: PromoAcknowledgment[]): string => {
  if (records.length === 0) return '';
  const summary = records
    .map((r) => `${r.productCode}: informado "${r.conditionSummary}" -> optó por compra individual`)
    .join(' | ');
  return `[CONSTANCIA PROMO INFORMADA · ${new Date().toLocaleString('es-CO')}]: ${summary}`;
};
