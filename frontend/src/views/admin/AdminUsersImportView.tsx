import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Trash2,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AdminNav } from '../../components/admin/AdminNav';
import { useConfig } from '../../context/ConfigContext';
import { useBackgroundTasks } from '../../hooks/useBackgroundTasks';
import { useConfirm } from '../../components/ui/ConfirmProvider';
import { downloadUserCsvTemplate, parseUserCsv } from '../../utils/userCsv';
import { downloadUserExcelWorkbook, parseUserWorkbook } from '../../utils/userXlsx';
import type { AppUser } from '../../types';

/**
 * Página dedicada a la carga masiva de integrantes de la red (Excel / CSV)
 * con borrador persistente en IndexedDB y validación anti-duplicados previa al servidor.
 */
export const AdminUsersImportView: React.FC = () => {
  const navigate = useNavigate();
  const { users, bulkAddUsers } = useConfig();
  const { userImportDraft, setUserImportDraft } = useBackgroundTasks();
  const confirm = useConfirm();
  const [isProcessing, setIsProcessing] = useState(false);

  const rows = useMemo(() => userImportDraft?.rows ?? [], [userImportDraft]);
  const fileName = userImportDraft?.fileName || '';
  const errorMsg = userImportDraft?.errorMsg || '';

  const validUsers = useMemo(
    () => rows.map((r) => r.user).filter((u): u is AppUser => Boolean(u)),
    [rows]
  );
  const errorCount = rows.length - validUsers.length;

  const processFile = async (file: File) => {
    setUserImportDraft({ fileName: file.name, errorMsg: '', rows: [] });
    setIsProcessing(true);
    try {
      if (/\.(xlsx|xlsm)$/i.test(file.name)) {
        const parsed = await parseUserWorkbook(file, users);
        setUserImportDraft({
          fileName: file.name,
          errorMsg: parsed.length === 0 ? 'El archivo Excel no contiene filas de datos.' : '',
          rows: parsed,
        });
        return;
      }
      if (!/\.(csv|txt)$/i.test(file.name)) {
        setUserImportDraft({
          fileName: file.name,
          errorMsg: 'Selecciona un archivo Excel (.xlsx) o CSV (.csv, .txt).',
          rows: [],
        });
        return;
      }
      const text = await file.text();
      const parsed = parseUserCsv(text, users);
      setUserImportDraft({
        fileName: file.name,
        errorMsg: parsed.length === 0 ? 'El archivo no contiene registros válidos.' : '',
        rows: parsed,
      });
    } catch (err) {
      setUserImportDraft({
        fileName: file.name,
        errorMsg: err instanceof Error ? err.message : 'Error procesando el archivo.',
        rows: [],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDiscard = async () => {
    const ok = await confirm({
      title: '¿Descartar borrador de integrantes?',
      message: 'Se borrará la vista previa almacenada en este navegador.',
      confirmText: 'Sí, descartar',
      tone: 'danger',
    });
    if (ok) setUserImportDraft(null);
  };

  const handleConfirm = () => {
    if (validUsers.length === 0) return;
    void bulkAddUsers(validUsers);
    setUserImportDraft(null);
    navigate('/admin/usuarios');
  };

  return (
    <div className="min-h-[85vh] bg-brand-cream animate-fadeIn">
      <AdminNav />

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate('/admin/usuarios')}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Volver a Equipo & Roles
            </button>
            <h2 className="flex items-center gap-2 font-editorial text-2xl font-bold text-stone-900">
              <Users className="h-6 w-6 text-brand-apricot" />
              <span>Carga Masiva de Integrantes de la Red</span>
            </h2>
            <p className="text-xs text-stone-500">
              Valida correos duplicados y roles antes de crear cuentas, con autoguardado local resistente a recargas.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 self-start rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-[11px] font-semibold text-emerald-900 sm:self-center">
            <HardDrive className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Borrador persistente activo</span>
          </div>
        </div>

        <div className="rounded-3xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 p-4">
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="h-5 w-5 text-orange-600 shrink-0" />
              <div>
                <span className="font-bold text-stone-800 block">Plantilla Oficial con Validación de Roles</span>
                <span className="text-[11px] text-stone-500">
                  Incluye desplegables de líderes activos y formato exacto para evitar errores.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void downloadUserExcelWorkbook(users)}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-orange-700"
              >
                <Download className="h-3.5 w-3.5" /> Descargar Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => downloadUserCsvTemplate(users)}
                className="flex cursor-pointer items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <FileText className="h-3.5 w-3.5 text-stone-500" /> CSV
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
            className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/50 p-8 text-center transition-colors hover:border-brand-apricot"
          >
            <UploadCloud className="mb-2 h-9 w-9 text-stone-400" />
            <span className="font-bold text-stone-800">
              {fileName || 'Arrastra tu Excel (.xlsx) o CSV aquí o haz clic para examinar'}
            </span>
            <span className="mt-1 text-[11px] text-stone-500">
              Compatible con Microsoft Excel (.xlsx), Google Sheets y .csv · Autoguardado automático
            </span>
            <input
              type="file"
              accept=".xlsx,.xlsm,.csv,.txt"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void processFile(f);
              }}
              className="hidden"
            />
          </label>

          {isProcessing && <p className="py-2 text-center text-stone-500">Procesando archivo...</p>}

          {errorMsg && (
            <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-stone-700">
                <span>Vista Previa ({rows.length} personas detectadas)</span>
                <span className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {validUsers.length} válidos
                  </span>
                  {errorCount > 0 && (
                    <span className="flex items-center gap-1 text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5" /> {errorCount} con error
                    </span>
                  )}
                </span>
              </div>

              <div className="max-h-[45vh] divide-y divide-stone-100 overflow-y-auto rounded-2xl border border-stone-200">
                {rows.map((row) => (
                  <div
                    key={row.rowNumber}
                    className={`flex items-center justify-between gap-2 p-3 ${
                      row.error ? 'bg-rose-50/50' : 'bg-white hover:bg-stone-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-stone-900">
                        {row.raw.nombre || <span className="italic text-stone-400">Sin nombre</span>}
                      </div>
                      <div className="truncate text-[11px] text-stone-500">
                        {row.raw.email} · {row.raw.rol || 'CONSULTORA'} · {row.raw.zona || 'Zona General'}
                      </div>
                    </div>
                    {row.error ? (
                      <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-rose-600">
                        <AlertCircle className="h-3.5 w-3.5" /> {row.error}
                      </span>
                    ) : (
                      <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Válido
                      </span>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => void handleDiscard()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Descartar borrador
                </button>
                <button
                  type="button"
                  disabled={validUsers.length === 0}
                  onClick={handleConfirm}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-stone-800 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirmar Carga ({validUsers.length} integrantes)</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
