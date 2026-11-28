import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  RefreshCw,
  Table2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import type { Product } from '../../../types';
import { parseCatalogCsv } from '../../../utils/catalogCsv';
import { downloadCsvTemplate } from '../../../utils/catalogTemplate';
import { downloadExcelWorkbook, parseCatalogWorkbook } from '../../../utils/catalogXlsx';
import { useConfig } from '../../../context/ConfigContext';
import { useBackgroundTasks } from '../../../hooks/useBackgroundTasks';
import { useConfirm } from '../../ui/ConfirmProvider';

interface CatalogExcelImportPanelProps {
  onConfirmImport: (products: Product[]) => void;
}

/**
 * Flujo de importación masiva de catálogo vía Excel (.xlsx) o CSV con borrador
 * persistido en IndexedDB para resistir recargas y cortes de energía.
 */
export const CatalogExcelImportPanel: React.FC<CatalogExcelImportPanelProps> = ({
  onConfirmImport,
}) => {
  const { products: existingCatalog } = useConfig();
  const { catalogImportDraft, setCatalogImportDraft } = useBackgroundTasks();
  const confirm = useConfirm();
  const [includeExistingUpdates, setIncludeExistingUpdates] = useState(true);

  const existingBySku = useMemo(
    () => new Map(existingCatalog.map((p) => [p.code.trim().toUpperCase(), p])),
    [existingCatalog]
  );

  const rows = useMemo(() => catalogImportDraft?.rows ?? [], [catalogImportDraft]);
  const fileName = catalogImportDraft?.fileName || '';
  const errorMsg = catalogImportDraft?.errorMsg || '';

  const validProducts = useMemo(
    () => rows.map((row) => row.product).filter((p): p is Product => Boolean(p)),
    [rows]
  );
  const newValidProducts = useMemo(
    () => validProducts.filter((p) => !existingBySku.has(p.code.trim().toUpperCase())),
    [validProducts, existingBySku]
  );
  const existingValidProducts = useMemo(
    () => validProducts.filter((p) => existingBySku.has(p.code.trim().toUpperCase())),
    [validProducts, existingBySku]
  );
  const productsToImport = includeExistingUpdates ? validProducts : newValidProducts;
  const errorCount = rows.length - validProducts.length;

  const processFile = async (file: File) => {
    setCatalogImportDraft({ fileName: file.name, errorMsg: '', rows: [] });

    if (/\.(xlsx|xlsm)$/i.test(file.name)) {
      try {
        const parsed = await parseCatalogWorkbook(file);
        setCatalogImportDraft({ fileName: file.name, errorMsg: '', rows: parsed });
      } catch (error) {
        setCatalogImportDraft({
          fileName: file.name,
          errorMsg:
            error instanceof Error
              ? error.message
              : 'No se pudo leer el Excel. Verifica que sea un .xlsx válido.',
          rows: [],
        });
      }
      return;
    }

    if (!/\.(csv|txt)$/i.test(file.name)) {
      setCatalogImportDraft({
        fileName: file.name,
        errorMsg: 'Usa un archivo .xlsx, .csv o .txt. También puedes descargar la plantilla oficial.',
        rows: [],
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        setCatalogImportDraft({ fileName: file.name, errorMsg: '', rows: parseCatalogCsv(text) });
      } catch (error) {
        setCatalogImportDraft({
          fileName: file.name,
          errorMsg: error instanceof Error ? error.message : 'No se pudo leer el archivo.',
          rows: [],
        });
      }
    };
    reader.onerror = () =>
      setCatalogImportDraft({
        fileName: file.name,
        errorMsg: 'No se pudo leer el archivo. Inténtalo de nuevo.',
        rows: [],
      });
    reader.readAsText(file, 'UTF-8');
  };

  const handleDiscard = async () => {
    const ok = await confirm({
      title: '¿Descartar borrador Excel / CSV?',
      message: 'Se eliminará la vista previa guardada en este navegador. Tendrás que volver a subir el archivo.',
      confirmText: 'Sí, descartar',
      tone: 'danger',
    });
    if (ok) setCatalogImportDraft(null);
  };

  const handleConfirm = () => {
    if (productsToImport.length === 0) return;
    onConfirmImport(productsToImport);
    setCatalogImportDraft(null);
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-brand-apricot/25 bg-brand-apricot-soft/50 p-4 flex flex-col justify-between">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-brand-apricot" />
              <strong className="text-stone-900">Plantilla Excel oficial (.xlsx)</strong>
            </div>
            <p className="mb-3 text-[11px] text-stone-600">
              27 columnas con soporte de imágenes pegadas o URL y guía completa de campaña.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void downloadExcelWorkbook()}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-apricot px-3 py-2 font-semibold text-white shadow-xs hover:bg-brand-apricot-dark"
          >
            <Download className="h-3.5 w-3.5" /> Descargar Excel (.xlsx)
          </button>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 flex flex-col justify-between">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <FileText className="h-5 w-5 text-stone-600" />
              <strong className="text-stone-900">Versión ligera CSV UTF-8</strong>
            </div>
            <p className="mb-3 text-[11px] text-stone-600">
              Compatible con Google Sheets y Excel en español conservando tildes y eñes.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadCsvTemplate}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-700 hover:bg-stone-100"
          >
            <Download className="h-3.5 w-3.5" /> Descargar CSV
          </button>
        </div>
      </div>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) void processFile(f);
        }}
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/60 p-7 transition-colors hover:border-brand-apricot"
      >
        <UploadCloud className="h-9 w-9 text-stone-400" />
        <span className="font-semibold text-stone-800">
          {fileName || 'Arrastra tu archivo Excel (.xlsx) o CSV aquí, o haz clic para seleccionarlo'}
        </span>
        <span className="text-[11px] text-stone-500">
          Tu vista previa queda guardada automáticamente en este equipo incluso si recargas la página.
        </span>
        <input
          type="file"
          accept=".xlsx,.xlsm,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void processFile(f);
          }}
          className="hidden"
        />
      </label>

      {errorMsg && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> {newValidProducts.length} {newValidProducts.length === 1 ? 'nuevo' : 'nuevos'}
              </span>
              {existingValidProducts.length > 0 && (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 font-semibold text-sky-800">
                    <RefreshCw className="h-3.5 w-3.5" /> {existingValidProducts.length} ya en catálogo
                  </span>
                  <label className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 font-semibold text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeExistingUpdates}
                      onChange={(e) => setIncludeExistingUpdates(e.target.checked)}
                      className="rounded border-stone-300 text-orange-600"
                    />
                    <span>Actualizar SKUs existentes</span>
                  </label>
                </>
              )}
              {errorCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700">
                  <AlertCircle className="h-4 w-4" /> {errorCount} con error
                </span>
              )}
            </div>
            {catalogImportDraft?.updatedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-medium text-emerald-800">
                <HardDrive className="h-3.5 w-3.5" /> Borrador guardado automáticamente
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200">
            <div className="flex items-center gap-1.5 border-b border-stone-200 bg-stone-50 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-stone-500">
              <Table2 className="h-3.5 w-3.5" /> Vista previa ({rows.length} filas)
            </div>
            <div className="max-h-[45vh] overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-white text-[10px] font-semibold uppercase text-stone-400">
                  <tr>
                    <th className="px-3 py-2">Fila</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Imagen</th>
                    <th className="px-3 py-2">Producto</th>
                    <th className="px-3 py-2">Categoría</th>
                    <th className="px-3 py-2 text-right">Precio</th>
                    <th className="px-3 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rows.slice(0, 100).map((row) => (
                    <tr key={row.rowNumber} className={row.error ? 'bg-rose-50/40' : ''}>
                      <td className="px-3 py-1.5 text-stone-400">{row.rowNumber}</td>
                      <td className="px-3 py-1.5 font-mono text-stone-700">{row.product?.code || row.rawPreview?.code || '—'}</td>
                      <td className="px-3 py-1.5">
                        {row.product?.image ? (
                          <img src={row.product.image} alt="" className="h-8 w-8 rounded-md border border-stone-200 object-cover" />
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </td>
                      <td className="max-w-[260px] truncate px-3 py-1.5 text-stone-800">{row.product?.name || row.rawPreview?.name || '—'}</td>
                      <td className="px-3 py-1.5 text-stone-500">{row.product?.categoryLabel || row.rawPreview?.category || '—'}</td>
                      <td className="px-3 py-1.5 text-right text-stone-700">
                        {row.product ? `$${row.product.price.toLocaleString('es-CO')}` : row.rawPreview?.priceText || '—'}
                      </td>
                      <td className="px-3 py-1.5">
                        {row.product ? (
                          (() => {
                            const existing = existingBySku.get(row.product.code.trim().toUpperCase());
                            if (existing) {
                              return (
                                <span
                                  title={`En catálogo: "${existing.name}" ($${existing.price.toLocaleString('es-CO')})`}
                                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                    includeExistingUpdates
                                      ? 'border-sky-200 bg-sky-50 text-sky-800'
                                      : 'border-stone-200 bg-stone-100 text-stone-500'
                                  }`}
                                >
                                  {includeExistingUpdates ? 'Actualizará existente' : 'Omitido (ya existe)'}
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                Nuevo
                              </span>
                            );
                          })()
                        ) : (
                          <span className="font-semibold text-rose-600">{row.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleDiscard()}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Descartar borrador
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={productsToImport.length === 0}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-brand-espresso px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-stone-800 disabled:opacity-50"
            >
              <UploadCloud className="h-4 w-4" />
              <span>
                Importar {productsToImport.length} referencias ({newValidProducts.length} nuevas
                {includeExistingUpdates && existingValidProducts.length > 0
                  ? ` · ${existingValidProducts.length} actualizaciones`
                  : ''}
                )
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
