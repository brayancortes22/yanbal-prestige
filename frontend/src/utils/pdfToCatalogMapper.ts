import type { Product } from '../types';
import { api, isApiConfigured } from '../services/api';
import { resolveDraftImage, type ScannedPdfDraft } from './pdfProductHeuristics';
import type { RunTaskControl } from '../context/backgroundTasksStore';
import { trackActivity } from './telemetryTracker';

const CATEGORY_LABELS: Record<Product['category'], string> = {
  rostro: 'Tratamiento Facial',
  solar: 'Protección Solar',
  perfumes: 'Perfumería Fina',
  maquillaje: 'Maquillaje',
  joyeria: 'Joyería Fina',
  cuidado: 'Cuidado Personal',
  hombre: 'Mundo Hombre',
  ninos: 'Bebés & Niños',
};

const buildCampaignPrefix = (campaignId: string): string => {
  const clean = (campaignId || 'cat').replace(/[^a-z0-9]/gi, '').toLowerCase();
  return clean.slice(0, 14) || 'cat';
};

export function mapScannedDraftsToProducts(
  drafts: ScannedPdfDraft[],
  campaignId: string,
  publishActive: boolean,
  uploadedUrls: Map<string, string>,
  pagePreviews?: Record<number, string>
): Product[] {
  const prefix = buildCampaignPrefix(campaignId);
  return drafts
    .filter((d) => d.selected && d.code.trim() && d.name.trim() && d.price > 0)
    .map((d) => ({
      id: `${prefix}-${d.code.toLowerCase()}`,
      code: d.code.trim().toUpperCase(),
      name: d.name.trim(),
      category: d.category,
      categoryLabel: CATEGORY_LABELS[d.category],
      price: d.price,
      originalPrice: d.originalPrice || null,
      capitalizationPrice: d.capitalizationPrice || null,
      image: uploadedUrls.get(d.uid) || resolveDraftImage(d, pagePreviews),
      description: d.description,
      badge: d.badge || undefined,
      usageSteps: [],
      consultantTip: undefined,
      active: publishActive,
      isPermanent: !campaignId,
      campaignId: campaignId || null,
      stock: d.stock ?? null,
      minStockAlert: 3,
      promoType: d.promoType,
      giftName: d.giftName || null,
      brandLine: d.brandLine || null,
      netContentValue: d.netContentValue || null,
      netContentUnit: d.netContentUnit || null,
      catalogPage: d.pageNumber,
    }));
}

export async function uploadAndSaveScannedCatalog(params: {
  ctrl: RunTaskControl;
  snapshotDrafts: ScannedPdfDraft[];
  pagePreviews?: Record<number, string>;
  targetCampaign: string;
  targetActive: boolean;
  sourcePdfName: string;
  saveProductsBatchSilent: (
    products: Product[],
    onProgress?: (done: number, total: number) => void,
    signal?: AbortSignal
  ) => Promise<number>;
  clearPdfDraft: () => void;
}) {
  const {
    ctrl,
    snapshotDrafts,
    pagePreviews,
    targetCampaign,
    targetActive,
    sourcePdfName,
    saveProductsBatchSilent,
    clearPdfDraft,
  } = params;

  const uploadedUrls = new Map<string, string>();
  const uploadedPageUrls = new Map<number, string>();
  const targets = snapshotDrafts.filter((d) => d.selected && d.code.trim() && d.name.trim() && d.price > 0);
  if (isApiConfigured()) {
    for (let i = 0; i < targets.length; i++) {
      if (ctrl.signal.aborted) throw new DOMException('Carga cancelada', 'AbortError');
      const row = targets[i];
      const resolvedData = resolveDraftImage(row, pagePreviews);
      const isSharedFullPage = !row.customImageUrl && !row.imageDataUrl && Boolean(pagePreviews?.[row.pageNumber]);

      if (row.customImageUrl && !row.customImageUrl.startsWith('data:image/')) {
        uploadedUrls.set(row.uid, row.customImageUrl);
      } else if (isSharedFullPage && uploadedPageUrls.has(row.pageNumber)) {
        uploadedUrls.set(row.uid, uploadedPageUrls.get(row.pageNumber)!);
      } else if (resolvedData.startsWith('data:image/')) {
        try {
          const blob = await fetch(resolvedData).then((r) => r.blob());
          const imgFile = new File([blob], `${row.code.toLowerCase()}.webp`, { type: 'image/webp' });
          const uploaded = await api.uploadMedia(imgFile, 'catalog');
          uploadedUrls.set(row.uid, uploaded.absoluteUrl);
          if (isSharedFullPage) uploadedPageUrls.set(row.pageNumber, uploaded.absoluteUrl);
        } catch {
          // Mantiene miniatura de respaldo si falla una foto individual
        }
      }
      ctrl.updateProgress(
        Math.round(((i + 1) / Math.max(targets.length, 1)) * 65),
        `Subiendo fotos al servidor (${i + 1}/${targets.length})...`,
        { processedCount: i + 1, totalCount: targets.length }
      );
    }
  }

  const finalProducts = mapScannedDraftsToProducts(
    snapshotDrafts,
    targetCampaign,
    targetActive,
    uploadedUrls,
    pagePreviews
  );
  const saved = await saveProductsBatchSilent(
    finalProducts,
    (done, total) => {
      ctrl.updateProgress(
        65 + Math.round((done / Math.max(total, 1)) * 35),
        `Guardando referencias en catálogo (${done}/${total})...`,
        { processedCount: done, totalCount: total }
      );
    },
    ctrl.signal
  );

  clearPdfDraft();
  trackActivity({
    category: 'publish',
    action: 'IMPORTACION_MASIVA_PDF',
    detail: `${saved} productos guardados desde ${sourcePdfName}`,
  });

  return {
    summary: `${saved} referencias guardadas correctamente en catálogo`,
    status: 'completed' as const,
    processedCount: saved,
  };
}
