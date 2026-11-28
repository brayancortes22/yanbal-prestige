import {
  PRICE_REGEX,
  type BaselineLine,
  type ParsedPageLayout,
  type SkuAnchor,
} from './pdfPageLayoutParser';

export interface PriceResolution {
  price: number;
  originalPrice: number | null;
  inheritedShared: boolean;
}

interface SharedPricePool {
  price: number;
  originalPrice: number | null;
  calloutNumber?: number;
  explicitPerUnit: boolean;
  isIndividualOfferLine: boolean;
  isPerUnit: boolean;
  x: number;
  y: number;
  contextText: string;
  keywords: Set<string>;
}

const STOPWORDS = new Set([
  'para', 'con', 'sin', 'del', 'las', 'los', 'una', 'uno', 'por', 'oferta',
  'normal', 'dscto', 'solo', 'tan', 'cont', 'nuevo', 'nuevos', 'top', 'cada',
  'largo', 'aprox', 'tono', 'tonos', 'color', 'colores', 'cod', 'sku', 'set',
]);

function stemEs(word: string): string {
  if (word.length > 5 && word.endsWith('es') && !word.endsWith('tes')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('s')) return word.slice(0, -1);
  return word;
}

function extractKeywords(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
  const set = new Set<string>();
  for (const raw of normalized.split(/\s+/)) {
    if (raw.length >= 3 && !STOPWORDS.has(raw) && !/^\d+$/.test(raw)) {
      set.add(stemEs(raw));
    }
  }
  return set;
}

export function parsePricesFromLines(linesText: string[]): {
  price: number;
  originalPrice: number | null;
} {
  const normalMatch = linesText.join(' ').match(/P\.?\s*Normal\s*\$\s*([\d.]+)/i);
  const originalPrice = normalMatch ? Number(normalMatch[1].replace(/\./g, '')) : null;

  const allPrices: number[] = [];
  for (const line of linesText) {
    if (/P\.?\s*Normal/i.test(line)) continue;
    let m: RegExpExecArray | null;
    const rx = new RegExp(PRICE_REGEX.source, 'g');
    while ((m = rx.exec(line)) !== null) {
      const val = Number(m[1].replace(/\./g, ''));
      if (Number.isFinite(val) && val >= 1000) allPrices.push(val);
    }
  }
  const price = allPrices[0] || 0;
  return {
    price,
    originalPrice: originalPrice && originalPrice > price ? originalPrice : null,
  };
}

/** Construye los bloques de precio compartido ("$ 19.500 c/u", "Oferta a $ 55.000", etc.) de una página. */
export function buildSharedPricePools(layout: ParsedPageLayout): SharedPricePool[] {
  const pools: SharedPricePool[] = [];
  const priceLines = layout.lines.filter(
    (l) => !/P\.?\s*Normal/i.test(l.text) && /\$\s*[\d]{1,3}(?:\.[\d]{3})+/.test(l.text)
  );

  for (const pl of priceLines) {
    const isIndividualOfferLine = /\boferta\s+a\s+\$/i.test(pl.text);
    const localBlock = layout.lines.filter((l) => {
      if (isIndividualOfferLine) {
        return Math.abs(l.x - pl.x) <= 75 && l.y >= pl.y - 6 && l.y <= pl.y + 42;
      }
      return Math.abs(l.x - pl.x) <= 105 && l.y >= pl.y - 95 && l.y <= pl.y + 82;
    });

    const texts = isIndividualOfferLine ? [pl.text] : localBlock.map((l) => l.text);
    const { price, originalPrice } = parsePricesFromLines(texts);
    if (price < 1000) continue;

    const contextText = localBlock.map((l) => l.text).join(' ');
    const explicitPerUnit = /\bc\/u\b/i.test(pl.text) || /\bc\/u\b/i.test(contextText);
    const isPerUnit = explicitPerUnit || layout.anchors.length > priceLines.length;
    const sectionInBlock = layout.sections
      .filter((s) => Math.abs(s.x - pl.x) <= 95 && s.y >= pl.y - 40 && s.y <= pl.y + 75)
      .sort((a, b) => Math.abs(a.y - pl.y) - Math.abs(b.y - pl.y))[0];

    pools.push({
      price,
      originalPrice: isIndividualOfferLine ? null : originalPrice,
      calloutNumber: sectionInBlock?.num,
      explicitPerUnit,
      isIndividualOfferLine,
      isPerUnit,
      x: pl.x,
      y: pl.y,
      contextText,
      keywords: extractKeywords(contextText),
    });
  }
  return pools;
}

function weightedScore(localKw: Set<string>, pageKw: Set<string>, poolKw: Set<string>): number {
  let score = 0;
  for (const w of localKw) {
    if (poolKw.has(w)) score += 3;
  }
  for (const w of pageKw) {
    if (!localKw.has(w) && poolKw.has(w)) score += 1;
  }
  return score;
}

/**
 * Resuelve el precio de un SKU priorizando:
 * 1) Precio local del cluster del SKU.
 * 2) Bloque compartido de la misma sección numerada (#1, #2...) en la página.
 * 3) Bloque "c/u" más afín de la misma página (ej. 20 tonos de esmalte en p. 75).
 * 4) Bloque "c/u" u "Oferta a $" en la página enfrentada del pliego doble (p. 26↔27, 56↔57, 100↔101).
 */
export function resolveAnchorPrice(
  anchor: SkuAnchor,
  productName: string,
  pageLayout: ParsedPageLayout,
  pagePools: SharedPricePool[],
  facingPagePools: SharedPricePool[]
): PriceResolution {
  const local = parsePricesFromLines(anchor.cluster.map((c: BaselineLine) => c.text));
  if (local.price >= 1000) {
    return { price: local.price, originalPrice: local.originalPrice, inheritedShared: false };
  }

  const localKw = extractKeywords(`${productName} ${anchor.cluster.map((c) => c.text).join(' ')}`);
  const pageKw = extractKeywords(pageLayout.fullText);

  // 2) Misma sección numerada en la página (ej. p. 67: #1 Delineador en Gel vs #2 Líquido)
  if (anchor.calloutNumber != null) {
    const byNum = pagePools.find((p) => p.calloutNumber === anchor.calloutNumber);
    if (byNum) {
      return { price: byNum.price, originalPrice: byNum.originalPrice, inheritedShared: true };
    }
  }

  // 3) Pool compartido "c/u" de la misma página (priorizando coincidencia de palabras clave y cercanía)
  const samePageExplicit = pagePools.filter((p) => p.explicitPerUnit);
  const candidatePools = samePageExplicit.length > 0 ? samePageExplicit : pagePools;
  if (candidatePools.length > 0) {
    const ranked = [...candidatePools].sort((a, b) => {
      const kwDiff = weightedScore(localKw, pageKw, b.keywords) - weightedScore(localKw, pageKw, a.keywords);
      if (kwDiff !== 0) return kwDiff;
      return Math.hypot(a.x - anchor.x, a.y - anchor.y) - Math.hypot(b.x - anchor.x, b.y - anchor.y);
    });
    const best = ranked[0];
    if (best && (best.explicitPerUnit || best.isPerUnit || weightedScore(localKw, pageKw, best.keywords) >= 2)) {
      return { price: best.price, originalPrice: best.originalPrice, inheritedShared: true };
    }
  }

  // 4) Doble página espejo (par ↔ impar): solo bloques "c/u" o líneas "Oferta a $" con afinidad real de producto
  const facingShared = facingPagePools.filter((p) => p.explicitPerUnit || p.isIndividualOfferLine);
  if (facingShared.length > 0) {
    // Excluir palabras propias de joyería si la página actual no tiene joyería en sus clusters (evita cruce Colonia ↔ Pulsera)
    const cleanCluster = `${productName} ${anchor.cluster.map((c) => c.text).join(' ')}`.replace(
      /\bcon\s+una\s+pulsera\b/gi,
      ' '
    );
    const isJewelryAnchor = /\b(pulsera|collar|arete|sortija|anillo|dije|argolla)\b/i.test(cleanCluster);
    const filteredFacing = facingShared.filter((pool) => {
      const poolIsJewelry = /\b(pulsera|collar|arete|sortija|anillo|dije|argolla)\b/i.test(pool.contextText);
      return isJewelryAnchor || !poolIsJewelry;
    });
    const candidates = filteredFacing.length > 0 ? filteredFacing : facingShared;
    const ranked = [...candidates]
      .map((pool) => ({ pool, score: weightedScore(localKw, pageKw, pool.keywords) }))
      .sort((a, b) => b.score - a.score);
    if (ranked[0].score >= 2) {
      return {
        price: ranked[0].pool.price,
        originalPrice: ranked[0].pool.originalPrice,
        inheritedShared: true,
      };
    }
  }

  return { price: local.price, originalPrice: local.originalPrice, inheritedShared: false };
}

/** Devuelve el número de página enfrentada en un pliego de revista (par <-> impar: 26<->27, 56<->57, 100<->101). */
export function getFacingSpreadPage(pageNumber: number): number {
  if (pageNumber <= 1) return -1;
  return pageNumber % 2 === 0 ? pageNumber + 1 : pageNumber - 1;
}
