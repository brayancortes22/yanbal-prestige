import React, { useState } from 'react';
import { CalendarClock, MapPin, Plus, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../ui/ToastProvider';
import { getMinLocalDateTime, isPastDateTime } from '../../../utils/dateValidation';
import type { CampaignItem, CoverageZoneItem } from '../../../types';

const inputClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 focus:border-orange-500 focus:outline-none';

export const AdminCampaignsZonesPanel: React.FC = () => {
  const { campaigns, saveCampaign, expireDueCampaigns, zones, saveZone, products } = useConfig();
  const { notify } = useToast();
  const minDateTime = getMinLocalDateTime();

  const [campForm, setCampForm] = useState<Partial<CampaignItem>>({
    code: '',
    name: '',
    description: '',
    startDate: minDateTime,
    endDate: '',
    isActive: true,
    autoDeactivateOnEnd: true,
  });
  const [campError, setCampError] = useState('');

  const [zoneForm, setZoneForm] = useState<Partial<CoverageZoneItem>>({
    name: '',
    city: 'Bogotá D.C.',
    department: 'Cundinamarca',
    order: 10,
    isActive: true,
  });
  const [zoneError, setZoneError] = useState('');

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCampError('');
    if (!campForm.code?.trim() || campForm.code.trim().length < 2 || !campForm.name?.trim() || campForm.name.trim().length < 3 || !campForm.endDate) {
      setCampError('Completa código (mín. 2), nombre (mín. 3) y fecha de cierre de la campaña.');
      return;
    }
    if (campForm.startDate && new Date(campForm.endDate) <= new Date(campForm.startDate)) {
      setCampError('La fecha de cierre debe ser posterior a la fecha de inicio.');
      return;
    }
    if (isPastDateTime(campForm.endDate)) {
      setCampError('No se puede crear ni activar una campaña con fecha de cierre en el pasado.');
      return;
    }
    const saved = await saveCampaign({
      ...campForm,
      code: campForm.code.trim().toUpperCase(),
      name: campForm.name.trim(),
      startDate: campForm.startDate || new Date().toISOString(),
      endDate: campForm.endDate.length === 16 ? `${campForm.endDate}:59` : campForm.endDate,
    });
    if (saved) {
      notify(`Campaña ${saved.code} guardada correctamente.`);
      setCampForm({
        code: '',
        name: '',
        description: '',
        startDate: minDateTime,
        endDate: '',
        isActive: true,
        autoDeactivateOnEnd: true,
      });
    }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setZoneError('');
    if (!zoneForm.name?.trim() || zoneForm.name.trim().length < 3 || !zoneForm.city?.trim() || zoneForm.city.trim().length < 2) {
      setZoneError('Ingresa el nombre de la zona (mín. 3 caracteres) y la ciudad.');
      return;
    }
    const saved = await saveZone({
      ...zoneForm,
      name: zoneForm.name.trim(),
      city: zoneForm.city.trim(),
      department: zoneForm.department?.trim() || 'Cundinamarca',
      order: Number(zoneForm.order) || 10,
      isActive: zoneForm.isActive ?? true,
    });
    if (saved) {
      notify(`Zona "${saved.name}" actualizada para asignación rotativa.`);
      setZoneForm({ name: '', city: 'Bogotá D.C.', department: 'Cundinamarca', order: 10, isActive: true });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-orange-600">
              Temporadas & Desactivación Automática
            </span>
            <h3 className="font-editorial text-lg font-bold text-stone-900 flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-orange-600" />
              <span>Campañas por Temporada</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void expireDueCampaigns()}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
            title="Pausar ahora productos temporales de campañas vencidas"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Verificar vencidas
          </button>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {campaigns.map((camp) => {
            const linkedCount = products.filter((p) => p.campaignId === camp.id && !p.isPermanent).length;
            return (
              <div
                key={camp.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-orange-700 bg-orange-100 px-1.5 py-0.5 rounded">
                      {camp.code}
                    </span>
                    <strong className="truncate text-stone-900">{camp.name}</strong>
                  </div>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    Cierra: {new Date(camp.endDate).toLocaleString('es-CO')} · {linkedCount} temporales
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      camp.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-200 text-stone-600'
                    }`}
                  >
                    {camp.isActive ? 'Activa' : 'Cerrada'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCampForm({
                        ...camp,
                        startDate: camp.startDate.slice(0, 16),
                        endDate: camp.endDate.slice(0, 16),
                      })
                    }
                    className="text-[10px] font-semibold text-orange-600 hover:underline cursor-pointer"
                  >
                    Editar
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSaveCampaign} className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5">
          <p className="text-[11px] font-bold text-stone-800">
            {campForm.id ? `Editar campaña ${campForm.code}` : 'Nueva campaña o temporada (Ej: Navidad C13)'}
          </p>
          {campError && (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{campError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Código (C13) *"
              value={campForm.code || ''}
              onChange={(e) => setCampForm({ ...campForm, code: e.target.value })}
              className={inputClass}
              maxLength={20}
            />
            <input
              type="text"
              placeholder="Nombre visible de temporada *"
              value={campForm.name || ''}
              onChange={(e) => setCampForm({ ...campForm, name: e.target.value })}
              className={`sm:col-span-2 ${inputClass}`}
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="text-[10px] font-semibold text-stone-600">
              Fecha/Hora de Cierre (no anterior a hoy) *
              <input
                type="datetime-local"
                min={minDateTime}
                value={(campForm.endDate || '').slice(0, 16)}
                onChange={(e) => {
                  setCampError('');
                  setCampForm({ ...campForm, endDate: e.target.value });
                }}
                className={`mt-1 ${inputClass}`}
              />
            </label>
            <div className="flex flex-col justify-end gap-1.5 pb-1">
              <label className="flex items-center gap-2 text-[11px] font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={campForm.autoDeactivateOnEnd ?? true}
                  onChange={(e) => setCampForm({ ...campForm, autoDeactivateOnEnd: e.target.checked })}
                  className="rounded text-orange-600"
                />
                <span>Pausar temporales al vencer</span>
              </label>
              <label className="flex items-center gap-2 text-[11px] font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={campForm.isActive ?? true}
                  onChange={(e) => setCampForm({ ...campForm, isActive: e.target.checked })}
                  className="rounded text-orange-600"
                />
                <span>Campaña activa</span>
              </label>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{campForm.id ? 'Actualizar campaña' : 'Crear campaña'}</span>
            </button>
            {campForm.id && (
              <button
                type="button"
                onClick={() =>
                  setCampForm({ code: '', name: '', description: '', startDate: minDateTime, endDate: '', isActive: true, autoDeactivateOnEnd: true })
                }
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-600 cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-4 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600">
            Asignación Rotativa de Pedidos Web
          </span>
          <h3 className="font-editorial text-lg font-bold text-stone-900 flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-amber-600" />
            <span>Zonas de Cobertura</span>
          </h3>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 px-3 py-2 text-xs"
            >
              <div>
                <strong className="text-stone-900">{zone.name}</strong>
                <p className="text-[10px] text-stone-500">
                  {zone.city} · {zone.department} · Turno #{zone.order}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoneForm(zone)}
                className="text-[10px] font-semibold text-orange-600 hover:underline cursor-pointer"
              >
                Editar
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleSaveZone} className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5">
          <p className="text-[11px] font-bold text-stone-800">
            {zoneForm.id ? `Editar zona "${zoneForm.name}"` : 'Agregar nueva zona de cobertura'}
          </p>
          {zoneError && (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{zoneError}</span>
            </div>
          )}
          <input
            type="text"
            placeholder="Nombre de la zona (Ej: Zona 14 - Cali Sur) *"
            value={zoneForm.name || ''}
            onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
            className={inputClass}
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Ciudad *"
              value={zoneForm.city || ''}
              onChange={(e) => setZoneForm({ ...zoneForm, city: e.target.value })}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Departamento"
              value={zoneForm.department || ''}
              onChange={(e) => setZoneForm({ ...zoneForm, department: e.target.value })}
              className={inputClass}
            />
            <input
              type="number"
              min={1}
              placeholder="Orden"
              value={zoneForm.order ?? 10}
              onChange={(e) => setZoneForm({ ...zoneForm, order: Number(e.target.value) || 10 })}
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-espresso px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{zoneForm.id ? 'Guardar cambios de zona' : 'Crear zona de cobertura'}</span>
          </button>
        </form>
      </section>
    </div>
  );
};
