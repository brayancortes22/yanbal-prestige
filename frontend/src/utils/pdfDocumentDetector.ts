import * as pdfjsLib from 'pdfjs-dist';
import { getPdfDocumentOptions } from './pdfBookletScanner';

export type DetectedPdfRole = 'cartilla_productos' | 'entrenos' | 'sin_texto' | 'desconocido';

export interface PdfInspectionResult {
  role: DetectedPdfRole;
  totalPages: number;
  entrenosSignals: number;
  catalogSignals: number;
  skuMentions: number;
  reason: string;
}

const ENTRENOS_SIGNALS: RegExp[] = [
  /\bENTRENOS\b/i,
  /Querida\s+Consultora/i,
  /\bGanam[áa]s\b/i,
  /Ofertas\s+de\s+Capitalizaci[óo]n/i,
  /P\.?\s*Capitalizaci[óo]n/i,
  /Vende\s+y\s+Gana/i,
  /\bDemostradores\b/i,
  /Escala\s+de\s+Ganancia/i,
];

const CATALOG_SIGNALS: RegExp[] = [
  /PERFUMES\s+Y\s+COLONIAS/i,
  /TRATAMIENTO\s+FACIAL/i,
  /JOYER[ÍI]A\s+PARA\s+MUJER/i,
  /MUNDO\s+HOMBRE/i,
  /PROTECCI[ÓO]N\s+SOLAR/i,
  /P\.?\s*Normal\s*\$/i,
  /\bOFERTA\b[^$]{0,20}\$\s*\d/i,
];

/**
 * Inspecciona rápidamente las primeras páginas (y una muestra central) de un PDF
 * antes de escanearlo para detectar si subieron Entrenos en la casilla de Cartilla o viceversa.
 */
export async function inspectPdfRole(file: File): Promise<PdfInspectionResult> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument(getPdfDocumentOptions(buf));
  const doc = await loadingTask.promise;
  const totalPages = doc.numPages;

  let combinedText = '';
  try {
    const samplePages = new Set<number>();
    for (let p = 1; p <= Math.min(5, totalPages); p++) samplePages.add(p);
    if (totalPages > 8) samplePages.add(Math.ceil(totalPages / 2));

    for (const pn of samplePages) {
      const page = await doc.getPage(pn);
      const tc = await page.getTextContent();
      combinedText += ' ' + tc.items.map((it) => ('str' in it ? it.str : '')).join(' ');
    }
  } finally {
    await doc.cleanup().catch(() => undefined);
    await loadingTask.destroy().catch(() => undefined);
  }

  const trimmed = combinedText.trim();
  if (trimmed.length < 40) {
    return {
      role: 'sin_texto',
      totalPages,
      entrenosSignals: 0,
      catalogSignals: 0,
      skuMentions: 0,
      reason: 'El PDF no contiene texto seleccionable (parece escaneado solo como imagen).',
    };
  }

  const entrenosSignals = ENTRENOS_SIGNALS.filter((rx) => rx.test(trimmed)).length;
  const catalogSignals = CATALOG_SIGNALS.filter((rx) => rx.test(trimmed)).length;
  const skuMentions = (trimmed.match(/\bC[ÓO]D\.?\s*[A-Z0-9]{2,8}\b/gi) || []).length;

  const hasHeaderEntrenos = /^\s*ENTRENOS\b|\bENTRENOS\s+Colombia\b/i.test(trimmed.slice(0, 600));
  if (hasHeaderEntrenos || entrenosSignals >= 2) {
    return {
      role: 'entrenos',
      totalPages,
      entrenosSignals,
      catalogSignals,
      skuMentions,
      reason: `Revista Entrenos detectada (${totalPages} págs., señales de Ganamás / Capitalización / Consultora).`,
    };
  }

  if (catalogSignals >= 2 || (skuMentions >= 2 && totalPages >= 24 && entrenosSignals === 0)) {
    return {
      role: 'cartilla_productos',
      totalPages,
      entrenosSignals,
      catalogSignals,
      skuMentions,
      reason: `Cartilla pública de catálogo detectada (${totalPages} págs., ${skuMentions} códigos en muestra).`,
    };
  }

  return {
    role: 'desconocido',
    totalPages,
    entrenosSignals,
    catalogSignals,
    skuMentions,
    reason: `PDF de ${totalPages} páginas sin huella estándar de Entrenos ni portada tradicional; revísalo antes de importar.`,
  };
}

export function isSamePdfFile(a: File | null, b: File | null): boolean {
  if (!a || !b) return false;
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
}
