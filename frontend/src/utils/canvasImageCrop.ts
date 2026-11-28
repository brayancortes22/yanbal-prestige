export interface NormalizedCropBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Recorta una región normalizada (0..1) de una imagen HTMLImageElement y la exporta
 * en WebP optimizado respetando la relación de aspecto del área seleccionada.
 */
export function exportCroppedImageWebp(
  img: HTMLImageElement,
  box: NormalizedCropBox,
  maxDimension = 720,
  quality = 0.86
): string {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) return '';

  const sx = Math.round(clamp01(box.x) * natW);
  const sy = Math.round(clamp01(box.y) * natH);
  const sw = Math.max(16, Math.round(clamp01(box.w) * natW));
  const sh = Math.max(16, Math.round(clamp01(box.h) * natH));

  const safeW = Math.min(sw, natW - sx);
  const safeH = Math.min(sh, natH - sy);
  const scale = Math.min(1, maxDimension / Math.max(safeW, safeH));
  const outW = Math.max(32, Math.round(safeW * scale));
  const outH = Math.max(32, Math.round(safeH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, sx, sy, safeW, safeH, 0, 0, outW, outH);
  return canvas.toDataURL('image/webp', quality);
}
