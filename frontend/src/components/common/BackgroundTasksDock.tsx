import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  ScanSearch,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useBackgroundTasks } from '../../hooks/useBackgroundTasks';
import { useConfirm } from '../ui/ConfirmProvider';
import type { BackgroundTaskItem } from '../../types/tasks';

const statusBadge = (task: BackgroundTaskItem) => {
  if (task.status === 'running') return 'bg-orange-100 text-orange-800';
  if (task.status === 'ready_for_review') return 'bg-amber-100 text-amber-800';
  if (task.status === 'completed') return 'bg-emerald-100 text-emerald-800';
  if (task.status === 'error') return 'bg-rose-100 text-rose-800';
  return 'bg-stone-100 text-stone-600';
};

const statusLabel = (task: BackgroundTaskItem) => {
  if (task.status === 'running') return `${task.progress}%`;
  if (task.status === 'ready_for_review') return 'Revisar';
  if (task.status === 'completed') return 'Listo';
  if (task.status === 'error') return 'Error';
  return 'Detenido';
};

/**
 * Bandeja flotante global de procesos en segundo plano y borradores persistentes.
 * Se oculta automáticamente en la página dedicada del mismo proceso para evitar superposiciones.
 */
export const BackgroundTasksDock: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const confirm = useConfirm();
  const {
    tasks,
    catalogImportDraft,
    setCatalogImportDraft,
    userImportDraft,
    setUserImportDraft,
    cancelTask,
    dismissTask,
    clearFinishedTasks,
  } = useBackgroundTasks();

  const [manualOpen, setManualOpen] = useState<boolean | null>(null);

  const onCatalogImportPage = pathname.startsWith('/admin/catalogo/importar');
  const onUsersImportPage = pathname.startsWith('/admin/usuarios/importar');

  const visibleTasks = tasks.filter((t) => !(onCatalogImportPage && t.kind === 'pdf_scan'));
  const showCatalogDraft = Boolean(
    !onCatalogImportPage && catalogImportDraft && catalogImportDraft.rows.length > 0
  );
  const showUserDraft = Boolean(
    !onUsersImportPage && userImportDraft && userImportDraft.rows.length > 0
  );
  const totalItems = visibleTasks.length + (showCatalogDraft ? 1 : 0) + (showUserDraft ? 1 : 0);

  if (totalItems === 0) return null;

  const runningCount = visibleTasks.filter((t) => t.status === 'running').length;
  const firstRunning = visibleTasks.find((t) => t.status === 'running');
  const hasVisibleRunning = runningCount > 0;
  // Solo se despliega solo mientras corre una tarea activa; al terminar se minimiza para no tapar filas
  const collapsed = manualOpen === null ? !hasVisibleRunning : !manualOpen;

  const handleOpenTask = (task: BackgroundTaskItem) => {
    if (task.kind === 'pdf_scan') {
      navigate('/admin/catalogo/importar?modo=pdf');
      return;
    }
    navigate(task.routeTarget);
  };

  const handleDiscardCatalog = async () => {
    const ok = await confirm({
      title: '¿Descartar borrador Excel de catálogo?',
      message: 'Se borrará la vista previa guardada en este navegador.',
      confirmText: 'Sí, descartar',
      tone: 'danger',
    });
    if (ok) setCatalogImportDraft(null);
  };

  const handleDiscardUsers = async () => {
    const ok = await confirm({
      title: '¿Descartar borrador de integrantes?',
      message: 'Se borrará la vista previa guardada en este navegador.',
      confirmText: 'Sí, descartar',
      tone: 'danger',
    });
    if (ok) setUserImportDraft(null);
  };

  if (collapsed) {
    return (
      <div className="fixed bottom-3 left-3 z-[115] flex max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full border border-stone-200 bg-white/95 pl-3 pr-1.5 py-1.5 text-[11px] font-bold text-stone-900 shadow-lg backdrop-blur">
        <button
          type="button"
          onClick={() => setManualOpen(true)}
          className="flex items-center gap-1.5 truncate cursor-pointer hover:text-brand-apricot"
        >
          {hasVisibleRunning ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-apricot shrink-0" />
          ) : (
            <ScanSearch className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
          )}
          <span className="truncate">
            {firstRunning
              ? `${firstRunning.progress}% · ${firstRunning.title}`
              : `Procesos (${totalItems})`}
          </span>
          <ChevronUp className="h-3 w-3 text-stone-400 shrink-0" />
        </button>
        {!hasVisibleRunning && !showCatalogDraft && !showUserDraft && (
          <button
            type="button"
            onClick={clearFinishedTasks}
            aria-label="Cerrar historial de procesos finalizados"
            title="Limpiar procesos finalizados"
            className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  }

  return (
    <aside
      aria-label="Centro de procesos en segundo plano"
      className="fixed bottom-4 left-4 z-[115] w-[min(92vw,375px)] overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          {hasVisibleRunning ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand-apricot shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          )}
          <span className="text-xs font-bold text-stone-900">
            Centro de Procesos {runningCount > 0 ? `(${runningCount} activo)` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {visibleTasks.some((t) => t.status !== 'running') && (
            <button
              type="button"
              onClick={clearFinishedTasks}
              className="rounded-lg px-2 py-1 text-[10px] font-semibold text-stone-500 hover:bg-stone-200 cursor-pointer"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={() => setManualOpen(false)}
            aria-label="Minimizar bandeja de procesos"
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-200 cursor-pointer"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-72 divide-y divide-stone-100 overflow-y-auto">
        {visibleTasks.map((task) => (
          <div key={task.id} className="space-y-1.5 p-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {task.status === 'error' && <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />}
                  <p className="truncate font-bold text-stone-900">{task.title}</p>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] text-stone-500">{task.subtitle}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadge(task)}`}>
                {statusLabel(task)}
              </span>
            </div>

            {task.status === 'running' && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full bg-brand-apricot transition-all duration-300"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-1.5 pt-0.5">
              {(task.kind === 'pdf_scan' || task.status !== 'running') && (
                <button
                  type="button"
                  onClick={() => handleOpenTask(task)}
                  className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-stone-800 cursor-pointer"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>{task.kind === 'pdf_scan' ? 'Abrir Escáner' : 'Ver módulo'}</span>
                </button>
              )}
              {task.status === 'running' && task.canCancel && (
                <button
                  type="button"
                  onClick={() => cancelTask(task.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                >
                  <Square className="h-2.5 w-2.5" /> Detener
                </button>
              )}
              {task.status !== 'running' && (
                <button
                  type="button"
                  onClick={() => dismissTask(task.id)}
                  aria-label="Ocultar proceso"
                  className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        ))}

        {showCatalogDraft && catalogImportDraft && (
          <div className="flex items-center justify-between gap-2 p-3 text-xs">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-bold text-stone-900 truncate">
                <FileSpreadsheet className="h-3.5 w-3.5 text-brand-apricot shrink-0" />
                <span>Excel Catálogo guardado</span>
              </p>
              <p className="truncate text-[11px] text-stone-500">
                {catalogImportDraft.fileName} · {catalogImportDraft.rows.length} filas
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/admin/catalogo/importar?modo=excel')}
                className="rounded-lg bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
              >
                Reabrir
              </button>
              <button
                type="button"
                onClick={() => void handleDiscardCatalog()}
                aria-label="Descartar borrador Excel"
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {showUserDraft && userImportDraft && (
          <div className="flex items-center justify-between gap-2 p-3 text-xs">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-bold text-stone-900 truncate">
                <FileSpreadsheet className="h-3.5 w-3.5 text-brand-apricot shrink-0" />
                <span>Excel Integrantes guardado</span>
              </p>
              <p className="truncate text-[11px] text-stone-500">
                {userImportDraft.fileName} · {userImportDraft.rows.length} filas
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => navigate('/admin/usuarios/importar')}
                className="rounded-lg bg-stone-900 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
              >
                Reabrir
              </button>
              <button
                type="button"
                onClick={() => void handleDiscardUsers()}
                aria-label="Descartar borrador de usuarios"
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
