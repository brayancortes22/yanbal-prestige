import type { Product } from '../types';
import { CATEGORY_LABEL_MAP, normalizeProductCategory } from '../data/categories';
import { validateProductFields } from './formValidators';

export interface ParsedProductRow {
  rowNumber: number;
  product?: Product;
  error?: string;
  rawPreview?: {
    code?: string;
    name?: string;
    category?: string;
    priceText?: string;
  };
}

export const GENERIC_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80';

/** Rellena con la imagen genérica solo las filas que siguen sin imagen. */
export const applyGenericImage = (rows: ParsedProductRow[]): ParsedProductRow[] =>
  rows.map((row) =>
    row.product && !row.product.image.trim()
      ? { ...row, product: { ...row.product, image: GENERIC_PRODUCT_IMAGE } }
      : row
  );

const CATEGORY_LABELS = CATEGORY_LABEL_MAP;

const normalizeHeader = (value: string): string =>
  value
    .replace(/^\uFEFF/, '')
    .replace(/\([^)]*\)/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // Deja solo letras y números: "Código SKU *" -> "codigosku".
    .replace(/[^a-z0-9]+/g, '');

const HEADER_ALIASES: Record<string, string[]> = {
  code: ['code', 'codigo', 'codigosku', 'sku', 'referencia'],
  name: ['name', 'nombre', 'nombredelproducto', 'nombreproducto', 'producto'],
  category: ['category', 'categoria', 'linea'],
  price: ['price', 'precio', 'precioventa', 'valor'],
  originalprice: ['originalprice', 'preciooriginal', 'precioanterior', 'precioantes'],
  image: ['image', 'imagen', 'urldeimagen', 'imagenurl', 'foto', 'urlimagen'],
  description: ['description', 'descripcion', 'detalle'],
  badge: ['badge', 'etiqueta', 'etiquetabadge', 'distintivo', 'insignia'],
  consultanttip: [
    'consultanttip',
    'tipparalaconsultora',
    'tipconsultora',
    'consejo',
    'tip',
    'recomendacion',
  ],
  usagesteps: ['usagesteps', 'pasosdeuso', 'modouso', 'pasos', 'mododeuso'],
  campaign: ['campana', 'temporada', 'campanaotemporada', 'campaign', 'campaignid', 'vigencia'],
  stock: ['stock', 'stockdisponible', 'inventario', 'existencias', 'unidades'],
  minstockalert: ['minstockalert', 'alertastockminimo', 'stockminimo', 'alertastock'],
  promotype: ['promotype', 'tipopromocion', 'promocion', 'promo', 'ofertatipo'],
  giftname: ['giftname', 'nombreobsequio', 'obsequio', 'regalo'],
  giftsku: ['giftsku', 'skuobsequio', 'codigoobsequio', 'codobsequio'],
  variants: ['variants', 'variantes', 'tonos', 'tallas', 'tonostallas'],
  questions: ['questions', 'consultationquestions', 'preguntasasesoria', 'preguntas', 'checklist'],
  brandline: ['brandline', 'lineamarcainterna', 'marcainterna', 'coleccion', 'linea'],
  netcontent: ['netcontent', 'netcontentvalue', 'contenidoneto', 'contenido', 'gramaje'],
  netunit: ['netunit', 'netcontentunit', 'unidadmedida', 'unidad', 'medida'],
  catalogpage: ['catalogpage', 'paginacartilla', 'pagina', 'pag'],
  capprice: ['capprice', 'capitalizationprice', 'pcapitalizacion', 'preciocapitalizacion', 'capitalizacion'],
  variantskus: ['variantskus', 'variantesconsku', 'variantessku'],
  condition: ['condition', 'purchasecondition', 'condicioncomborequisito', 'condicion', 'requisito'],
  ageclinical: ['ageclinical', 'advertenciaclinicaedad', 'advertencia', 'edad'],
  specs: ['specs', 'categoryspecs', 'especificacionescategoria', 'ficha'],
};

/** Acepta 145000, 145.000, 145,000 y 145,50 (formatos de Excel ES/EN). */
const parseMoney = (raw: string): number => {
  const clean = raw.replace(/[^\d.,-]/g, '');
  if (!clean) return Number.NaN;

  const lastComma = clean.lastIndexOf(',');
  const lastDot = clean.lastIndexOf('.');

  if (lastComma > lastDot) {
    const decimals = clean.length - lastComma - 1;
    // "89,500" en un catálogo en COP son miles, no 89,5.
    if (decimals === 3 && lastDot < 0) {
      return Number(clean.replace(/,/g, ''));
    }
    return Number(clean.replace(/\./g, '').replace(',', '.'));
  }
  if (lastDot >= 0 && clean.length - lastDot - 1 === 3) {
    return Number(clean.replace(/\./g, ''));
  }
  return Number(clean.replace(/,/g, ''));
};

const normalizeCategory = (value: string): Product['category'] => normalizeProductCategory(value);

/**
 * Parser CSV real: soporta comas o punto y coma (Excel en español),
 * comillas dobles escapadas, saltos de línea dentro de celdas y BOM UTF-8.
 * El parser anterior hacía `split(',')` y rompía descripciones con comas.
 */
export const parseCsv = (text: string): string[][] => {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const delimiter =
    (firstLine.match(/;/g)?.length || 0) > (firstLine.match(/,/g)?.length || 0) ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let index = 0; index < clean.length; index += 1) {
    const char = clean[index];

    if (inQuotes) {
      if (char === '"') {
        if (clean[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows
    .map((cells) => cells.map((cell) => cell.trim()))
    .filter((cells) => cells.some((cell) => cell.length > 0));
};

const resolveHeaders = (headers: string[]): Record<string, number> => {
  const normalized = headers.map(normalizeHeader);
  const map: Record<string, number> = {};
  Object.entries(HEADER_ALIASES).forEach(([key, aliases]) => {
    const index = normalized.findIndex((header) => aliases.includes(header));
    if (index >= 0) map[key] = index;
  });
  return map;
};

export const parseCatalogCsv = (text: string): ParsedProductRow[] =>
  applyGenericImage(parseCatalogRows(parseCsv(text)));

/**
 * Procesa una matriz de filas (CSV o Excel). La comparten el parser CSV y
 * el lector de .xlsx, de modo que ambas rutas validan exactamente igual.
 */
export const parseCatalogRows = (rows: string[][]): ParsedProductRow[] => {
  if (rows.length < 2) {
    throw new Error('El archivo debe tener encabezados y al menos una fila de productos.');
  }

  const headerMap = resolveHeaders(rows[0]);
  if (headerMap.code === undefined || headerMap.name === undefined || headerMap.price === undefined) {
    throw new Error(
      'Faltan columnas obligatorias: Código SKU, Nombre y Precio. Descarga la plantilla oficial.'
    );
  }

  const seenCodes = new Set<string>();
  const parsed: ParsedProductRow[] = [];

  for (let i = 1; i < rows.length; i += 1) {
    const cells = rows[i];
    const get = (key: string): string => {
      const index = headerMap[key];
      return index === undefined ? '' : (cells[index] || '').trim();
    };

    const code = get('code').toUpperCase();
    const name = get('name');
    const price = parseMoney(get('price'));
    const originalPriceRaw = get('originalprice');
    const originalPrice = originalPriceRaw ? parseMoney(originalPriceRaw) : undefined;

    const rowNumber = i + 1;
    const rawPreview = {
      code: code || undefined,
      name: name || undefined,
      category: get('category') || undefined,
      priceText: Number.isFinite(price) ? `$${price.toLocaleString('es-CO')}` : get('price') || undefined,
    };
    if (!code) {
      parsed.push({ rowNumber, error: 'Falta el código SKU.', rawPreview });
      continue;
    }
    if (seenCodes.has(code)) {
      parsed.push({ rowNumber, error: `El SKU ${code} está repetido en el archivo.`, rawPreview });
      continue;
    }

    const capPriceRawEarly = get('capprice');
    const capPriceEarly = capPriceRawEarly ? parseMoney(capPriceRawEarly) : null;
    const rawPromoEarly = get('promotype').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const isGiftPromoEarly = rawPromoEarly.includes('obsequio') || rawPromoEarly.includes('regalo');
    const rowValidationErrors = validateProductFields({
      code,
      name,
      price,
      originalPrice: originalPriceRaw ? originalPrice : null,
      capitalizationPrice: capPriceEarly,
      promoType: isGiftPromoEarly ? 'con_obsequio' : 'ninguna',
      giftName: get('giftname'),
      image: get('image'),
    });
    if (rowValidationErrors.length > 0) {
      parsed.push({ rowNumber, error: rowValidationErrors[0], rawPreview });
      continue;
    }

    seenCodes.add(code);
    const category = normalizeCategory(get('category'));
    const usageSteps = get('usagesteps')
      .split('|')
      .map((step) => step.trim())
      .filter(Boolean);

    const campaignRaw = get('campaign');
    const isPermanent = !campaignRaw || campaignRaw.toLowerCase().includes('permanente') || campaignRaw.toLowerCase().includes('todo el ano') || campaignRaw.toLowerCase().includes('todo el año');
    const stockRaw = get('stock');
    const stockVal = stockRaw ? Number(stockRaw.replace(/[^\d]/g, '')) : undefined;
    const minAlertRaw = get('minstockalert');
    const minStockAlert = minAlertRaw ? Math.max(0, Number(minAlertRaw.replace(/[^\d]/g, '')) || 3) : 3;

    const rawPromo = get('promotype').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const promoType = rawPromo.includes('compra') || rawPromo.includes('especial')
      ? 'compra_especial'
      : rawPromo.includes('combo')
        ? 'combo'
        : rawPromo.includes('2x1') || rawPromo.includes('dos')
          ? 'dos_por_uno'
          : rawPromo.includes('obsequio') || rawPromo.includes('regalo')
            ? 'con_obsequio'
            : rawPromo.includes('descuento') || (originalPrice && Number.isFinite(originalPrice) && originalPrice > price)
              ? 'descuento'
              : 'ninguna';

    const variants = get('variants').split('|').map((v) => v.trim()).filter(Boolean);
    const consultationQuestions = get('questions').split('|').map((v) => v.trim()).filter(Boolean);

    const netValRaw = get('netcontent').replace(',', '.');
    const netContentValue = netValRaw ? Number(netValRaw.replace(/[^\d.]/g, '')) : undefined;
    const capPriceRaw = get('capprice');
    const capitalizationPrice = capPriceRaw ? parseMoney(capPriceRaw) : undefined;
    const pageRaw = get('catalogpage');
    const catalogPage = pageRaw ? Math.max(1, Number(pageRaw.replace(/[^\d]/g, '')) || 0) : undefined;

    const variantSkus = get('variantskus')
      .split('|')
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry) => {
        const [labelPart, skuPart, subtonePart] = entry.split(':').map((s) => s.trim());
        return {
          label: labelPart,
          sku: skuPart ? skuPart.toUpperCase() : undefined,
          subtone: subtonePart || undefined,
        };
      });

    const condRaw = get('condition');
    const ageClinicalRaw = get('ageclinical');
    const condSkuMatch = condRaw.match(/(?:REQ\s*SKU|SKU)\s*[:=\s]+\s*([A-Z0-9-]+)/i);
    const minQtyMatch = condRaw.match(/(?:MIN\s*QTY|MINIMO|MÍNIMO)\s*[:=\s]+\s*(\d+)/i);
    const hasCond = Boolean(condRaw || ageClinicalRaw);
    const purchaseCondition = hasCond
      ? {
          requiresSku: condSkuMatch ? condSkuMatch[1].toUpperCase() : undefined,
          requiresMinQty: minQtyMatch ? Number(minQtyMatch[1]) : undefined,
          conditionText: condRaw || undefined,
          ageWarning: ageClinicalRaw || undefined,
        }
      : null;

    const specsRaw = get('specs');
    const parsedSpecs: Record<string, string> = {};
    specsRaw
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((pair) => {
        const [k, ...rest] = pair.split(':');
        if (k && rest.length > 0) parsedSpecs[k.trim()] = rest.join(':').trim();
      });

    parsed.push({
      rowNumber,
      product: {
        id: `prod-${code.toLowerCase()}-${Date.now()}`,
        code,
        name,
        category,
        categoryLabel: CATEGORY_LABELS[category],
        price,
        originalPrice:
          originalPrice && Number.isFinite(originalPrice) && originalPrice > price
            ? originalPrice
            : undefined,
        // Se deja vacío si la celda no trae URL: el lector de Excel puede
        // rellenarlo con una imagen pegada antes de aplicar el genérico.
        image: get('image'),
        description: get('description') || 'Producto original con garantía Yanbal.',
        badge: get('badge') || undefined,
        usageSteps:
          usageSteps.length > 0
            ? usageSteps
            : ['Paso 1: Aplicar sobre la piel limpia.', 'Paso 2: Masajear suavemente.'],
        consultantTip:
          get('consultanttip') || 'Uso diario recomendado por consultora experta.',
        active: true,
        isPermanent,
        campaignId: isPermanent ? null : campaignRaw.toUpperCase(),
        stock: Number.isFinite(stockVal) ? stockVal : null,
        minStockAlert,
        promoType,
        giftName: get('giftname') || null,
        giftSku: get('giftsku') ? get('giftsku').toUpperCase() : null,
        variants: variantSkus.length > 0 ? variantSkus.map((v) => (v.sku ? `${v.label} (Cód. ${v.sku})` : v.label)) : variants,
        consultationQuestions,
        brandLine: get('brandline') || null,
        netContentValue: Number.isFinite(netContentValue) && (netContentValue || 0) > 0 ? netContentValue : null,
        netContentUnit: get('netunit') ? get('netunit').toLowerCase() : null,
        catalogPage: catalogPage && catalogPage > 0 ? catalogPage : null,
        capitalizationPrice:
          capitalizationPrice && Number.isFinite(capitalizationPrice) && capitalizationPrice > 0
            ? capitalizationPrice
            : null,
        variantSkus,
        purchaseCondition,
        categorySpecs:
          Object.keys(parsedSpecs).length > 0
            ? {
                concentration: parsedSpecs['Concentración'] || parsedSpecs['Concentracion'],
                olfactoryFamily: parsedSpecs['Familia'] || parsedSpecs['Aroma'],
                subtone: parsedSpecs['Subtono'],
                finish: parsedSpecs['Acabado'],
                platingMaterial: parsedSpecs['Material'] || parsedSpecs['Baño'],
                skinOrHairType: parsedSpecs['Piel'] || parsedSpecs['Cabello'],
                keyActives: parsedSpecs['Activos'],
                spfSpectrum: parsedSpecs['SPF'],
              }
            : null,
      },
    });
  }

  return parsed;
};
