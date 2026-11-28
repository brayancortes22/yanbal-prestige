import React from 'react';
import { AlertTriangle, ArrowLeftRight } from 'lucide-react';
import type { PdfInspectionResult } from '../../../utils/pdfDocumentDetector';

interface Props {
  catalogCheck: PdfInspectionResult | null;
  entrenosCheck: PdfInspectionResult | null;
  isDuplicateFile: boolean;
  hasCatalogFile: boolean;
  hasEntrenosFile: boolean;
  onSwapFiles: () => void;
  onMoveCatalogToEntrenos: () => void;
  onMoveEntrenosToCatalog: () => void;
}

/**
 * Alerta preventiva si el usuario subió Entrenos en la casilla de Cartilla,
 * subió una cartilla pública en Entrenos, repitió archivo o eligió un PDF sin texto.
 */
export const PdfValidationAlert: React.FC<Props> = ({
  catalogCheck,
  entrenosCheck,
  isDuplicateFile,
  hasCatalogFile,
  hasEntrenosFile,
  onSwapFiles,
  onMoveCatalogToEntrenos,
  onMoveEntrenosToCatalog,
}) => {
  if (isDuplicateFile) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-[11px] text-rose-900">
        <span className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
          Subiste exactamente el mismo archivo PDF en ambas casillas. Quita o reemplaza uno de los dos.
        </span>
      </div>
    );
  }

  if (catalogCheck?.role === 'entrenos') {
    const canSwap = entrenosCheck?.role === 'cartilla_productos' || hasEntrenosFile;
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-[11px] text-rose-900">
        <span className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>
            <strong>Archivo invertido:</strong> la casilla 1 recibió la revista <strong>Entrenos</strong> (costos/Ganamás de consultora), no la Cartilla pública ({catalogCheck.reason}).
          </span>
        </span>
        <button
          type="button"
          onClick={canSwap ? onSwapFiles : onMoveCatalogToEntrenos}
          className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-1.5 font-bold text-white hover:bg-rose-800 shrink-0"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          {canSwap ? 'Intercambiar casillas 1 ↔ 2' : 'Mover a casilla 2 (Entrenos)'}
        </button>
      </div>
    );
  }

  if (catalogCheck?.role === 'sin_texto') {
    return (
      <div role="alert" className="flex items-center gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-[11px] text-rose-900">
        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
        <span>
          <strong>PDF sin texto seleccionable:</strong> {catalogCheck.reason}
        </span>
      </div>
    );
  }

  if (entrenosCheck && entrenosCheck.role !== 'entrenos') {
    const canSwap = hasCatalogFile || entrenosCheck.role === 'cartilla_productos';
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-950">
        <span className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            <strong>Verifica la casilla 2 (Entrenos):</strong>{' '}
            {entrenosCheck.role === 'cartilla_productos'
              ? 'parece una Cartilla pública de productos y no Entrenos.'
              : entrenosCheck.reason}
          </span>
        </span>
        {entrenosCheck.role === 'cartilla_productos' && (
          <button
            type="button"
            onClick={hasCatalogFile ? onSwapFiles : onMoveEntrenosToCatalog}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3 py-1.5 font-bold text-white hover:bg-amber-800 shrink-0"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {canSwap && hasCatalogFile ? 'Intercambiar casillas 1 ↔ 2' : 'Mover a casilla 1 (Cartilla)'}
          </button>
        )}
      </div>
    );
  }

  return null;
};
