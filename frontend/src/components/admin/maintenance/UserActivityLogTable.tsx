import React from 'react';
import { AlertOctagon, Download, FileText, Globe, Trash2, UploadCloud } from 'lucide-react';

export interface ActivityLogEntry {
  id: number;
  sessionId: string;
  actorId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole: string;
  category: string;
  severity: string;
  route: string;
  actionName: string;
  detail?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

export interface TelemetrySummary {
  total24h: number;
  errors24h: number;
  uniqueSessions24h: number;
  downloads24h: number;
  invoices24h: number;
  publications24h: number;
}

interface Props {
  logs: ActivityLogEntry[];
  summary: TelemetrySummary | null;
  loading: boolean;
  categoryFilter: string;
  setCategoryFilter: (v: string) => void;
  severityFilter: string;
  setSeverityFilter: (v: string) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  isDeveloper: boolean;
  onPurgeOld: () => void;
  onPurgeErrors: () => void;
}

const CAT_BADGE: Record<string, { label: string; cls: string }> = {
  navigation: { label: 'Navegación', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
  invoice: { label: 'Factura', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  download: { label: 'Descarga', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  publish: { label: 'Publicación', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  js_error: { label: 'Error JS', cls: 'bg-rose-50 text-rose-800 border-rose-200' },
  api_error: { label: 'Error API', cls: 'bg-red-50 text-red-800 border-red-200' },
  maintenance: { label: 'Mantenimiento', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  action: { label: 'Acción', cls: 'bg-stone-100 text-stone-700 border-stone-200' },
};

/** Monitor de navegación, acciones clave y errores JS/API de usuarios en flujo real. */
export const UserActivityLogTable: React.FC<Props> = ({
  logs,
  summary,
  loading,
  categoryFilter,
  setCategoryFilter,
  severityFilter,
  setSeverityFilter,
  searchQuery,
  setSearchQuery,
  isDeveloper,
  onPurgeOld,
  onPurgeErrors,
}) => (
  <div className="space-y-4">
    {summary && (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <span className="text-[10px] font-bold uppercase text-stone-400">Eventos (24h)</span>
          <p className="mt-1 text-lg font-bold text-stone-900">{summary.total24h}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5">
          <span className="text-[10px] font-bold uppercase text-rose-700">Errores JS/API</span>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-rose-800">
            <AlertOctagon className="w-4 h-4" />
            {summary.errors24h}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <span className="text-[10px] font-bold uppercase text-stone-400">Sesiones (24h)</span>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-stone-900">
            <Globe className="w-4 h-4 text-sky-600" />
            {summary.uniqueSessions24h}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <span className="text-[10px] font-bold uppercase text-stone-400">Facturas / Pedidos</span>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-emerald-700">
            <FileText className="w-4 h-4" />
            {summary.invoices24h}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <span className="text-[10px] font-bold uppercase text-stone-400">Descargas</span>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-sky-700">
            <Download className="w-4 h-4" />
            {summary.downloads24h}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <span className="text-[10px] font-bold uppercase text-stone-400">Publicaciones</span>
          <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-indigo-700">
            <UploadCloud className="w-4 h-4" />
            {summary.publications24h}
          </p>
        </div>
      </div>
    )}

    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar categoría de actividad"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700"
          >
            <option value="">Todas las categorías</option>
            <option value="js_error">Solo Errores JS</option>
            <option value="api_error">Solo Errores API</option>
            <option value="invoice">Facturas & Pedidos</option>
            <option value="download">Descargas (Excel/CSV)</option>
            <option value="publish">Publicaciones CMS/Catálogo</option>
            <option value="navigation">Navegación de Rutas</option>
            <option value="maintenance">Mantenimiento</option>
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filtrar severidad"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700"
          >
            <option value="">Toda severidad</option>
            <option value="error">Errores</option>
            <option value="warning">Advertencias</option>
            <option value="info">Informativos</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Buscar usuario, correo, ruta o error..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 sm:w-72 rounded-xl border border-stone-200 bg-stone-50/80 px-3 py-1.5 text-xs"
          />
          {isDeveloper && (
            <>
              <button
                type="button"
                onClick={onPurgeErrors}
                title="Elimina registros técnicos de errores JS/API ya atendidos sin afectar la auditoría oficial"
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Limpiar errores
              </button>
              <button
                type="button"
                onClick={onPurgeOld}
                title="Elimina registros técnicos de telemetría con más de 30 días"
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Purgar &gt;30d
              </button>
            </>
          )}
        </div>
      </div>

      <div className="overflow-x-auto max-h-[460px]">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-stone-50 text-[10px] uppercase font-bold text-stone-500 border-b border-stone-200">
            <tr>
              <th className="px-4 py-2.5">Fecha</th>
              <th className="px-4 py-2.5">Quién</th>
              <th className="px-4 py-2.5">Tipo</th>
              <th className="px-4 py-2.5">Ruta & Acción</th>
              <th className="px-4 py-2.5">Detalle / Error</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-stone-400">
                  Cargando actividad en vivo...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-stone-400">
                  Sin eventos registrados con estos filtros.
                </td>
              </tr>
            ) : (
              logs.map((item) => {
                const badge = CAT_BADGE[item.category] || CAT_BADGE.action;
                const isErr = item.severity === 'error' || item.severity === 'critical';
                return (
                  <tr key={item.id} className={isErr ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-stone-50/70'}>
                    <td className="px-4 py-2 whitespace-nowrap text-stone-500">
                      {new Date(item.createdAt).toLocaleString('es-CO')}
                    </td>
                    <td className="px-4 py-2">
                      <p className="font-semibold text-stone-900">
                        {item.actorName || 'Visitante Web'}
                      </p>
                      <p className="text-[10px] text-stone-500">
                        {item.actorRole}
                        {item.actorEmail ? ` · ${item.actorEmail}` : ` · ${item.sessionId}`}
                      </p>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <span className="block font-mono text-[11px] font-bold text-stone-800">{item.route}</span>
                      <span className="block font-mono text-[10px] text-stone-500">{item.actionName}</span>
                    </td>
                    <td className={`px-4 py-2 max-w-[340px] break-words text-[11px] ${isErr ? 'text-rose-800 font-medium' : 'text-stone-600'}`}>
                      {item.detail || '—'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
