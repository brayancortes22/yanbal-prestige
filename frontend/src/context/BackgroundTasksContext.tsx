import React, { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BackgroundTaskItem,
  CatalogImportDraftState,
  PdfScanDraftState,
  UserImportDraftState,
} from '../types/tasks';
import { useToast } from '../components/ui/ToastProvider';
import { usePdfBackgroundScan } from '../hooks/usePdfBackgroundScan';
import {
  clearCatalogExcelDraft,
  clearUserExcelDraft,
  loadCatalogExcelDraft,
  loadUserExcelDraft,
  saveCatalogExcelDraft,
  saveUserExcelDraft,
} from '../utils/taskDraftStorage';
import {
  BackgroundTasksContext,
  type RunTaskControl,
  type RunTaskMeta,
} from './backgroundTasksStore';

/**
 * Motor global de procesos en segundo plano y borradores persistentes en IndexedDB.
 * Garantiza que ningún escaneo PDF ni carga masiva Excel/CSV se pierda por navegación,
 * recarga accidental o corte de energía.
 */
export const BackgroundTasksProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { notify } = useToast();
  const [tasks, setTasks] = useState<BackgroundTaskItem[]>([]);
  const [catalogImportDraft, setCatalogImportDraftState] = useState<CatalogImportDraftState | null>(null);
  const [userImportDraft, setUserImportDraftState] = useState<UserImportDraftState | null>(null);
  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  const hasRunningTasks = tasks.some((t) => t.status === 'running');

  useEffect(() => {
    let active = true;
    void Promise.all([loadCatalogExcelDraft(), loadUserExcelDraft()]).then(([catSaved, usrSaved]) => {
      if (!active) return;
      if (catSaved && (catSaved.rows.length > 0 || catSaved.fileName)) {
        setCatalogImportDraftState(catSaved);
      }
      if (usrSaved && (usrSaved.rows.length > 0 || usrSaved.fileName)) {
        setUserImportDraftState(usrSaved);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hasRunningTasks) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [hasRunningTasks]);

  const setCatalogImportDraft = useCallback((draft: CatalogImportDraftState | null) => {
    if (!draft) {
      setCatalogImportDraftState(null);
      void clearCatalogExcelDraft();
      return;
    }
    const stamped: CatalogImportDraftState = { ...draft, updatedAt: new Date().toISOString() };
    setCatalogImportDraftState(stamped);
    void saveCatalogExcelDraft(stamped);
  }, []);

  const setUserImportDraft = useCallback((draft: UserImportDraftState | null) => {
    if (!draft) {
      setUserImportDraftState(null);
      void clearUserExcelDraft();
      return;
    }
    const stamped: UserImportDraftState = { ...draft, updatedAt: new Date().toISOString() };
    setUserImportDraftState(stamped);
    void saveUserExcelDraft(stamped);
  }, []);

  const patchTask = useCallback((id: string, patch: Partial<BackgroundTaskItem>) => {
    const updatedAt = new Date().toISOString();
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt } : t)));
  }, []);

  const cancelTask = useCallback(
    (taskId: string) => {
      const ctrl = controllersRef.current.get(taskId);
      if (ctrl) {
        ctrl.abort();
        controllersRef.current.delete(taskId);
      }
      patchTask(taskId, {
        status: 'cancelled',
        subtitle: 'Detenido por el usuario.',
        canCancel: false,
      });
    },
    [patchTask]
  );

  const runTrackedJob = useCallback(
    async <T,>(
      meta: RunTaskMeta,
      runner: (ctrl: RunTaskControl) => Promise<{
        summary: string;
        status?: 'completed' | 'ready_for_review';
        processedCount?: number;
        failedCount?: number;
        result?: T;
      }>
    ): Promise<T | null> => {
      setTasks((prev) => {
        prev.forEach((existing) => {
          if (existing.kind === meta.kind && existing.status === 'running') {
            controllersRef.current.get(existing.id)?.abort();
            controllersRef.current.delete(existing.id);
          }
        });
        return meta.kind === 'pdf_scan' ? prev.filter((t) => t.kind !== 'pdf_scan') : prev;
      });

      const id = `task-${meta.kind}-${Date.now()}`;
      const ctrl = new AbortController();
      controllersRef.current.set(id, ctrl);
      const now = new Date().toISOString();

      setTasks((prev) => [
        {
          id,
          kind: meta.kind,
          title: meta.title,
          subtitle: meta.subtitle,
          progress: 2,
          status: 'running',
          routeTarget: meta.routeTarget,
          totalCount: meta.totalCount,
          processedCount: 0,
          failedCount: 0,
          canCancel: meta.canCancel ?? false,
          createdAt: now,
          updatedAt: now,
        },
        ...prev.slice(0, 5),
      ]);

      try {
        const res = await runner({
          signal: ctrl.signal,
          updateProgress: (progress, subtitle, counts) => {
            patchTask(id, {
              progress: Math.max(0, Math.min(100, Math.round(progress))),
              subtitle,
              ...counts,
            });
          },
        });

        controllersRef.current.delete(id);
        const finalStatus = res.status || 'completed';
        patchTask(id, {
          progress: 100,
          status: finalStatus,
          subtitle: res.summary,
          processedCount: res.processedCount,
          failedCount: res.failedCount,
          canCancel: false,
        });
        notify(
          `${meta.title}: ${res.summary}`,
          res.failedCount && res.failedCount > 0 ? 'info' : 'success'
        );
        return res.result ?? null;
      } catch (err) {
        controllersRef.current.delete(id);
        if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
          patchTask(id, {
            status: 'cancelled',
            subtitle: 'Proceso detenido por el usuario.',
            canCancel: false,
          });
          notify(`${meta.title}: proceso detenido.`, 'info');
          return null;
        }
        const message = err instanceof Error ? err.message : 'Error inesperado en segundo plano.';
        patchTask(id, {
          status: 'error',
          subtitle: message,
          errorMessage: message,
          canCancel: false,
        });
        notify(`${meta.title}: ${message}`, 'error');
        return null;
      }
    },
    [notify, patchTask]
  );

  const registerRestoredDraft = useCallback((saved: PdfScanDraftState) => {
    setTasks((prev) => {
      if (prev.some((t) => t.kind === 'pdf_scan')) return prev;
      const now = new Date().toISOString();
      const subtitle = saved.incomplete
        ? `Recuperado tras interrupción (${saved.drafts.length} ref. hasta pág. ${saved.lastScannedPage || '?'})`
        : `${saved.drafts.length} referencias recuperadas listas para revisar`;
      return [
        {
          id: 'task-pdf-restored',
          kind: 'pdf_scan',
          title: `Borrador PDF: ${saved.catalogName}`,
          subtitle,
          progress: 100,
          status: 'ready_for_review',
          routeTarget: '/admin/catalogo/importar',
          processedCount: saved.drafts.length,
          createdAt: saved.updatedAt || now,
          updatedAt: now,
        },
        ...prev,
      ];
    });
  }, []);

  const pdfScan = usePdfBackgroundScan(runTrackedJob, registerRestoredDraft);

  const dismissTask = useCallback((taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }, []);

  const clearFinishedTasks = useCallback(() => {
    setTasks((prev) => prev.filter((t) => t.status === 'running'));
  }, []);

  return (
    <BackgroundTasksContext.Provider
      value={{
        tasks,
        hasRunningTasks,
        ...pdfScan,
        catalogImportDraft,
        setCatalogImportDraft,
        userImportDraft,
        setUserImportDraft,
        runTrackedJob,
        cancelTask,
        dismissTask,
        clearFinishedTasks,
      }}
    >
      {children}
    </BackgroundTasksContext.Provider>
  );
};
