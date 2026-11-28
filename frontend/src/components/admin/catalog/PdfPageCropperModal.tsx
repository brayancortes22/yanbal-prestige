import React, { useEffect, useRef, useState } from 'react';
import { Check, Crop, ImagePlus, Maximize2, RotateCcw, X } from 'lucide-react';
import type { ScannedPdfDraft } from '../../../utils/pdfProductHeuristics';
import {
  clamp01,
  exportCroppedImageWebp,
  type NormalizedCropBox,
} from '../../../utils/canvasImageCrop';

interface PdfPageCropperModalProps {
  draft: ScannedPdfDraft;
  fullPageSrc: string;
  currentImageSrc: string;
  onSaveCrop: (croppedDataUrl: string) => void;
  onUseFullPage: () => void;
  onUploadExternal: (file: File) => void;
  onClose: () => void;
}

type DragMode = 'draw' | 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

const DEFAULT_BOX: NormalizedCropBox = { x: 0.14, y: 0.14, w: 0.72, h: 0.68 };
const MIN_BOX = 0.06;

/**
 * Recortador visual táctil y con mouse sobre la página completa del PDF.
 * Permite dibujar o ajustar el rectángulo exacto del producto y guardar en WebP.
 */
export const PdfPageCropperModal: React.FC<PdfPageCropperModalProps> = ({
  draft,
  fullPageSrc,
  currentImageSrc,
  onSaveCrop,
  onUseFullPage,
  onUploadExternal,
  onClose,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    startY: number;
    orig: NormalizedCropBox;
  } | null>(null);

  const initialBox = draft.suggestedCropBox || DEFAULT_BOX;
  const [box, setBox] = useState<NormalizedCropBox>(initialBox);
  const [previewUrl, setPreviewUrl] = useState<string>(currentImageSrc);
  const [imgReady, setImgReady] = useState(false);

  useEffect(() => {
    if (!imgReady || !imgRef.current) return;
    const url = exportCroppedImageWebp(imgRef.current, box, 420, 0.8);
    if (url) setPreviewUrl(url);
  }, [box, imgReady]);

  const toNorm = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: clamp01((clientX - rect.left) / rect.width),
      y: clamp01((clientY - rect.top) / rect.height),
    };
  };

  const startDrag = (mode: DragMode, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const pt = toNorm(e.clientX, e.clientY);
    dragRef.current = { mode, startX: pt.x, startY: pt.y, orig: box };
    if (mode === 'draw') {
      setBox({ x: pt.x, y: pt.y, w: MIN_BOX, h: MIN_BOX });
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const state = dragRef.current;
    if (!state || !state.mode) return;
    const pt = toNorm(e.clientX, e.clientY);
    const dx = pt.x - state.startX;
    const dy = pt.y - state.startY;
    const o = state.orig;

    if (state.mode === 'draw') {
      const x1 = Math.min(state.startX, pt.x);
      const y1 = Math.min(state.startY, pt.y);
      const w = Math.max(MIN_BOX, Math.abs(pt.x - state.startX));
      const h = Math.max(MIN_BOX, Math.abs(pt.y - state.startY));
      setBox({ x: x1, y: y1, w: Math.min(w, 1 - x1), h: Math.min(h, 1 - y1) });
      return;
    }

    if (state.mode === 'move') {
      const nx = clamp01(Math.min(1 - o.w, o.x + dx));
      const ny = clamp01(Math.min(1 - o.h, o.y + dy));
      setBox({ ...o, x: nx, y: ny });
      return;
    }

    let left = o.x;
    let right = o.x + o.w;
    let top = o.y;
    let bottom = o.y + o.h;
    if (state.mode.includes('w')) left = Math.min(right - MIN_BOX, clamp01(o.x + dx));
    if (state.mode.includes('e')) right = Math.max(left + MIN_BOX, clamp01(o.x + o.w + dx));
    if (state.mode.includes('n')) top = Math.min(bottom - MIN_BOX, clamp01(o.y + dy));
    if (state.mode.includes('s')) bottom = Math.max(top + MIN_BOX, clamp01(o.y + o.h + dy));
    setBox({ x: left, y: top, w: right - left, h: bottom - top });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const handleConfirmCrop = () => {
    if (!imgRef.current) return;
    const finalWebp = exportCroppedImageWebp(imgRef.current, box, 760, 0.88);
    if (finalWebp) {
      onSaveCrop(finalWebp);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Recortar imagen de ${draft.name}`}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-stone-950/75 p-3 sm:p-5 backdrop-blur-xs animate-fadeIn"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-5 py-3.5">
          <div className="min-w-0">
            <h4 className="flex items-center gap-2 font-editorial text-base font-bold text-stone-900 truncate">
              <Crop className="h-4 w-4 text-brand-apricot shrink-0" />
              <span>
                Pág. {draft.pageNumber}
                {draft.calloutNumber != null ? ` · #${draft.calloutNumber}` : ''}
                {` · [${draft.code}] ${draft.name}`}
              </span>
            </h4>
            <p className="text-[11px] text-stone-500">
              Arrastra sobre la página para encerrar el producto o ajusta las esquinas del recuadro. Se guarda al instante.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar recortador"
            className="rounded-xl p-1.5 text-stone-500 hover:bg-stone-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-5 lg:grid-cols-12">
          <div className="lg:col-span-8 flex flex-col items-center justify-center rounded-2xl border border-stone-200 bg-stone-900/5 p-3">
            <div
              ref={stageRef}
              onPointerDown={(e) => startDrag('draw', e)}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="relative inline-block max-h-[60vh] select-none touch-none cursor-crosshair overflow-hidden rounded-xl shadow-md"
            >
              <img
                ref={imgRef}
                src={fullPageSrc}
                alt={`Página ${draft.pageNumber} de la cartilla`}
                draggable={false}
                onLoad={() => setImgReady(true)}
                className="block max-h-[60vh] w-auto object-contain pointer-events-none"
              />
              <div
                onPointerDown={(e) => startDrag('move', e)}
                style={{
                  left: `${box.x * 100}%`,
                  top: `${box.y * 100}%`,
                  width: `${box.w * 100}%`,
                  height: `${box.h * 100}%`,
                  boxShadow: '0 0 0 9999px rgba(18, 16, 14, 0.52)',
                }}
                className="absolute border-2 border-brand-apricot cursor-move"
              >
                {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                  <span
                    key={corner}
                    onPointerDown={(e) => startDrag(corner, e)}
                    className={`absolute h-4 w-4 rounded-full border-2 border-white bg-brand-apricot shadow-sm ${
                      corner === 'nw' ? '-left-2 -top-2 cursor-nwse-resize' :
                      corner === 'ne' ? '-right-2 -top-2 cursor-nesw-resize' :
                      corner === 'sw' ? '-left-2 -bottom-2 cursor-nesw-resize' :
                      '-right-2 -bottom-2 cursor-nwse-resize'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Vista previa del recorte
              </span>
              <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-stone-200 bg-white p-2">
                {previewUrl ? (
                  <img src={previewUrl} alt="Vista previa del recorte" className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="text-xs text-stone-400">Cargando página...</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setBox(initialBox)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> {draft.suggestedCropBox ? 'Zona sugerida' : 'Centrar'}
                </button>
                <button
                  type="button"
                  onClick={() => setBox({ x: 0, y: 0, w: 1, h: 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
                >
                  <Maximize2 className="h-3 w-3" /> Toda la pág.
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-stone-200 pt-3">
              <button
                type="button"
                disabled={!imgReady}
                onClick={handleConfirmCrop}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-apricot px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-apricot-dark disabled:opacity-50"
              >
                <Check className="h-4 w-4" /> Guardar recorte
              </button>
              <button
                type="button"
                onClick={() => {
                  onUseFullPage();
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
              >
                Usar página completa
              </button>
              <label className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-600 hover:border-brand-apricot">
                <ImagePlus className="h-3.5 w-3.5 text-brand-apricot" />
                <span>Subir foto externa</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onUploadExternal(f);
                      onClose();
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
