import { clamp01, type NormalizedCropBox } from './canvasImageCrop';

export interface TextRun {
  str: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BaselineLine {
  text: string;
  x: number;
  y: number;
  maxX: number;
  h: number;
}

export interface CalloutBadge {
  num: number;
  x: number;
  y: number;
  h: number;
}

export interface NumberedSection {
  num: number;
  title: string;
  x: number;
  y: number;
  maxX: number;
}

export interface SkuAnchor {
  sku: string;
  x: number;
  y: number;
  maxX: number;
  h: number;
  line: BaselineLine;
  variantLabel: string;
  calloutNumber?: number;
  suggestedCropBox?: NormalizedCropBox;
  cluster: BaselineLine[];
}

export interface ParsedPageLayout {
  pageNumber: number;
  pageWidth: number;
  pageHeight: number;
  lines: BaselineLine[];
  fullText: string;
  badges: CalloutBadge[];
  sections: NumberedSection[];
  anchors: SkuAnchor[];
}

export const SKU_SINGLE_REGEX = /\bC[ÓO]DS?\.?\s*(\d{1,8}|[A-Z]\d{2,7})\b/i;
export const SKU_GLOBAL_REGEX = /\bC[ÓO]DS?\.?\s*(\d{1,8}|[A-Z]\d{2,7})\b/gi;
export const PRICE_REGEX = /\$\s*([\d]{1,3}(?:\.[\d]{3})+)/g;

const LETTER_LIST_PAIR_RX = /\b([A-Z])\s+(\d{3,6})\b/g;
const BADGE_NOISE_NEIGHBOR_RX =
  /(?:%|ml\b|g\b|gr\b|cm\b|horas?|dscto|x\s*1|c\/u|p[áa]gs?\.?|talla|spf|n[°º]|mm\b|\$)/i;

/** Une fragmentos en la misma línea horizontal sin mezclar columnas vecinas con CÓD. distintos. */
export function mergeBaselineRuns(rawItems: TextRun[]): BaselineLine[] {
  const valid = rawItems
    .filter((i) => i.str.trim().length > 0 && i.h >= 5.5)
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines: BaselineLine[] = [];
  for (const item of valid) {
    const trimmed = item.str.trim();
    const itemStartsCod = /^C[ÓO]DS?\.?\b/i.test(trimmed);
    const target = lines.find((line) => {
      if (Math.abs(line.y - item.y) > 4) return false;
      const gap = item.x - line.maxX;
      if (gap < -8 || gap > 24) return false;
      if (itemStartsCod && SKU_SINGLE_REGEX.test(line.text)) return false;
      if (gap > 16 && SKU_SINGLE_REGEX.test(line.text)) return false;
      return true;
    });

    if (target) {
      target.text = `${target.text} ${trimmed}`.replace(/\s+/g, ' ');
      target.maxX = Math.max(target.maxX, item.x + Math.max(item.w, 10));
      target.h = Math.max(target.h, item.h);
    } else {
      lines.push({
        text: trimmed,
        x: item.x,
        y: item.y,
        maxX: item.x + Math.max(item.w, 10),
        h: item.h,
      });
    }
  }
  return lines;
}

/** Detecta números señaladores (1..20) colocados sobre o junto a las fotos de producto. */
export function detectCalloutBadges(runs: TextRun[]): CalloutBadge[] {
  const badges: CalloutBadge[] = [];
  for (const r of runs) {
    const raw = r.str.trim();
    if (!/^\d{1,2}$/.test(raw) || r.y <= 28 || r.h < 9) continue;
    const num = Number(raw);
    if (num < 1 || num > 20) continue;

    const hasUnitNeighbor = runs.some(
      (o) =>
        o !== r &&
        Math.abs(o.y - r.y) <= 6 &&
        o.x >= r.x - 24 &&
        o.x <= r.x + Math.max(r.w, 10) + 28 &&
        BADGE_NOISE_NEIGHBOR_RX.test(o.str)
    );
    if (hasUnitNeighbor) continue;

    if (!badges.some((b) => b.num === num && Math.hypot(b.x - r.x, b.y - r.y) < 35)) {
      badges.push({ num, x: r.x, y: r.y, h: r.h });
    }
  }
  return badges.sort((a, b) => a.num - b.num);
}

/** Detecta encabezados numerados ("1. Collar Verena", "2. Delineador Líquido"), excluyendo listas resumen apiladas. */
export function detectNumberedSections(lines: BaselineLine[]): NumberedSection[] {
  const raw: NumberedSection[] = [];
  for (const l of lines) {
    const m = l.text.match(/^(\d{1,2})\.\s+([A-Za-zÁÉÍÓÚÜÑáéíóúüñ].{1,})/);
    if (!m) continue;
    const num = Number(m[1]);
    if (num < 1 || num > 20) continue;
    let baseTitle = m[2]
      .replace(/\bC[ÓO]DS?\.?\s*(?:[A-Z]\s+\d{3,6}.*|\d{1,8}.*)$/i, '')
      .replace(SKU_GLOBAL_REGEX, '')
      .replace(/\$\s*[\d.]+.*/g, '')
      .trim();

    // Si el encabezado numerado se parte en dos renglones cortos ("2. Esmalte" + "de Uñas"), unir la continuación
    if (baseTitle.split(/\s+/).length <= 2) {
      const cont = lines.find(
        (n) =>
          n !== l &&
          l.y - n.y > 0 &&
          l.y - n.y <= 13 &&
          Math.abs(n.x - l.x) <= 10 &&
          !/^(?:Cont\.?|OFERTA|Largo|Di[áa]metro|\$|\d+\.)/i.test(n.text) &&
          !SKU_SINGLE_REGEX.test(n.text)
      );
      if (cont) {
        baseTitle = `${baseTitle} ${cont.text.trim()}`.replace(/\s+/g, ' ').trim();
      }
    }
    if (baseTitle.length < 3) continue;
    raw.push({ num, title: baseTitle, x: l.x, y: l.y, maxX: l.maxX });
  }
  // Filtrar mini-leyendas de esquina donde "1. X" y "2. Y" están pegadas (<18px) sin precio ni CÓD. intermedio
  return raw.filter((s) => {
    const isStackedLegend = raw.some(
      (o) =>
        o !== s &&
        o.num !== s.num &&
        Math.abs(o.x - s.x) <= 10 &&
        Math.abs(o.y - s.y) <= 18 &&
        !lines.some(
          (l) =>
            Math.abs(l.x - s.x) <= 40 &&
            l.y >= Math.min(s.y, o.y) - 2 &&
            l.y <= Math.max(s.y, o.y) + 2 &&
            (SKU_SINGLE_REGEX.test(l.text) || /\$\s*[\d.]+/.test(l.text))
        )
    );
    const hasDuplicateWithContent =
      isStackedLegend && raw.some((o) => o !== s && o.num === s.num && Math.hypot(o.x - s.x, o.y - s.y) > 40);
    return !hasDuplicateWithContent;
  });
}

function buildSuggestedCropBox(
  badge: CalloutBadge | undefined,
  totalBadges: number,
  pageWidth: number,
  pageHeight: number
): NormalizedCropBox | undefined {
  if (!badge || pageWidth <= 0 || pageHeight <= 0) return undefined;
  const cx = clamp01(badge.x / pageWidth);
  const cy = clamp01(1 - badge.y / pageHeight);
  const density = Math.min(Math.max(totalBadges, 2), 6);
  const boxW = clamp01(0.56 - (density - 2) * 0.055);
  const boxH = clamp01(0.46 - (density - 2) * 0.045);
  const x = clamp01(Math.min(1 - boxW, Math.max(0, cx - boxW * 0.45)));
  const y = clamp01(Math.min(1 - boxH, Math.max(0, cy - boxH * 0.55)));
  return { x, y, w: boxW, h: boxH };
}

function extractRawAnchors(lines: BaselineLine[]): Array<{
  sku: string;
  x: number;
  y: number;
  maxX: number;
  h: number;
  line: BaselineLine;
  variantLabel: string;
}> {
  const raw: Array<{
    sku: string;
    x: number;
    y: number;
    maxX: number;
    h: number;
    line: BaselineLine;
    variantLabel: string;
  }> = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const lineWidth = Math.max(line.maxX - line.x, 20);

    // Caso 1: Lista de letras/variantes tras un solo CÓD. ("CÓD. A 43560, B 43561, ...")
    if (/\bC[ÓO]DS?\.?\s*[A-Z]\s+\d{3,6}/i.test(line.text)) {
      const blockLines = [line];
      for (let j = idx + 1; j < lines.length; j++) {
        const next = lines[j];
        if (Math.abs(next.x - line.x) <= 26 && blockLines[blockLines.length - 1].y - next.y <= 15 && LETTER_LIST_PAIR_RX.test(next.text)) {
          blockLines.push(next);
          LETTER_LIST_PAIR_RX.lastIndex = 0;
        }
      }
      const joined = blockLines.map((b) => b.text).join(' ');
      for (const m of joined.matchAll(LETTER_LIST_PAIR_RX)) {
        raw.push({
          sku: m[2].toUpperCase(),
          x: line.x,
          y: line.y,
          maxX: line.maxX,
          h: line.h,
          line,
          variantLabel: `Letra ${m[1].toUpperCase()}`,
        });
      }
      continue;
    }

    // Caso 2: Uno o varios CÓD. en la misma línea horizontal
    const matches = [...line.text.matchAll(SKU_GLOBAL_REGEX)];
    if (matches.length > 0) {
      let prevEnd = 0;
      for (const m of matches) {
        const sku = (m[1] || '').toUpperCase();
        const matchIdx = m.index ?? 0;
        const frac = line.text.length > 0 ? matchIdx / line.text.length : 0;
        const estX = line.x + frac * lineWidth;
        const prefix = line.text.slice(prevEnd, matchIdx).replace(/\$[\d.]+/g, '').trim();
        prevEnd = matchIdx + m[0].length;
        raw.push({
          sku,
          x: estX,
          y: line.y,
          maxX: Math.min(line.maxX, estX + 75),
          h: line.h,
          line,
          variantLabel: prefix.replace(/^\d+\.\s*/, '').trim(),
        });
      }
      continue;
    }

    // Caso 3: "CÓD." suelto al final de línea y el número en la línea inmediata inferior
    if (/\bC[ÓO]DS?\.?\s*$/i.test(line.text)) {
      const below = lines.find(
        (n) => n !== line && line.y - n.y > 0 && line.y - n.y <= 15 && Math.abs(n.x - line.x) <= 24 && /^\d{1,8}$/.test(n.text.trim())
      );
      if (below) {
        raw.push({
          sku: below.text.trim(),
          x: line.x,
          y: below.y,
          maxX: Math.max(line.maxX, below.maxX),
          h: line.h,
          line,
          variantLabel: line.text.replace(/\bC[ÓO]DS?\.?\s*$/i, '').replace(/^\d+\.\s*/, '').trim(),
        });
      }
    }
  }
  return raw;
}

/** Analiza geométricamente una página PDF: líneas, marcadores numéricos, secciones y anclas de SKU. */
export function parsePdfPageLayout(
  pageNumber: number,
  runs: TextRun[],
  pageWidth: number,
  pageHeight: number
): ParsedPageLayout {
  const lines = mergeBaselineRuns(runs);
  const fullText = lines.map((l) => l.text).join(' ');
  const badges = detectCalloutBadges(runs);
  const sections = detectNumberedSections(lines);
  const rawAnchors = extractRawAnchors(lines);

  const anchors: SkuAnchor[] = rawAnchors.map((a) => {
    const sameRowSiblings = rawAnchors.filter(
      (o) => o !== a && Math.abs(o.y - a.y) <= 24 && Math.abs(o.x - a.x) > 10
    );
    const nearestHorizDx = sameRowSiblings.length
      ? Math.min(...sameRowSiblings.map((o) => Math.abs(o.x - a.x)))
      : 190;
    const maxDx = Math.max(30, Math.min(92, nearestHorizDx * 0.48));

    const prevSkuAbove = rawAnchors
      .filter((o) => o !== a && Math.abs(o.x - a.x) <= maxDx && o.y > a.y + 6)
      .sort((u, v) => u.y - v.y)[0];

    const lineNumMatch = a.line.text.match(/^(\d{1,2})\.\s+/);
    const sameColSectionAbove = sections
      .filter((s) => Math.abs(s.x - a.x) <= Math.max(maxDx, 70) && s.y >= a.y - 4 && s.y <= a.y + 215)
      .sort((u, v) => u.y - v.y)[0];

    // Secciones que ya tienen su propio SKU único debajo (ej. "2. Brocha CÓD. 60055") no deben capturar tonos vecinos
    const sectionHasExclusiveSku = (s: NumberedSection) => {
      const localSkus = rawAnchors.filter(
        (o) => Math.abs(o.x - s.x) <= 55 && o.y <= s.y + 4 && s.y - o.y <= 95
      );
      return localSkus.length === 1 && localSkus[0] !== a;
    };

    const nonExclusiveSections = sections.filter((s) => !sectionHasExclusiveSku(s));
    const singlePageWideSection = nonExclusiveSections.length === 1 ? nonExclusiveSections[0] : undefined;

    const broadSectionAbove =
      sameColSectionAbove && !sectionHasExclusiveSku(sameColSectionAbove)
        ? sameColSectionAbove
        : nonExclusiveSections
            .filter((s) => s.y >= a.y - 4 && s.y <= a.y + 260)
            .sort(
              (u, v) =>
                (u.y - a.y) + Math.abs(u.x - a.x) * 0.35 - ((v.y - a.y) + Math.abs(v.x - a.x) * 0.35)
            )[0] || singlePageWideSection;

    const calloutNumber = lineNumMatch
      ? Number(lineNumMatch[1])
      : sameColSectionAbove && !sectionHasExclusiveSku(sameColSectionAbove)
        ? sameColSectionAbove.num
        : broadSectionAbove?.num;

    const otherSectionAbove = sections
      .filter((s) => s.num !== calloutNumber && Math.abs(s.x - a.x) <= maxDx && s.y > a.y + 8)
      .sort((u, v) => u.y - v.y)[0];

    const ceilingY = Math.min(
      a.y + 125,
      prevSkuAbove ? prevSkuAbove.y - 6 : Infinity,
      otherSectionAbove ? otherSectionAbove.y - 6 : Infinity
    );

    const cluster = lines
      .filter((l) => Math.abs(l.x - a.x) <= maxDx && l.y >= a.y - 20 && l.y <= ceilingY)
      .sort((u, v) => v.y - u.y);

    const matchedBadge = calloutNumber ? badges.find((b) => b.num === calloutNumber) : undefined;
    const suggestedCropBox = buildSuggestedCropBox(matchedBadge, badges.length, pageWidth, pageHeight);

    return {
      ...a,
      calloutNumber,
      suggestedCropBox,
      cluster,
    };
  });

  return { pageNumber, pageWidth, pageHeight, lines, fullText, badges, sections, anchors };
}
