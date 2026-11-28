import React from 'react';
import { ArrowLeft, FileSpreadsheet, HardDrive, ScanSearch } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdminNav } from '../../components/admin/AdminNav';
import { PdfScannerPanel } from '../../components/admin/catalog/PdfScannerPanel';
import { CatalogExcelImportPanel } from '../../components/admin/catalog/CatalogExcelImportPanel';
import { useConfig } from '../../context/ConfigContext';
import { useBackgroundTasks } from '../../hooks/useBackgroundTasks';
import { useQueryParamState } from '../../hooks/usePersistedState';
import { useToast } from '../../components/ui/ToastProvider';

/**
 * Página dedicada a carga masiva del catálogo:
 * - Pestaña 1: Escáner inteligente de Cartillas PDF con página completa y recorte manual.
 * - Pestaña 2: Carga por plantilla Excel (.xlsx) o CSV.
 * Ambos flujos guardan borradores persistentes en IndexedDB contra cortes de energía o recargas.
 */
export const AdminCatalogImportView: React.FC = () => {
  const navigate = useNavigate();
  const { bulkAddProducts } = useConfig();
  const { tasks, pdfDraftState, catalogImportDraft } = useBackgroundTasks();
  const { notify } = useToast();
  const [mode, setMode] = useQueryParamState<'pdf' | 'excel'>('modo', 'pdf');

  const isScanning = Boolean(
    pdfDraftState?.scanning || tasks.some((t) => t.kind === 'pdf_scan' && t.status === 'running')
  );
  const pdfCount = pdfDraftState?.drafts.length ?? 0;
  const excelCount = catalogImportDraft?.rows.length ?? 0;

  const handleBack = () => {
    if (isScanning) {
      notify('Para salir sin perder el análisis, usa el botón "Seguir en segundo plano".', 'info');
      return;
    }
    navigate('/admin/catalogo');
  };

  return (
    <div className="min-h-[85vh] bg-brand-cream animate-fadeIn">
      <AdminNav />

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <button
                type="button"
                onClick={handleBack}
                disabled={isScanning}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Volver al Catálogo & SKU
              </button>
              <h2 className="font-editorial text-2xl font-bold text-stone-900">
                Centro de Importación Masiva & Escáner PDF
              </h2>
              <p className="text-xs text-stone-500">
                Escanea cartillas completas, recorta manualmente cada producto desde su página o sube Excel/CSV con autoguardado automático.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 self-start rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-[11px] font-semibold text-emerald-900 sm:self-center">
              <HardDrive className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Borrador persistente activo (IndexedDB)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-4">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => setMode('pdf')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                mode === 'pdf'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <ScanSearch className="h-4 w-4" />
              <span>Escáner Cartilla PDF</span>
              {pdfCount > 0 && (
                <span className="rounded-full bg-brand-apricot px-2 py-0.5 text-[10px] text-white">
                  {pdfCount}
                </span>
              )}
            </button>
            <button
              type="button"
              disabled={isScanning}
              onClick={() => setMode('excel')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                mode === 'excel'
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Plantilla Excel / CSV</span>
              {excelCount > 0 && (
                <span className="rounded-full bg-brand-apricot px-2 py-0.5 text-[10px] text-white">
                  {excelCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs">
          {mode === 'pdf' ? (
            <PdfScannerPanel />
          ) : (
            <CatalogExcelImportPanel
              onConfirmImport={(items) => {
                void bulkAddProducts(items);
                navigate('/admin/catalogo');
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
