import React from 'react';
import { ShieldCheck, UserCheck } from 'lucide-react';

export interface AuditLogEntry {
  id: number | string;
  actorId?: string | null;
  actorName: string;
  actorEmail?: string | null;
  actorRole: string;
  action: string;
  entity: string;
  entityId?: string | null;
  detailsJson?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

interface Props {
  logs: AuditLogEntry[];
  loading: boolean;
}

const ROLE_BADGE_CLS: Record<string, string> = {
  Desarrollador: 'bg-stone-900 text-amber-300 border-stone-800',
  Directora: 'bg-orange-50 text-orange-800 border-orange-200',
  Asistente: 'bg-sky-50 text-sky-800 border-sky-200',
  'Líder de Zona': 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Consultora: 'bg-amber-50 text-amber-800 border-amber-200',
};

/** Tabla de auditoría formal con identidad enriquecida ("Quién") y referencia. */
export const AuditTrailTable: React.FC<Props> = ({ logs, loading }) => (
  <div className="overflow-x-auto max-h-[420px]">
    <table className="w-full text-left text-xs">
      <thead className="sticky top-0 bg-stone-50 text-[10px] uppercase font-bold text-stone-500 border-b border-stone-200">
        <tr>
          <th className="px-4 py-2.5">Fecha</th>
          <th className="px-4 py-2.5">Quién (Usuario y Rol)</th>
          <th className="px-4 py-2.5">Acción</th>
          <th className="px-4 py-2.5">Entidad</th>
          <th className="px-4 py-2.5">Referencia</th>
          <th className="px-4 py-2.5">IP</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-stone-100">
        {loading ? (
          <tr>
            <td colSpan={6} className="p-8 text-center text-stone-400">
              Cargando eventos de auditoría...
            </td>
          </tr>
        ) : logs.length === 0 ? (
          <tr>
            <td colSpan={6} className="p-8 text-center text-stone-400">
              Sin coincidencias para el filtro aplicado.
            </td>
          </tr>
        ) : (
          logs.map((row) => {
            const badgeCls =
              ROLE_BADGE_CLS[row.actorRole] || 'bg-stone-100 text-stone-600 border-stone-200';
            return (
              <tr key={row.id} className="hover:bg-stone-50/70">
                <td className="px-4 py-2.5 whitespace-nowrap text-stone-500">
                  {new Date(row.createdAt).toLocaleString('es-CO')}
                </td>
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-stone-900 truncate max-w-[190px]">
                        {row.actorName || 'Sistema Automático'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span
                          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[9px] font-bold ${badgeCls}`}
                        >
                          {row.actorRole === 'Desarrollador' && <ShieldCheck className="w-2.5 h-2.5" />}
                          {row.actorRole}
                        </span>
                        {row.actorEmail && (
                          <span className="text-[10px] text-stone-400 truncate max-w-[170px]">
                            {row.actorEmail}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-stone-900">
                  {row.action}
                </td>
                <td className="px-4 py-2.5 text-stone-600">{row.entity}</td>
                <td className="px-4 py-2.5 font-mono text-[10px] text-stone-500">
                  {row.entityId || '—'}
                </td>
                <td className="px-4 py-2.5 text-stone-400">{row.ipAddress || '—'}</td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  </div>
);
