import { useCallback, useEffect, useState } from 'react';
import type { PdfScanDraftState } from '../types/tasks';
import type { ScannedPdfDraft } from '../utils/pdfProductHeuristics';
import { scanBookletPdf } from '../utils/pdfBookletScanner';
import {
  clearPdfDraftSnapshot,
  clearPdfPagePreviews,
  loadPdfDraftSnapshot,
  savePdfDraftSnapshot,
  savePdfPagePreview,
} from '../utils/taskDraftStorage';
import { trackActivity } from '../utils/telemetryTracker';
import type { RunTaskControl, RunTaskMeta } from '../context/backgroundTasksStore';

type RunTrackedJobFn = <T>(
  meta: RunTaskMeta,
  runner: (ctrl: RunTaskControl) => Promise<{
    summary: string;
    status?: 'completed' | 'ready_for_review';
    processedCount?: number;
    failedCount?: number;
    result?: T;
  }>
) => Promise<T | null>;

/**
 * Mantiene el escaneo PDF, los recortes manuales y la tabla de revisión
 * sincronizados con IndexedDB cada 5 páginas y tras cada edición para resistir
 * recargas o cortes de energía sin perder el trabajo del operador.
 */
export function usePdfBackgroundScan(
  runTrackedJob: RunTrackedJobFn,
  onRestoredDraft?: (state: PdfScanDraftState) => void
) {
  const [pdfDraftState, setPdfDraftState] = useState<PdfScanDraftState | null>(null);

  useEffect(() => {
    let active = true;
    void loadPdfDraftSnapshot().then((saved) => {
      if (!active || !saved || saved.drafts.length === 0) return;
      const hydrated: PdfScanDraftState = {
        ...saved,
        pagePreviews: saved.pagePreviews || {},
        scanning: false,
        incomplete: Boolean(saved.scanning || saved.incomplete),
      };
      setPdfDraftState(hydrated);
      onRestoredDraft?.(hydrated);
    });
    return () => {
      active = false;
    };
  }, [onRestoredDraft]);

  const startPdfScan = useCallback(
    (
      catalogPdf: File,
      entrenosPdf: File | null,
      campaignId: string,
      publishActive: boolean,
      useAi = false
    ) => {
      const initial: PdfScanDraftState = {
        catalogName: catalogPdf.name,
        entrenosName: entrenosPdf?.name || null,
        campaignId,
        publishActive,
        scanning: true,
        incomplete: true,
        lastScannedPage: 0,
        totalPages: 0,
        summary: null,
        drafts: [],
        pagePreviews: {},
        updatedAt: new Date().toISOString(),
      };
      setPdfDraftState(initial);

      void runTrackedJob(
        {
          kind: 'pdf_scan',
          title: `Escaneando ${catalogPdf.name}`,
          subtitle: 'Iniciando análisis de páginas y clasificación...',
          routeTarget: '/admin/catalogo/importar',
          canCancel: true,
        },
        async (ctrl) => {
          await clearPdfPagePreviews();
          const res = await scanBookletPdf(
            catalogPdf,
            entrenosPdf,
            (p) => {
              const pct = Math.min(99, Math.round((p.currentPage / Math.max(p.totalPages, 1)) * 100));
              ctrl.updateProgress(pct, `${p.summary} (${pct}%)`, {
                processedCount: p.currentPage,
                totalCount: p.totalPages,
              });
            },
            ctrl.signal,
            (snap) => {
              const checkpoint: PdfScanDraftState = {
                catalogName: catalogPdf.name,
                entrenosName: entrenosPdf?.name || null,
                campaignId,
                publishActive,
                scanning: true,
                incomplete: true,
                lastScannedPage: snap.currentPage,
                totalPages: snap.totalPages,
                summary: {
                  totalPages: snap.totalPages,
                  editorialSkipped: snap.editorialSkipped,
                  productPages: snap.productPages,
                  promoPages: snap.promoPages,
                  legalIndexPages: snap.legalIndexPages,
                  drafts: snap.drafts,
                  pagePreviews: snap.pagePreviews,
                },
                drafts: snap.drafts,
                pagePreviews: snap.pagePreviews,
                updatedAt: new Date().toISOString(),
              };
              setPdfDraftState(checkpoint);
              void savePdfDraftSnapshot(checkpoint);
            },
            (pageNum, dataUrl) => {
              void savePdfPagePreview(pageNum, dataUrl);
            },
            { useAi, campaignCode: campaignId }
          );

          const matchedCapCount = res.drafts.filter(
            (d) => typeof d.capitalizationPrice === 'number' && d.capitalizationPrice > 0
          ).length;
          const entrenosWarning =
            entrenosPdf && matchedCapCount === 0
              ? `No se detectaron precios "P. Capitalización" en ${entrenosPdf.name}. Verifica que el segundo archivo sea Entrenos.`
              : undefined;

          const finished: PdfScanDraftState = {
            catalogName: catalogPdf.name,
            entrenosName: entrenosPdf?.name || null,
            campaignId,
            publishActive,
            scanning: false,
            incomplete: false,
            lastScannedPage: res.totalPages,
            totalPages: res.totalPages,
            summary: res,
            drafts: res.drafts,
            pagePreviews: res.pagePreviews,
            entrenosWarning,
            updatedAt: new Date().toISOString(),
          };
          setPdfDraftState(finished);
          await savePdfDraftSnapshot(finished);

          trackActivity({
            category: 'action',
            action: 'ESCANEO_CARTILLA_PDF',
            detail: `${catalogPdf.name}: ${res.drafts.length} productos detectados en ${res.totalPages} págs.`,
          });

          const summary =
            res.drafts.length > 0
              ? `${res.drafts.length} referencias listas para revisar (${res.totalPages} págs.)`
              : `Escaneo terminado sin SKUs detectados (${res.totalPages} págs.)`;

          return {
            summary,
            status: res.drafts.length > 0 ? 'ready_for_review' : 'completed',
            processedCount: res.drafts.length,
            result: finished,
          };
        }
      ).then((res) => {
        if (res === null) {
          setPdfDraftState((prev) => {
            if (!prev?.scanning) return prev;
            const stopped: PdfScanDraftState = {
              ...prev,
              scanning: false,
              incomplete: prev.drafts.length > 0,
              updatedAt: new Date().toISOString(),
            };
            if (stopped.drafts.length > 0) void savePdfDraftSnapshot(stopped);
            return stopped.drafts.length > 0 ? stopped : null;
          });
        }
      });
    },
    [runTrackedJob]
  );

  const updatePdfDrafts = useCallback((nextDrafts: ScannedPdfDraft[]) => {
    setPdfDraftState((prev) => {
      if (!prev) return prev;
      const next: PdfScanDraftState = {
        ...prev,
        drafts: nextDrafts,
        updatedAt: new Date().toISOString(),
      };
      void savePdfDraftSnapshot(next);
      return next;
    });
  }, []);

  const updatePdfOptions = useCallback(
    (patch: { campaignId?: string; publishActive?: boolean }) => {
      setPdfDraftState((prev) => {
        if (!prev) return prev;
        const next: PdfScanDraftState = {
          ...prev,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        void savePdfDraftSnapshot(next);
        return next;
      });
    },
    []
  );

  const clearPdfDraft = useCallback(() => {
    setPdfDraftState(null);
    void clearPdfDraftSnapshot();
  }, []);

  return {
    pdfDraftState,
    startPdfScan,
    updatePdfDrafts,
    updatePdfOptions,
    clearPdfDraft,
  };
}
