import * as pdfjsLib from 'pdfjs-dist';
import {
  classifyPdfPage,
  detectPromoInfo,
  extractNetContent,
  inferBrandLine,
  inferCategory,
  parseEntrenosCapMap,
  type PdfPageKind,
  type ScannedPdfDraft,
} from './pdfProductHeuristics';
import {
  PRICE_REGEX,
  SKU_SINGLE_REGEX,
  parsePdfPageLayout,
  type BaselineLine,
  type ParsedPageLayout,
  type SkuAnchor,
  type TextRun,
} from './pdfPageLayoutParser';
import {
  buildSharedPricePools,
  getFacingSpreadPage,
  resolveAnchorPrice,
} from './pdfSharedPriceResolver';
import { isGarbageProductName } from './formValidators';
import { api, isApiConfigured } from '../services/api';
import type { Product, PromoType } from '../types';

const getPdfAssetsPrefix = (): string => {
  const baseOrigin =
    typeof window !== 'undefined'
      ? new URL(import.meta.env.BASE_URL || '/', window.location.origin).href
      : '/pdfjs/';
  return baseOrigin.endsWith('/') ? `${baseOrigin}pdfjs/` : `${baseOrigin}/pdfjs/`;
};

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `${getPdfAssetsPrefix()}pdf.worker.min.mjs`;
}

export const getPdfDocumentOptions = (data: Uint8Array) => {
  const prefix = getPdfAssetsPrefix();
  return {
    data,
    verbosity: 0,
    wasmUrl: `${prefix}wasm/`,
    cMapUrl: `${prefix}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${prefix}standard_fonts/`,
  };
};

export interface ScanProgress {
  stage: 'reading' | 'images' | 'done';
  currentPage: number;
  totalPages: number;
  summary: string;
}

export interface PdfScanSummary {
  totalPages: number;
  editorialSkipped: number;
  productPages: number;
  promoPages: number;
  legalIndexPages: number;
  drafts: ScannedPdfDraft[];
  pagePreviews: Record<number, string>;
}

export interface PdfScanPartialSnapshot {
  currentPage: number;
  totalPages: number;
  editorialSkipped: number;
  productPages: number;
  promoPages: number;
  legalIndexPages: number;
  drafts: ScannedPdfDraft[];
  pagePreviews: Record<number, string>;
}

const PROMO_NOISE_REGEX =
  /\$|P\.?\s*Normal|\bA\s+TAN\s+SOLO\b|\bOFERTA\b|\bDSCTO\b|\bLANZAMIENTO\b|Cont\.?\s*\d|Ver p[áa]g|Largo aprox|Di[áa]metro aprox|\bGRATIS\b|\bMILLONARIA\b|\bNUEVOS?\b|\bEDICI[ÓO]N LIMITADA\b|Material promocional|agotar existencias|lazo es decorativo|precio por\s+(?:ml|g)\b|\bml\s+a\s+\$|\bg\s+a\s+\$|\*\*Prueba|Con\s+(?:pasador|poste)\b|Por\s+la\s+compra\s+de|cualquier\s+producto\s+de\s+la|\bc\/u\b|Tonos\s+(?:C[áa]lidos|Neutros)|^\s*[CN]\s*:|›|a\s+prueba\s+de\s+agua|sudor\s+y\s+l[áa]grimas|hasta\s+\d+\s+horas|de\s+duraci[óo]n|acabados\s*:/i;

function cleanCandidateTitle(raw: string): string {
  return raw
    .replace(/\bC[ÓO]DS?\.?\s*(?:[A-Z]\s+\d{3,6}.*|\d{1,8}.*)$/i, '')
    .replace(/\bA\s+TAN\s+SOLO\b/gi, '')
    .replace(/\bLANZAMIENTO\b/gi, '')
    .replace(/^\d+\.\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function isUsableTitleLine(t: string): boolean {
  return (
    t.length >= 3 &&
    !SKU_SINGLE_REGEX.test(t) &&
    !PROMO_NOISE_REGEX.test(t) &&
    !isGarbageProductName(t) &&
    !/^\d+\s*%$/.test(t) &&
    !/^[\d.,\s]+$/.test(t) &&
    !/^(?:[A-Z]\s+\d{3,6}[,.\s]*)+$/i.test(t)
  );
}

/** Construye un nombre comercial limpio combinando sección padre (#1, #2...) + variante/tono cuando aplica. */
function buildAnchorTitle(anchor: SkuAnchor, layout: ParsedPageLayout): string {
  const cleanVariant =
    anchor.variantLabel.length >= 2 &&
    anchor.variantLabel.length <= 36 &&
    !PROMO_NOISE_REGEX.test(anchor.variantLabel) &&
    !SKU_SINGLE_REGEX.test(anchor.variantLabel)
      ? anchor.variantLabel
      : '';

  const filterLines = (lines: BaselineLine[]) =>
    lines.map((l) => cleanCandidateTitle(l.text)).filter(isUsableTitleLine);

  const above = anchor.cluster.filter((l) => l.y >= anchor.y - 3);
  let candidates = filterLines(above);
  if (candidates.length === 0) candidates = filterLines(anchor.cluster);

  // Encabezado de la sección numerada correspondiente (#1, #2...) si el cluster es solo un tono/variante corto
  const matchedSection =
    anchor.calloutNumber != null
      ? layout.sections
          .filter((s) => s.num === anchor.calloutNumber)
          .sort((a, b) => Math.hypot(a.x - anchor.x, a.y - anchor.y) - Math.hypot(b.x - anchor.x, b.y - anchor.y))[0]
      : undefined;

  const sectionTitle = matchedSection ? cleanCandidateTitle(matchedSection.title) : '';

  if (candidates.length === 0) {
    const widerAbove = layout.lines
      .filter(
        (l) =>
          Math.abs(l.x - anchor.x) <= 220 &&
          l.y >= anchor.y - 20 &&
          l.y <= anchor.y + 150
      )
      .sort((a, b) => b.y - a.y);
    candidates = filterLines(widerAbove).slice(0, 2);
  }

  let localBase = candidates.slice(-2).join(' ').trim();
  const isShortVariantOnly =
    localBase.length > 0 && localBase.split(/\s+/).length <= 3 && localBase.length <= 24;

  // Si la celda solo trae un tono ("Azul", "Tono 2C", "Red Cava", "2C Hidratante"), anteponer el nombre padre
  if (sectionTitle && isUsableTitleLine(sectionTitle)) {
    if (!localBase) {
      localBase = sectionTitle;
    } else if (isShortVariantOnly && !localBase.toLowerCase().includes(sectionTitle.toLowerCase().slice(0, 8))) {
      localBase = `${sectionTitle} - ${localBase}`;
    }
  }

  if (localBase && cleanVariant && !localBase.toLowerCase().includes(cleanVariant.toLowerCase())) {
    return `${localBase} - ${cleanVariant}`.slice(0, 180);
  }
  return (localBase || cleanVariant || `Producto Cartilla ${anchor.sku}`).slice(0, 180);
}

/** Renderiza la página completa en alta nitidez WebP para revisión y recorte visual manual. */
async function renderFullPageWebp(page: pdfjsLib.PDFPageProxy): Promise<string> {
  const vp = page.getViewport({ scale: 1.15 });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vp.width);
  canvas.height = Math.round(vp.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;
  return canvas.toDataURL('image/webp', 0.78);
}

async function readPageTextRuns(page: pdfjsLib.PDFPageProxy): Promise<{
  runs: TextRun[];
  width: number;
  height: number;
}> {
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  const runs: TextRun[] = [];
  for (const it of tc.items) {
    if ('str' in it && Array.isArray(it.transform)) {
      const h =
        it.height || Math.hypot(it.transform[2], it.transform[3]) || Math.abs(it.transform[0]) || 0;
      runs.push({
        str: it.str,
        x: it.transform[4],
        y: it.transform[5],
        w: it.width || 0,
        h,
      });
    }
  }
  return { runs, width: vp.width, height: vp.height };
}

/**
 * Escanea una cartilla PDF completa en 2 pasadas:
 * 1) Lectura geométrica multi-SKU + marcadores numéricos + precios compartidos en pliegos dobles.
 * 2) Captura de página completa WebP, extracción IA opcional y checkpoints cada 5 páginas en IndexedDB.
 */
export async function scanBookletPdf(
  catalogFile: File,
  entrenosFile: File | null,
  onProgress?: (p: ScanProgress) => void,
  signal?: AbortSignal,
  onPartialSnapshot?: (snap: PdfScanPartialSnapshot) => void,
  onPagePreviewReady?: (pageNumber: number, dataUrl: string) => void,
  options?: { useAi?: boolean; campaignCode?: string }
): Promise<PdfScanSummary> {
  const throwIfAborted = () => {
    if (signal?.aborted) {
      throw new DOMException('Escaneo cancelado por el usuario.', 'AbortError');
    }
  };
  throwIfAborted();

  const capMap: Record<string, number> = {};
  if (entrenosFile) {
    const entrenosBuf = new Uint8Array(await entrenosFile.arrayBuffer());
    const entrenosTask = pdfjsLib.getDocument(getPdfDocumentOptions(entrenosBuf));
    const entrenosDoc = await entrenosTask.promise;
    const entrenosTexts: string[] = [];
    try {
      for (let i = 1; i <= entrenosDoc.numPages; i++) {
        throwIfAborted();
        onProgress?.({
          stage: 'reading',
          currentPage: 1,
          totalPages: entrenosDoc.numPages + 100,
          summary: `Leyendo precios P. Capitalización en Entrenos (${i}/${entrenosDoc.numPages})...`,
        });
        const p = await entrenosDoc.getPage(i);
        const tc = await p.getTextContent();
        entrenosTexts.push(tc.items.map((it) => ('str' in it ? it.str : '')).join(' '));
      }
      Object.assign(capMap, parseEntrenosCapMap(entrenosTexts));
    } finally {
      await entrenosDoc.cleanup().catch(() => undefined);
      await entrenosTask.destroy().catch(() => undefined);
    }
  }

  throwIfAborted();
  const pdfBuf = new Uint8Array(await catalogFile.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument(getPdfDocumentOptions(pdfBuf));
  const doc = await loadingTask.promise;
  const totalPages = doc.numPages;

  let editorialSkipped = 0;
  let productPages = 0;
  let promoPages = 0;
  let legalIndexPages = 0;
  let lastSavedPage = 0;
  const seenSkus = new Set<string>();
  const drafts: ScannedPdfDraft[] = [];
  const pagePreviews: Record<number, string> = {};

  const emitCheckpoint = (currentPage: number) => {
    if (!onPartialSnapshot || drafts.length === 0) return;
    lastSavedPage = currentPage;
    onPartialSnapshot({
      currentPage,
      totalPages,
      editorialSkipped,
      productPages,
      promoPages,
      legalIndexPages,
      drafts: [...drafts],
      pagePreviews: { ...pagePreviews },
    });
  };

  try {
    // PASADA 1: Análisis geométrico de texto y bloques de precio en todo el catálogo (soporta pliegos dobles)
    const layouts = new Map<number, ParsedPageLayout>();
    const pageKinds = new Map<number, PdfPageKind>();
    const pricePoolsByPage = new Map<number, ReturnType<typeof buildSharedPricePools>>();

    for (let pn = 1; pn <= totalPages; pn++) {
      throwIfAborted();
      if (pn === 1 || pn % 10 === 0 || pn === totalPages) {
        onProgress?.({
          stage: 'reading',
          currentPage: pn,
          totalPages,
          summary: `Mapeando productos y marcadores numéricos (pág. ${pn}/${totalPages})...`,
        });
      }
      const page = await doc.getPage(pn);
      const { runs, width, height } = await readPageTextRuns(page);
      const layout = parsePdfPageLayout(pn, runs, width, height);
      const priceMatches = layout.fullText.match(PRICE_REGEX) || [];
      const kind = classifyPdfPage(pn, layout.fullText, layout.anchors.length, priceMatches.length, totalPages);

      layouts.set(pn, layout);
      pageKinds.set(pn, kind);
      pricePoolsByPage.set(pn, buildSharedPricePools(layout));
    }

    // PASADA 2: Captura visual de páginas con productos + resolución de precios compartidos + IA opcional
    for (let pn = 1; pn <= totalPages; pn++) {
      throwIfAborted();
      const layout = layouts.get(pn);
      const kind = pageKinds.get(pn) ?? 'portada_editorial';
      if (!layout || kind === 'portada_editorial') {
        editorialSkipped++;
        continue;
      }
      if (kind === 'indice_legal') legalIndexPages++;
      else if (kind === 'promocion_combo') promoPages++;
      else productPages++;

      const pageAnchors = layout.anchors.filter((a) => {
        if (seenSkus.has(a.sku)) return false;
        if (pn <= 8 && /\bP[áa]g\.?\s*\d+\b/i.test(a.cluster.map((c) => c.text).join(' '))) return false;
        seenSkus.add(a.sku);
        return true;
      });
      if (pageAnchors.length === 0) continue;

      onProgress?.({
        stage: 'images',
        currentPage: pn,
        totalPages,
        summary: `Capturando página ${pn}/${totalPages} (${pageAnchors.length} ref. detectadas)...`,
      });

      const page = await doc.getPage(pn);
      const pagePreview = await renderFullPageWebp(page);
      if (pagePreview) {
        pagePreviews[pn] = pagePreview;
        onPagePreviewReady?.(pn, pagePreview);
      }

      let usedAiOnPage = false;
      if (options?.useAi && isApiConfigured()) {
        try {
          const aiRes = await api.extractPdfPageWithAi({
            pageNumber: pn,
            pageText: layout.fullText,
            imageDataUrl: pagePreview,
            campaignCode: options.campaignCode,
          });
          if (aiRes.usedAi && aiRes.products.length > 0) {
            usedAiOnPage = true;
            aiRes.products.forEach((item) => {
              const sku = item.code.trim().toUpperCase();
              if (!sku) return;
              seenSkus.add(sku);
              const matchedAnchor = pageAnchors.find((a) => a.sku === sku);
              const cleanName = item.name.trim();
              const hasBadName = isGarbageProductName(cleanName);
              const reasons: string[] = [];
              if (item.price < 100) reasons.push('Verificar precio (>= $100)');
              if (hasBadName) reasons.push('Corregir nombre del producto');
              if (item.warning) reasons.push(item.warning);

              drafts.push({
                uid: `pdf-${pn}-${sku}`,
                selected: item.price >= 100 && !hasBadName && kind !== 'indice_legal',
                pageNumber: pn,
                pageKind: (aiRes.pageKind as PdfPageKind) || kind,
                calloutNumber: matchedAnchor?.calloutNumber,
                pageProductCount: aiRes.products.length,
                suggestedCropBox: matchedAnchor?.suggestedCropBox,
                code: sku,
                name: cleanName,
                category: (item.category as Product['category']) || 'rostro',
                brandLine: item.brandLine || '',
                price: item.price,
                originalPrice: item.originalPrice ?? null,
                capitalizationPrice: capMap[sku] ?? null,
                netContentValue: item.netContentValue ?? null,
                netContentUnit: item.netContentUnit ?? null,
                promoType: (item.promoType as PromoType) || 'ninguna',
                badge: item.badge || '',
                giftName: item.giftName || undefined,
                description: (item.description || '').slice(0, 260),
                stock: null,
                imageDataUrl: '',
                imageMode: 'full_page',
                aiExtracted: true,
                aiVerifiedInText: item.verifiedInText,
                confidence: reasons.length === 0 ? 'high' : 'review',
                reviewReason: reasons.join(' · ') || undefined,
              });
            });
          }
        } catch {
          // Respaldo local transparente si falla la llamada IA en una página puntual
        }
      }

      if (!usedAiOnPage) {
        const pagePools = pricePoolsByPage.get(pn) || [];
        const facingPn = getFacingSpreadPage(pn);
        const facingPools = facingPn > 0 ? pricePoolsByPage.get(facingPn) || [] : [];

        pageAnchors.forEach((anchor) => {
          const clusterLinesText = anchor.cluster.map((c) => c.text);
          const clusterText = clusterLinesText.join(' ');
          const name = buildAnchorTitle(anchor, layout);
          const { price, originalPrice } = resolveAnchorPrice(anchor, name, layout, pagePools, facingPools);
          const net = extractNetContent(`${clusterText} ${layout.fullText.slice(0, 420)}`);
          const promo = detectPromoInfo(clusterText || layout.fullText);
          const brandLine = inferBrandLine(`${name} ${clusterText} ${layout.fullText.slice(0, 350)}`);
          const localCategory = inferCategory(`${name} ${clusterText} ${brandLine}`);
          const category =
            localCategory !== 'rostro'
              ? localCategory
              : inferCategory(`${name} ${clusterText} ${brandLine} ${layout.fullText.slice(0, 180)}`);
          const capPrice = capMap[anchor.sku] ?? null;

          const hasBadName = isGarbageProductName(name);
          const reasons: string[] = [];
          if (price < 100) reasons.push('Verificar precio (>= $100)');
          if (hasBadName) reasons.push('Corregir nombre del producto');
          if (kind === 'indice_legal') reasons.push('Extraído de índice legal');
          if (pageAnchors.length > 1) reasons.push('Recortar foto individual');

          drafts.push({
            uid: `pdf-${pn}-${anchor.sku}`,
            selected: price >= 100 && !hasBadName && kind !== 'indice_legal',
            pageNumber: pn,
            pageKind: kind,
            calloutNumber: anchor.calloutNumber,
            pageProductCount: pageAnchors.length,
            suggestedCropBox: anchor.suggestedCropBox,
            code: anchor.sku,
            name,
            category,
            brandLine,
            price,
            originalPrice,
            capitalizationPrice: capPrice,
            netContentValue: net.value,
            netContentUnit: net.unit,
            promoType: promo.promoType,
            badge: promo.badge,
            giftName: promo.giftName,
            description: clusterLinesText.slice(0, 4).join(' · ').slice(0, 260),
            stock: null,
            imageDataUrl: '',
            imageMode: 'full_page',
            confidence: reasons.length === 0 ? 'high' : 'review',
            reviewReason: reasons.join(' · ') || undefined,
          });
        });
      }

      if (lastSavedPage === 0 || pn - lastSavedPage >= 5) {
        emitCheckpoint(pn);
      }
    }
  } finally {
    await doc.cleanup().catch(() => undefined);
    await loadingTask.destroy().catch(() => undefined);
  }

  onProgress?.({
    stage: 'done',
    currentPage: totalPages,
    totalPages,
    summary: `Escaneo completo: ${drafts.length} referencias detectadas.`,
  });

  return {
    totalPages,
    editorialSkipped,
    productPages,
    promoPages,
    legalIndexPages,
    drafts,
    pagePreviews,
  };
}
