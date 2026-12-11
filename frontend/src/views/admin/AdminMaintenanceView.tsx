import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Database, HardDrive, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { AdminNav } from '../../components/admin/AdminNav';
import {
  MaintenanceSwitchCard,
  type MaintenanceStatusData,
} from '../../components/admin/maintenance/MaintenanceSwitchCard';
import {
  AuditTrailTable,
  type AuditLogEntry,
} from '../../components/admin/maintenance/AuditTrailTable';
import {
  UserActivityLogTable,
  type ActivityLogEntry,
  type TelemetrySummary,
} from '../../components/admin/maintenance/UserActivityLogTable';
import { useAuth } from '../../context/AuthContext';
import { useConfig } from '../../context/ConfigContext';
import { useToast } from '../../components/ui/ToastProvider';
import { api } from '../../services/api';
import { dispatchMaintenanceSignal } from '../../utils/telemetryTracker';

export const AdminMaintenanceView: React.FC = () => {
  const { role } = useAuth();
  const { expireDueCampaigns } = useConfig();
  const { notify } = useToast();
  const isDeveloper = role === 'SUPER_ADMIN';

  const [activeTab, setActiveTab] = useState<'audit' | 'activity'>('audit');
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof api.getMaintenanceSummary>> | null>(null);
  const [maintStatus, setMaintStatus] = useState<MaintenanceStatusData | null>(null);
  const [savingMaint, setSavingMaint] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditSearch, setAuditSearch] = useState('');

  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [activitySummary, setActivitySummary] = useState<TelemetrySummary | null>(null);
  const [catFilter, setCatFilter] = useState('');
  const [sevFilter, setSevFilter] = useState('');
  const [actSearch, setActSearch] = useState('');

  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    try {
      const [s, m, a, t] = await Promise.all([
        api.getMaintenanceSummary(),
        api.getMaintenanceStatus(),
        api.getAuditLogs(1, 60, auditSearch),
        api.getTelemetryLogs({
          page: 1,
          pageSize: 80,
          category: catFilter,
          severity: sevFilter,
          q: actSearch,
        }),
      ]);
      setSummary(s);
      if (m) setMaintStatus(m);
      setAuditLogs((a.data || []) as AuditLogEntry[]);
      setActivityLogs((t.data || []) as ActivityLogEntry[]);
      setActivitySummary(t.summary || null);
    } catch {
      notify('No se pudo consultar el diagnóstico técnico del servidor.', 'error');
    } finally {
      setLoading(false);
    }
  }, [actSearch, auditSearch, catFilter, notify, sevFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAll]);

  const handleToggleMaintenance = async (
    active: boolean,
    message: string,
    estimatedReturnAt: string | null
  ) => {
    setSavingMaint(true);
    try {
      const updated = await api.toggleMaintenance({ active, message, estimatedReturnAt });
      setMaintStatus(updated);
      dispatchMaintenanceSignal(updated);
      notify(
        updated.active
          ? 'Modo mantenimiento activado. Solo tú conservas acceso total.'
          : 'Sitio web reactivado para todos los usuarios.',
        updated.active ? 'info' : 'success'
      );
      void loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo cambiar el estado de mantenimiento.', 'error');
    } finally {
      setSavingMaint(false);
    }
  };

  const handlePurgeOldTelemetry = async () => {
    try {
      const res = await api.purgeTelemetryLogs(30);
      notify(`Telemetría depurada: ${res.deleted} registros anteriores a ${res.daysOlderThan} días eliminados.`, 'info');
      void loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo purgar la telemetría.', 'error');
    }
  };

  const handlePurgeErrors = async () => {
    try {
      const res = await api.purgeTelemetryErrors();
      notify(`Errores técnicos depurados: ${res.deleted} registros eliminados de la bitácora operativa.`, 'success');
      void loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudieron limpiar los errores técnicos.', 'error');
    }
  };

  return (
    <div className="bg-brand-cream min-h-[85vh] animate-fadeIn">
      <AdminNav />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest uppercase text-orange-600 block">
              Soporte & Ingeniería del Sistema
            </span>
            <h2 className="font-editorial text-2xl font-bold text-stone-900">
              Centro de Mantenimiento, Auditoría y Telemetría
            </h2>
            <p className="text-xs text-stone-500">
              Interruptor de ventana de mantenimiento, auditoría con usuario responsable y log global de flujos y errores.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void expireDueCampaigns().then(loadAll)}
              className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Cerrar campañas vencidas
            </button>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 text-xs font-semibold hover:bg-stone-50 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5" /> Actualizar
            </button>
          </div>
        </div>

        <MaintenanceSwitchCard
          key={maintStatus ? `${maintStatus.active}-${maintStatus.updatedAt}` : 'init'}
          status={maintStatus}
          isDeveloper={isDeveloper}
          saving={savingMaint}
          onToggle={handleToggleMaintenance}
        />

        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <span className="text-[10px] font-bold uppercase text-stone-400">Base de Datos</span>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                <Database className="w-4 h-4" />
                {summary.databaseConnected ? 'MySQL Conectado' : 'Sin conexión'}
              </p>
              <span className="text-[10px] text-stone-500">Entorno: {summary.environment}</span>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <span className="text-[10px] font-bold uppercase text-stone-400">Catálogo / Alertas</span>
              <p className="mt-1 text-lg font-bold text-stone-900">
                {summary.metrics.activeProducts} / {summary.metrics.totalProducts} activos
              </p>
              <span className="text-[10px] text-amber-700">
                {summary.metrics.outOfStock} agotados · {summary.metrics.lowStock} stock bajo
              </span>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <span className="text-[10px] font-bold uppercase text-stone-400">Campañas y Zonas</span>
              <p className="mt-1 text-lg font-bold text-stone-900">
                {summary.metrics.activeCampaigns} camp. · {summary.metrics.activeZones} zonas
              </p>
              <span className="text-[10px] text-stone-500">{summary.metrics.totalUsers} usuarios activos</span>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-4">
              <span className="text-[10px] font-bold uppercase text-stone-400">Respaldos en Disco</span>
              <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-stone-900">
                <HardDrive className="w-4 h-4 text-orange-600" />
                {summary.backups.length} recientes
              </p>
              <span className="text-[10px] text-stone-500 truncate block">
                {summary.backups[0]?.name || 'Pendiente primer backup'}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold border cursor-pointer transition-colors ${
              activeTab === 'audit'
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
          >
            Auditoría Oficial con Quién ({auditLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold border cursor-pointer transition-colors ${
              activeTab === 'activity'
                ? 'bg-orange-600 text-white border-orange-600'
                : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
            }`}
          >
            Actividad, Navegación y Errores ({activityLogs.length}
            {activitySummary?.errors24h ? ` · ${activitySummary.errors24h} errores` : ''})
          </button>
        </div>

        {activeTab === 'audit' ? (
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-600" />
                <h3 className="font-editorial text-base font-bold text-stone-900">
                  Bitácora de Auditoría ({auditLogs.length})
                </h3>
              </div>
              <div className="relative w-full sm:w-80">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filtrar quién, correo, acción o entidad..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 text-xs bg-stone-50/70"
                />
              </div>
            </div>
            <AuditTrailTable logs={auditLogs} loading={loading} />
          </div>
        ) : (
          <UserActivityLogTable
            logs={activityLogs}
            summary={activitySummary}
            loading={loading}
            categoryFilter={catFilter}
            setCategoryFilter={setCatFilter}
            severityFilter={sevFilter}
            setSeverityFilter={setSevFilter}
            searchQuery={actSearch}
            setSearchQuery={setActSearch}
            isDeveloper={isDeveloper}
            onPurgeOld={() => void handlePurgeOldTelemetry()}
            onPurgeErrors={() => void handlePurgeErrors()}
          />
        )}
      </div>
    </div>
  );
};
