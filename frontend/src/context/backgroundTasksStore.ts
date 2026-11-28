import { createContext } from 'react';
import type {
  BackgroundTaskItem,
  BackgroundTaskKind,
  CatalogImportDraftState,
  PdfScanDraftState,
  UserImportDraftState,
} from '../types/tasks';
import type { ScannedPdfDraft } from '../utils/pdfProductHeuristics';

export interface RunTaskMeta {
  kind: BackgroundTaskKind;
  title: string;
  subtitle: string;
  routeTarget: string;
  totalCount?: number;
  canCancel?: boolean;
}

export interface RunTaskControl {
  signal: AbortSignal;
  updateProgress: (
    progress: number,
    subtitle: string,
    counts?: { processedCount?: number; totalCount?: number; failedCount?: number }
  ) => void;
}

export interface BackgroundTasksContextValue {
  tasks: BackgroundTaskItem[];
  hasRunningTasks: boolean;
  pdfDraftState: PdfScanDraftState | null;
  startPdfScan: (
    catalogPdf: File,
    entrenosPdf: File | null,
    campaignId: string,
    publishActive: boolean,
    useAi?: boolean
  ) => void;
  updatePdfDrafts: (nextDrafts: ScannedPdfDraft[]) => void;
  updatePdfOptions: (patch: { campaignId?: string; publishActive?: boolean }) => void;
  clearPdfDraft: () => void;
  catalogImportDraft: CatalogImportDraftState | null;
  setCatalogImportDraft: (draft: CatalogImportDraftState | null) => void;
  userImportDraft: UserImportDraftState | null;
  setUserImportDraft: (draft: UserImportDraftState | null) => void;
  runTrackedJob: <T>(
    meta: RunTaskMeta,
    runner: (ctrl: RunTaskControl) => Promise<{
      summary: string;
      status?: 'completed' | 'ready_for_review';
      processedCount?: number;
      failedCount?: number;
      result?: T;
    }>
  ) => Promise<T | null>;
  cancelTask: (taskId: string) => void;
  dismissTask: (taskId: string) => void;
  clearFinishedTasks: () => void;
}

export const BackgroundTasksContext = createContext<BackgroundTasksContextValue | undefined>(undefined);
