import type { PromoType } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\s()-]{7,30}$/;
const SKU_REGEX = /^[A-Za-z0-9._-]{1,50}$/;
const DOC_REGEX = /^[A-Za-z0-9.-]{5,20}$/;
const LETTERS_REGEX = /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g;
const GARBAGE_PRODUCT_NAME_REGEX =
  /^(producto\s+cartilla\b|a\s+tan\s+solo\b|oferta\b|dscto\b|p\.?\s*normal\b|precio\b|con\s+pasador\b|con\s+poste\b|di[áa]metro\s+aprox|por\s+la\s+compra\s+de|cualquier\s+producto\s+de\s+la|[\d\s.$%,/:-]+$)|\*\*prueba\s+instrumental|\bml\s+a\s+\$/i;

export const isValidEmail = (value: string): boolean => EMAIL_REGEX.test(value.trim());

export const isValidPhone = (value: string): boolean => {
  const clean = value.trim();
  const digits = clean.replace(/\D/g, '');
  return PHONE_REGEX.test(clean) && digits.length >= 7 && digits.length <= 15;
};

export const isValidDocumentId = (value: string): boolean => DOC_REGEX.test(value.trim());

export const isSafeMediaUrl = (url?: string | null): boolean => {
  if (!url || !url.trim()) return true;
  const clean = url.trim().toLowerCase();
  return (
    clean.startsWith('https://') ||
    clean.startsWith('http://') ||
    clean.startsWith('/') ||
    clean.startsWith('data:image/')
  );
};

export const isGarbageProductName = (rawName: string): boolean => {
  const name = rawName.trim();
  if (name.length < 3) return true;
  const letters = name.match(LETTERS_REGEX)?.length ?? 0;
  if (letters < 3) return true;
  if (GARBAGE_PRODUCT_NAME_REGEX.test(name)) return true;
  // Detecta fragmentos cortados de descripción que empiezan en minúscula con conectores ("y maquillaje...", "con brocha...", "mientras mantiene...")
  if (/^(y\s+|con\s+|para\s+|mientras\s+|retirar\s+|graso\.|limpia\s+y\s+|r[áa]pida\s+absorci[óo]n|hidrataci[óo]n\s+|imperfecciones,)/i.test(name)) {
    return true;
  }
  return false;
};

export interface ProductValidationInput {
  code: string;
  name: string;
  price: number;
  originalPrice?: number | null;
  capitalizationPrice?: number | null;
  stock?: number | null;
  promoType?: PromoType | string;
  giftName?: string | null;
  isPermanent?: boolean;
  campaignId?: string | null;
  image?: string | null;
}

/**
 * Espejo exacto de ProductValidationHelper.cs en el backend.
 * Garantiza que ningún formulario, Excel/CSV ni escaneo PDF publique datos inválidos.
 */
export function validateProductFields(input: ProductValidationInput): string[] {
  const errors: string[] = [];
  const code = (input.code || '').trim();
  const name = (input.name || '').trim();

  if (!SKU_REGEX.test(code)) {
    errors.push('El SKU es obligatorio (1 a 50 caracteres alfanuméricos sin espacios).');
  }
  if (name.length < 3 || name.length > 200) {
    errors.push('El nombre del producto debe tener entre 3 y 200 caracteres.');
  } else if (isGarbageProductName(name)) {
    errors.push('Nombre inválido o genérico (corrige textos promocionales o fragmentos de descripción).');
  }
  if (!Number.isFinite(input.price) || input.price < 100 || input.price > 99_999_999) {
    errors.push('El precio de venta es obligatorio y debe ser igual o mayor a $100 COP.');
  }
  if (
    input.originalPrice != null &&
    input.originalPrice > 0 &&
    Number.isFinite(input.price) &&
    input.originalPrice <= input.price
  ) {
    errors.push('El precio normal / anterior debe ser estrictamente mayor al precio de venta.');
  }
  if (input.capitalizationPrice != null) {
    if (!Number.isFinite(input.capitalizationPrice) || input.capitalizationPrice <= 0) {
      errors.push('El precio de capitalización debe ser mayor a cero.');
    } else if (Number.isFinite(input.price) && input.capitalizationPrice >= input.price) {
      errors.push('El precio de capitalización (privado) debe ser menor al precio público.');
    }
  }
  if (input.stock != null && (input.stock < 0 || input.stock > 100_000)) {
    errors.push('El stock debe estar entre 0 y 100.000 unidades.');
  }
  if (input.promoType === 'con_obsequio' && !(input.giftName || '').trim()) {
    errors.push('Debes escribir el nombre del obsequio cuando la promoción es Con Obsequio.');
  }
  if (input.isPermanent === false && !(input.campaignId || '').trim()) {
    errors.push('Selecciona la campaña vigente para un producto de temporada.');
  }
  if (!isSafeMediaUrl(input.image)) {
    errors.push('La URL de imagen no es válida.');
  }
  return errors;
}
