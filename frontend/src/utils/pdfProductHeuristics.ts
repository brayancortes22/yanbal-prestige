import type { Product, PromoType } from '../types';
import type { NormalizedCropBox } from './canvasImageCrop';

export type PdfPageKind =
  | 'portada_editorial'
  | 'indice_legal'
  | 'promocion_combo'
  | 'producto_simple';

export interface ScannedPdfDraft {
  uid: string;
  selected: boolean;
  pageNumber: number;
  pageKind: PdfPageKind;
  calloutNumber?: number;
  pageProductCount?: number;
  suggestedCropBox?: NormalizedCropBox;
  code: string;
  name: string;
  category: Product['category'];
  brandLine: string;
  price: number;
  originalPrice?: number | null;
  capitalizationPrice?: number | null;
  netContentValue?: number | null;
  netContentUnit?: string | null;
  promoType: PromoType;
  badge: string;
  giftName?: string;
  description: string;
  stock?: number | null;
  imageDataUrl: string;
  pagePreviewDataUrl?: string;
  customImageUrl?: string;
  imageMode?: 'full_page' | 'manual_crop' | 'custom_upload';
  aiExtracted?: boolean;
  aiVerifiedInText?: boolean;
  confidence: 'high' | 'review';
  reviewReason?: string;
}

export function resolveDraftImage(
  draft: ScannedPdfDraft,
  pagePreviews?: Record<number, string>
): string {
  return (
    draft.customImageUrl ||
    draft.imageDataUrl ||
    pagePreviews?.[draft.pageNumber] ||
    draft.pagePreviewDataUrl ||
    ''
  );
}

export function resolveDraftPageImage(
  draft: ScannedPdfDraft,
  pagePreviews?: Record<number, string>
): string {
  return (
    pagePreviews?.[draft.pageNumber] ||
    draft.pagePreviewDataUrl ||
    draft.imageDataUrl ||
    ''
  );
}

const KNOWN_LINES = [
  'Genactive', 'Extracto Divino', 'Elixir de Vida', 'Pigment Control', 'Sentiva',
  'Total Block', 'Cielo', 'Liberatta', 'Ccori', 'Gaïa', 'Osadía', 'Temptation',
  'Xiss', 'Eau Vitale', 'Soy Sexy', 'Arom', 'Solo', 'Ohm', 'Dendur', '43°N',
  'Pasión', 'Brilia', 'Dorezzi', 'Hydra-Lip', 'Biomilk', 'Blum', 'Mix & Chic',
  'Body Spa', 'Yanbal Baby', 'Yanbal Kids', 'Di que Sí', 'Adrenaline', 'Iconic',
];

export function classifyPdfPage(
  pageNumber: number,
  fullText: string,
  skuCount: number,
  priceCount: number,
  totalPages: number
): PdfPageKind {
  const lower = fullText.toLowerCase();
  // Omitir portadas y páginas sumario/destacados iniciales que solo remiten a "Págs. 33, 35"
  const pageRefsCount = (lower.match(/\bp[áa]gs?\.?\s*\d+/gi) || []).length;
  if (
    pageNumber <= 6 &&
    (/(donde florecen|contenido\s*\d|ver p[áa]g|\bdestacados\b)/i.test(lower) || pageRefsCount >= 3)
  ) {
    return 'portada_editorial';
  }
  if (
    pageNumber >= totalPages - 1 &&
    /(ver pág\.|medida|precio por|\bml a \$|\bg a \$)/i.test(lower) &&
    skuCount >= 3
  ) {
    return 'indice_legal';
  }
  if (skuCount === 0 || (priceCount === 0 && skuCount === 0)) {
    return 'portada_editorial';
  }
  if (/(2\s*x\s*1|¡gratis!|\bgratis\b|obsequio|\bcombo\b|\bset\b|precio especial)/i.test(lower)) {
    return 'promocion_combo';
  }
  return 'producto_simple';
}

export function inferBrandLine(text: string): string {
  const cleaned = text.toLowerCase().replace(/\ba\s+tan\s+solo\b/gi, ' ');
  for (const line of KNOWN_LINES) {
    const escaped = line.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(`(?:^|[^a-záéíóúüñ0-9])${escaped}(?:$|[^a-záéíóúüñ0-9])`, 'i');
    if (rx.test(cleaned)) return line;
  }
  return '';
}

export function inferCategory(text: string): Product['category'] {
  // Elimina frases promocionales cruzadas antes de clasificar para evitar falsos positivos ("A TAN SOLO" -> hombre, "con una pulsera" -> joyeria).
  const t = text
    .toLowerCase()
    .replace(/\ba\s+tan\s+solo\b/gi, ' ')
    .replace(/\bcon\s+una\s+pulsera\b/gi, ' ');
  if (/(yanbal\s+baby|yanbal\s+kids|beb[ée]|kids|infantil|niñ|pañal|sin\s+l[áa]grimas|no\s+m[áa]s\s+l[áa]grimas|pedi[áa]tr)/.test(t)) return 'ninos';
  if (/(elixir\s+de\s+vida|genactive|extracto\s+divino|pigment\s+control|sentiva|antiedad|antiarrugas|hidratante\s+rejuvenecedor|bb\s+cream|bb\s+lips)/.test(t)) return 'rostro';
  if (/(total\s+block|protector\s+solar|bloqueador|pantalla\s+solar|broncead|spf\s*(?:50|100)\b)/.test(t)) return 'solar';
  if (/(aretes|collar|pulsera|sortija|anillo|tobillera|dije|baño\s+de\s+oro|cristal|joyer|con\s+pasador|con\s+poste|dorezzi|brilia|doretti)/.test(t)) return 'joyeria';
  if (/(labial|r[íi]mel|m[áa]scara\s+de\s+pesta|m[áa]scara\s+met[áa]lica|m[áa]scara\s+d[úu]o|rubor|polvo\s+compacto|corrector|delineador|esmalte|base\s+l[íi]quid|base\s+hidratante|base\s+matificante|base\s+antiedad|iluminador|brocha\s+para\s+base|hydra-lip)/.test(t)) return 'maquillaje';
  if (/(perfume\s+solo|solo\s+edl|solo\s+parfum|solo\s+hombre|solo\s+colonia|ohm\b|arom\b|dendur|43[°º]n|zentro\b|ind[óo]mito|xool\b|adrenaline|selecto\b|temptation\s+hombre|para\s+hombre|masculin|after\s+shave)/.test(t)) return 'hombre';
  if (/(desodorante|corporal|batido\s+hidratante|crema\s+(?:de\s+)?manos|crema\s+para\s+cuerpo|biomilk|body\s+spa|mix\s*&\s*chic|shampoo|acondicionador|cabello|desenredante|rizos|jab[óo]n\s+(?:en\s+barra|perfumado)|blum\b)/.test(t)) return 'cuidado';
  if (/(parfum|eau\s+de\s+parfum|eau\s+de\s+toilette|eau\s+de\s+cologne|colonia|aroma\s+(?:floral|frutal|ambarado|maderoso|dulce|c[íi]tric|oriental|gourmand)|olfat|fragancia|perfume|di\s+que\s+s[íi]|ccori|cielo|liberatta|ga[ïi]a|osad[íi]a|eau\s+vitale|soy\s+(?:sexy|[úu]nica|poderosa|glow))/.test(t)) return 'perfumes';
  if (/(limpiador|s[ée]rum|serum|antiedad|antiarrugas|contorno\s+de\s+ojos|suero|crema\s+facial|mascarilla\s+facial|exfoliante\s+facial|elixir\s+de\s+vida|genactive|extracto\s+divino|pigment\s+control|sentiva)/.test(t)) return 'rostro';
  return 'rostro';
}

export function extractNetContent(text: string): { value: number | null; unit: string | null } {
  const m = text.match(/(?:Cont\.?|Contenido)?\s*(\d+(?:[.,]\d+)?)\s*(ml|g|gr|oz|unid|cm)\b/i);
  if (!m) return { value: null, unit: null };
  const val = Number(m[1].replace(',', '.'));
  const rawUnit = m[2].toLowerCase();
  const unit = rawUnit === 'gr' ? 'g' : rawUnit === 'cm' ? 'unid' : rawUnit;
  return Number.isFinite(val) && val > 0 ? { value: val, unit } : { value: null, unit: null };
}

export function detectPromoInfo(text: string): {
  promoType: PromoType;
  badge: string;
  giftName?: string;
} {
  const dscto = text.match(/(\d{2}\s*%\s*(?:dscto\.?|de\s*descuento))/i);
  if (/2\s*x\s*1/i.test(text)) {
    return { promoType: 'dos_por_uno', badge: '2x1' };
  }
  if (/(¡gratis!|\bgratis\b|obsequio|incluye regalo)/i.test(text)) {
    const giftMatch = text.match(/(?:gratis|obsequio)[:\s+]*([A-Za-zÁÉÍÓÚÑáéíóúñ0-9\s-]{3,45})/i);
    return {
      promoType: 'con_obsequio',
      badge: 'Con Obsequio',
      giftName: giftMatch ? giftMatch[1].trim() : undefined,
    };
  }
  if (/(\bset\b|\bcombo\b|\bdúo\b|\btrío\b)/i.test(text)) {
    return { promoType: 'combo', badge: dscto ? dscto[1].replace(/\s+/g, ' ').toUpperCase() : 'Combo' };
  }
  if (/precio especial|por comprar/i.test(text)) {
    return { promoType: 'compra_especial', badge: 'Oferta Especial' };
  }
  if (dscto) {
    return { promoType: 'descuento', badge: dscto[1].replace(/\s+/g, ' ').toUpperCase() };
  }
  return { promoType: 'ninguna', badge: /nuevo/i.test(text) ? 'Nuevo' : '' };
}

export function parseEntrenosCapMap(pagesText: string[]): Record<string, number> {
  const capBySku: Record<string, number> = {};
  for (const text of pagesText) {
    const regex = /C[ÓO]D\.?\s*([A-Z0-9]{2,8})[\s\S]{0,180}?(?:P\.?\s*Capitalizaci[óo]n|Cap\.?)\s*:?\s*\$\s*([\d.]+)/gi;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const sku = match[1].toUpperCase();
      const val = Number(match[2].replace(/\./g, ''));
      if (Number.isFinite(val) && val > 500) capBySku[sku] = val;
    }
  }
  return capBySku;
}
