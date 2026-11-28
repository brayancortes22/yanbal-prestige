import { validateProductFields } from './formValidators';
import type { ScannedPdfDraft } from './pdfProductHeuristics';

export interface PdfDraftValidationResult {
  valid: boolean;
  blockingErrors: string[];
  warnings: string[];
}

/**
 * Validación obligatoria determinística para cada fila extraída de una cartilla PDF
 * (tanto con motor local como con IA). Ninguna fila con errores bloqueantes puede publicarse.
 */
export function validatePdfDraftRow(
  draft: ScannedPdfDraft,
  campaignId: string,
  allSelectedSkus?: Map<string, number>
): PdfDraftValidationResult {
  const blockingErrors = validateProductFields({
    code: draft.code,
    name: draft.name,
    price: draft.price,
    originalPrice: draft.originalPrice,
    capitalizationPrice: draft.capitalizationPrice,
    stock: draft.stock,
    promoType: draft.promoType,
    giftName: draft.giftName,
    isPermanent: !campaignId,
    campaignId: campaignId || null,
    image: draft.customImageUrl || draft.imageDataUrl || '',
  });

  const cleanSku = draft.code.trim().toUpperCase();
  if (allSelectedSkus && cleanSku && (allSelectedSkus.get(cleanSku) ?? 0) > 1) {
    blockingErrors.push(`SKU ${cleanSku} duplicado en la selección.`);
  }

  const warnings: string[] = [];
  if (draft.originalPrice && draft.originalPrice > draft.price) {
    const pct = Math.round(((draft.originalPrice - draft.price) / draft.originalPrice) * 100);
    if (pct > 75) {
      warnings.push(`Descuento inusual (${pct}%): verifica precio normal vs oferta`);
    }
  }
  if (draft.pageKind === 'indice_legal') {
    warnings.push('Extraído de índice legal');
  }
  if (draft.aiExtracted && draft.aiVerifiedInText === false) {
    warnings.push('Dato IA sin coincidencia literal en texto del PDF');
  }

  return {
    valid: blockingErrors.length === 0,
    blockingErrors,
    warnings,
  };
}

export function buildSelectedSkuCounts(drafts: ScannedPdfDraft[]): Map<string, number> {
  const counts = new Map<string, number>();
  drafts.forEach((d) => {
    if (!d.selected) return;
    const sku = d.code.trim().toUpperCase();
    if (!sku) return;
    counts.set(sku, (counts.get(sku) || 0) + 1);
  });
  return counts;
}
