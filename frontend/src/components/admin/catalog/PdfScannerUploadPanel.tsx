import React from 'react';
import { FileUp, Loader2, ScanSearch, Sparkles } from 'lucide-react';
import type { CampaignItem } from '../../../types';
import type { PdfInspectionResult } from '../../../utils/pdfDocumentDetector';
import { PdfValidationAlert } from './PdfValidationAlert';

interface Props {
  catalogPdf: File | null;
  entrenosPdf: File | null;
  catalogCheck: PdfInspectionResult | null;
  entrenosCheck: PdfInspectionResult | null;
  isDuplicateFile: boolean;
  effectiveCampaign: string;
  campaigns: CampaignItem[];
  scanning: boolean;
  hasBlockingValidation: boolean;
  onPickCatalog: (file: File | null) => void;
  onPickEntrenos: (file: File | null) => void;
  onChangeCampaign: (campaignId: string) => void;
  onStartScan: () => void;
  onSwapFiles: () => void;
  onMoveCatalogToEntrenos: () => void;
  onMoveEntrenosToCatalog: () => void;
}

/** Selector de PDFs (Cartilla + Entrenos), campaña y alertas de cruce invertido. */
export const PdfScannerUploadPanel: React.FC<Props> = ({
  catalogPdf,
  entrenosPdf,
  catalogCheck,
  entrenosCheck,
  isDuplicateFile,
  effectiveCampaign,
  campaigns,
  scanning,
  hasBlockingValidation,
  onPickCatalog,
  onPickEntrenos,
  onChangeCampaign,
  onStartScan,
  onSwapFiles,
  onMoveCatalogToEntrenos,
  onMoveEntrenosToCatalog,
}) => (
  <div className="space-y-3">
    <div className="grid grid-cols-1 gap-3 md:grid-cols-12 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
      <label className="md:col-span-4 text-[11px] font-semibold text-stone-700">
        1. PDF de Cartilla de Productos *
        <div className="mt-1 flex items-center gap-2 rounded-xl border border-dashed border-stone-300 bg-white px-3 py-2 cursor-pointer hover:border-brand-apricot">
          <FileUp className="h-4 w-4 text-brand-apricot shrink-0" />
          <span className="truncate text-[11px]">
            {catalogPdf ? catalogPdf.name : 'Seleccionar cartilla .pdf...'}
          </span>
          <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => onPickCatalog(e.target.files?.[0] || null)} />
        </div>
      </label>

      <label className="md:col-span-3 text-[11px] font-semibold text-stone-700">
        2. PDF Entrenos (opcional, P. Cap.)
        <div className="mt-1 flex items-center gap-2 rounded-xl border border-dashed border-stone-300 bg-white px-3 py-2 cursor-pointer hover:border-brand-apricot">
          <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
          <span className="truncate text-[11px]">
            {entrenosPdf ? entrenosPdf.name : 'Cruzar Entrenos .pdf...'}
          </span>
          <input type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => onPickEntrenos(e.target.files?.[0] || null)} />
        </div>
      </label>

      <label className="md:col-span-3 text-[11px] font-semibold text-stone-700">
        3. Campaña / Temporada destino
        <select
          value={effectiveCampaign}
          onChange={(e) => onChangeCampaign(e.target.value)}
          className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs"
        >
          <option value="">Permanente (Todo el año)</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>{c.code} · {c.name}</option>
          ))}
        </select>
      </label>

      <div className="md:col-span-2 flex items-end">
        <button
          type="button"
          disabled={!catalogPdf || scanning || hasBlockingValidation}
          onClick={onStartScan}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-espresso px-3 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-stone-800 disabled:opacity-50"
        >
          {scanning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanSearch className="h-3.5 w-3.5" />}
          <span>{scanning ? 'Analizando...' : 'Escanear PDF'}</span>
        </button>
      </div>
    </div>

    <PdfValidationAlert
      catalogCheck={catalogCheck}
      entrenosCheck={entrenosCheck}
      isDuplicateFile={isDuplicateFile}
      hasCatalogFile={Boolean(catalogPdf)}
      hasEntrenosFile={Boolean(entrenosPdf)}
      onSwapFiles={onSwapFiles}
      onMoveCatalogToEntrenos={onMoveCatalogToEntrenos}
      onMoveEntrenosToCatalog={onMoveEntrenosToCatalog}
    />
  </div>
);
