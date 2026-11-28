import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileSpreadsheet,
  HardDrive,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../ui/ToastProvider';
import { useConfirm } from '../../ui/ConfirmProvider';
import { useConfig } from '../../../context/ConfigContext';
import { useBackgroundTasks } from '../../../hooks/useBackgroundTasks';
import { api } from '../../../services/api';
import {
  buildSelectedSkuCounts,
  validatePdfDraftRow,
} from '../../../utils/pdfDraftValidator';
import {
  inspectPdfRole,
  isSamePdfFile,
  type PdfInspectionResult,
} from '../../../utils/pdfDocumentDetector';
import {
  mapScannedDraftsToProducts,
  uploadAndSaveScannedCatalog,
} from '../../../utils/pdfToCatalogMapper';
import { exportDraftProductsWorkbook } from '../../../utils/catalogXlsx';
import { PdfScanReviewTable } from './PdfScanReviewTable';
import { PdfScannerUploadPanel } from './PdfScannerUploadPanel';

/**
 * Panel completo del Escáner de Cartillas PDF en página dedicada:
 * - Sin botón "X" accidental durante el análisis.
 * - Solo permite salir explícitamente con "Seguir en segundo plano" o "Detener escaneo".
 * - Persiste cada 5 páginas y tras cada recorte manual en IndexedDB.
 */
export const PdfScannerPanel: React.FC = () => {
  const navigate = useNavigate();
  const { notify } = useToast();
  const confirm = useConfirm();
  const { products: existingCatalog, campaigns, saveProductsBatchSilent } = useConfig();
  const {
    tasks,
    pdfDraftState,
    startPdfScan,
    updatePdfDrafts,
    updatePdfOptions,
    clearPdfDraft,
    runTrackedJob,
    cancelTask,
  } = useBackgroundTasks();

  const [catalogPdf, setCatalogPdf] = useState<File | null>(null);
  const [entrenosPdf, setEntrenosPdf] = useState<File | null>(null);
  const [catalogCheck, setCatalogCheck] = useState<PdfInspectionResult | null>(null);
  const [entrenosCheck, setEntrenosCheck] = useState<PdfInspectionResult | null>(null);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [publishActive, setPublishActive] = useState(false);
  const [editingFiles, setEditingFiles] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ enabled: boolean; provider: string; model: string; message: string } | null>(null);
  const [useAi, setUseAi] = useState(true);

  useEffect(() => {
    let mounted = true;
    void api.getPdfAiStatus().then((st) => {
      if (!mounted || !st) return;
      setAiStatus(st);
      setUseAi(st.enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const activeScanTask = tasks.find((t) => t.kind === 'pdf_scan' && t.status === 'running');
  const errorScanTask = tasks.find((t) => t.kind === 'pdf_scan' && t.status === 'error');
  const scanning = Boolean(pdfDraftState?.scanning || activeScanTask);
  const drafts = useMemo(() => pdfDraftState?.drafts || [], [pdfDraftState]);
  const pagePreviews = pdfDraftState?.pagePreviews || {};
  const scanResult = pdfDraftState?.summary || null;
  const resolvedCampaign = campaignId ?? campaigns[0]?.id ?? '';
  const effectiveCampaign = pdfDraftState ? pdfDraftState.campaignId : resolvedCampaign;
  const effectivePublish = pdfDraftState ? pdfDraftState.publishActive : publishActive;
  const effectiveCatalogName = catalogPdf?.name || pdfDraftState?.catalogName || '';
  const effectiveEntrenosName = entrenosPdf?.name || pdfDraftState?.entrenosName || '';
  const showUploadPanel = editingFiles || (!scanning && !pdfDraftState);

  const duplicateFile = isSamePdfFile(catalogPdf, entrenosPdf);
  const hasBlockingValidation =
    duplicateFile || catalogCheck?.role === 'entrenos' || catalogCheck?.role === 'sin_texto';

  const existingBySku = useMemo(
    () => new Map(existingCatalog.map((p) => [p.code.trim().toUpperCase(), p])),
    [existingCatalog]
  );

  const { validSelected, invalidSelectedCount, newSelectedCount, updateSelectedCount } = useMemo(() => {
    const skuCounts = buildSelectedSkuCounts(drafts);
    const valid = [];
    let invalid = 0;
    let newCnt = 0;
    let updCnt = 0;
    for (const d of drafts) {
      if (!d.selected) continue;
      const check = validatePdfDraftRow(d, effectiveCampaign, skuCounts);
      if (check.valid) {
        valid.push(d);
        if (existingBySku.has(d.code.trim().toUpperCase())) updCnt++;
        else newCnt++;
      } else {
        invalid++;
      }
    }
    return {
      validSelected: valid,
      invalidSelectedCount: invalid,
      newSelectedCount: newCnt,
      updateSelectedCount: updCnt,
    };
  }, [drafts, effectiveCampaign, existingBySku]);

  const pickPdf = async (slot: 'catalog' | 'entrenos', file: File | null) => {
    const check = file ? await inspectPdfRole(file).catch(() => null) : null;
    if (slot === 'catalog') {
      setCatalogPdf(file);
      setCatalogCheck(check);
    } else {
      setEntrenosPdf(file);
      setEntrenosCheck(check);
    }
  };

  const handleStartScan = () => {
    if (!catalogPdf || scanning || hasBlockingValidation) return;
    setEditingFiles(false);
    startPdfScan(catalogPdf, entrenosPdf, resolvedCampaign, publishActive, Boolean(aiStatus?.enabled && useAi));
  };

  const handleContinueInBackground = () => {
    notify(
      'El escaneo continúa en segundo plano. Puedes monitorearlo en el Centro de Procesos abajo a la izquierda.',
      'info'
    );
    navigate('/admin/catalogo');
  };

  const handleStopScan = async () => {
    if (!activeScanTask) return;
    const ok = await confirm({
      title: '¿Detener el escaneo de la cartilla?',
      message:
        'Se interrumpirá la lectura en la página actual. Las referencias ya procesadas se conservarán como borrador recuperable.',
      confirmText: 'Sí, detener escaneo',
      tone: 'danger',
    });
    if (ok) cancelTask(activeScanTask.id);
  };

  const handleDiscardDraft = async () => {
    const ok = await confirm({
      title: '¿Descartar borrador del escáner PDF?',
      message:
        'Se borrarán todas las referencias escaneadas y los recortes manuales guardados en este navegador.',
      confirmText: 'Sí, descartar todo',
      tone: 'danger',
    });
    if (!ok) return;
    clearPdfDraft();
    setCatalogPdf(null);
    setEntrenosPdf(null);
    setCatalogCheck(null);
    setEntrenosCheck(null);
    setEditingFiles(true);
  };

  const handleExportExcel = async () => {
    const items = mapScannedDraftsToProducts(
      drafts,
      effectiveCampaign,
      effectivePublish,
      new Map(),
      pagePreviews
    );
    if (items.length === 0) return;
    await exportDraftProductsWorkbook(items);
    notify(`Excel con ${items.length} productos descargado para revisión.`, 'success');
  };

  const handleConfirmImport = () => {
    if (validSelected.length === 0) return;
    const snapshotDrafts = [...drafts];
    const snapshotPages = { ...pagePreviews };
    const targetCampaign = effectiveCampaign;
    const targetActive = effectivePublish;
    const sourcePdfName = effectiveCatalogName || 'PDF';

    void runTrackedJob(
      {
        kind: 'catalog_batch_upload',
        title: `Publicando ${validSelected.length} productos de PDF`,
        subtitle: 'Subiendo imágenes recortadas y guardando lotes en servidor...',
        routeTarget: '/admin/catalogo',
        totalCount: validSelected.length,
        canCancel: true,
      },
      (ctrl) =>
        uploadAndSaveScannedCatalog({
          ctrl,
          snapshotDrafts,
          pagePreviews: snapshotPages,
          targetCampaign,
          targetActive,
          sourcePdfName,
          saveProductsBatchSilent,
          clearPdfDraft,
        })
    );
    navigate('/admin/catalogo');
  };

  const savedClock = pdfDraftState?.updatedAt
    ? new Date(pdfDraftState.updatedAt).toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '';

  return (
    <div className="space-y-4 text-xs">
      {aiStatus && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-[11px] ${
            aiStatus.enabled
              ? 'border-indigo-200 bg-indigo-50/70 text-indigo-950'
              : 'border-stone-200 bg-stone-50 text-stone-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sparkles className={`h-4 w-4 shrink-0 ${aiStatus.enabled ? 'text-indigo-600' : 'text-stone-400'}`} />
            <span>{aiStatus.message}</span>
          </div>
          {aiStatus.enabled && !scanning && (
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={useAi}
                onChange={(e) => setUseAi(e.target.checked)}
                className="rounded border-indigo-400 text-indigo-600"
              />
              <span>Usar IA ({aiStatus.provider} · {aiStatus.model})</span>
            </label>
          )}
        </div>
      )}

      {!showUploadPanel && effectiveCatalogName ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="truncate font-bold text-stone-800">
              Archivo: {effectiveCatalogName}
              {effectiveEntrenosName ? ` + ${effectiveEntrenosName}` : ''}
            </span>
            {savedClock && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                <HardDrive className="h-3 w-3" /> Autoguardado {savedClock}
              </span>
            )}
          </div>
          {!scanning && (
            <div className="flex flex-wrap items-center gap-2">
              {drafts.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleDiscardDraft()}
                  className="cursor-pointer inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Descartar borrador
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingFiles(true)}
                className="cursor-pointer rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
              >
                Cambiar PDF / Campaña
              </button>
            </div>
          )}
        </div>
      ) : (
        <PdfScannerUploadPanel
          catalogPdf={catalogPdf}
          entrenosPdf={entrenosPdf}
          catalogCheck={catalogCheck}
          entrenosCheck={entrenosCheck}
          isDuplicateFile={duplicateFile}
          effectiveCampaign={effectiveCampaign}
          campaigns={campaigns}
          scanning={scanning}
          hasBlockingValidation={hasBlockingValidation}
          onPickCatalog={(f) => void pickPdf('catalog', f)}
          onPickEntrenos={(f) => void pickPdf('entrenos', f)}
          onChangeCampaign={(val) => {
            setCampaignId(val);
            updatePdfOptions({ campaignId: val });
          }}
          onStartScan={handleStartScan}
          onSwapFiles={() => {
            setCatalogPdf(entrenosPdf);
            setCatalogCheck(entrenosCheck);
            setEntrenosPdf(catalogPdf);
            setEntrenosCheck(catalogCheck);
          }}
          onMoveCatalogToEntrenos={() => {
            setEntrenosPdf(catalogPdf);
            setEntrenosCheck(catalogCheck);
            setCatalogPdf(null);
            setCatalogCheck(null);
          }}
          onMoveEntrenosToCatalog={() => {
            setCatalogPdf(entrenosPdf);
            setCatalogCheck(entrenosCheck);
            setEntrenosPdf(null);
            setEntrenosCheck(null);
          }}
        />
      )}

      {errorScanTask && !scanning && (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-rose-800">
          <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{errorScanTask.title}</p>
            <p className="text-[11px]">{errorScanTask.errorMessage || errorScanTask.subtitle}</p>
          </div>
        </div>
      )}

      {scanning && activeScanTask && (
        <div className="rounded-2xl border-2 border-orange-300 bg-orange-50/80 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-orange-950">
            <span>{activeScanTask.subtitle}</span>
            <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[11px] text-white">
              {activeScanTask.progress}%
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-orange-200/80">
            <div
              className="h-full bg-brand-apricot transition-all duration-300"
              style={{ width: `${activeScanTask.progress}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-orange-900">
              Guardamos puntos de control cada 5 páginas para proteger tu avance ante cortes de luz.
              Para navegar por otra sección sin interrumpir el análisis, usa el botón de segundo plano.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleContinueInBackground}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-bold text-white hover:bg-stone-800 shadow-xs"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span>Seguir en segundo plano</span>
              </button>
              <button
                type="button"
                onClick={() => void handleStopScan()}
                className="cursor-pointer inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <Square className="h-3 w-3" /> Detener escaneo
              </button>
            </div>
          </div>
        </div>
      )}

      {pdfDraftState?.incomplete && !scanning && drafts.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="text-[11px]">
            <strong>Borrador recuperado tras interrupción:</strong> se conservaron{' '}
            <strong>{drafts.length} referencias</strong> escaneadas hasta la página{' '}
            <strong>{pdfDraftState.lastScannedPage || '?'}</strong> de{' '}
            <strong>{pdfDraftState.totalPages || '?'}</strong>. Puedes revisar, recortar y publicar estas referencias o volver a escanear la cartilla completa.
          </p>
        </div>
      )}

      {scanResult && !scanning && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-[11px] text-emerald-950">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" /> {scanResult.totalPages} págs. analizadas
              </span>
              <span>· {scanResult.editorialSkipped} portadas omitidas</span>
              <span>· {scanResult.productPages} págs. producto · {scanResult.promoPages} págs. promo</span>
            </div>
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={effectivePublish}
                onChange={(e) => {
                  setPublishActive(e.target.checked);
                  updatePdfOptions({ publishActive: e.target.checked });
                }}
                className="rounded border-emerald-400 text-emerald-700"
              />
              <span>Publicar activos de inmediato (desmarcado = entran pausados)</span>
            </label>
          </div>
          {pdfDraftState?.entrenosWarning && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{pdfDraftState.entrenosWarning}</span>
            </div>
          )}
        </div>
      )}

      {drafts.length > 0 && !scanning && (
        <>
          {invalidSelectedCount > 0 && (
            <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-rose-800">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <p className="text-[11px]">
                <strong>Publicación bloqueada por validación obligatoria:</strong> hay{' '}
                <strong>{invalidSelectedCount} fila(s) seleccionada(s)</strong> con errores (nombre inválido/genérico, precio &lt; $100, precio normal menor o SKU duplicado). Usa el filtro <strong>Con error obligatorio</strong> para corregirlas o desmarcarlas antes de importar.
              </p>
            </div>
          )}

          <PdfScanReviewTable
            drafts={drafts}
            pagePreviews={pagePreviews}
            campaignId={effectiveCampaign}
            existingBySku={existingBySku}
            onChangeDrafts={updatePdfDrafts}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50 p-4">
            <span className="text-[11px] text-stone-600">
              Cada edición de celda o recorte manual queda guardado automáticamente en este dispositivo.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportExcel()}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Descargar Excel (.xlsx)
              </button>
              <button
                type="button"
                disabled={validSelected.length === 0 || invalidSelectedCount > 0}
                onClick={handleConfirmImport}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-brand-apricot px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-brand-apricot-dark disabled:opacity-50"
              >
                <UploadCloud className="h-4 w-4" />
                <span>
                  Confirmar e Importar {validSelected.length} válidos ({newSelectedCount} nuevos
                  {updateSelectedCount > 0 ? ` · ${updateSelectedCount} actualizaciones` : ''})
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
