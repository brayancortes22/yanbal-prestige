import type { ScannedPdfDraft } from '../utils/pdfProductHeuristics';
import type { PdfScanSummary } from '../utils/pdfBookletScanner';
import type { ParsedProductRow } from '../utils/catalogCsv';
import type { ParsedUserRow } from '../utils/userCsv';

export type BackgroundTaskKind =
  | 'pdf_scan'
  | 'catalog_batch_upload'
  | 'user_batch_upload';

export type BackgroundTaskStatus =
  | 'running'
  | 'ready_for_review'
  | 'completed'
  | 'error'
  | 'cancelled';

export interface BackgroundTaskItem {
  id: string;
  kind: BackgroundTaskKind;
  title: string;
  subtitle: string;
  progress: number;
  status: BackgroundTaskStatus;
  routeTarget: string;
  processedCount?: number;
  totalCount?: number;
  failedCount?: number;
  errorMessage?: string;
  canCancel?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PdfScanDraftState {
  catalogName: string;
  entrenosName: string | null;
  campaignId: string;
  publishActive: boolean;
  scanning: boolean;
  incomplete?: boolean;
  lastScannedPage?: number;
  totalPages?: number;
  summary: PdfScanSummary | null;
  drafts: ScannedPdfDraft[];
  pagePreviews: Record<number, string>;
  entrenosWarning?: string;
  updatedAt: string;
}

export interface CatalogImportDraftState {
  fileName: string;
  errorMsg: string;
  rows: ParsedProductRow[];
  updatedAt?: string;
}

export interface UserImportDraftState {
  fileName: string;
  errorMsg: string;
  rows: ParsedUserRow[];
  updatedAt?: string;
}
