import React, { useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, X } from 'lucide-react';
import { getMinLocalDateTime, isPastDateTime } from '../../../utils/dateValidation';
import type { CampaignItem } from '../../../types';

interface CampaignFormModalProps {
  initialCampaign: Partial<CampaignItem> | null;
  pausedSeasonalCount?: number;
  onClose: () => void;
  onSave: (campaign: Partial<CampaignItem>) => Promise<CampaignItem | null>;
}

const inputClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs text-stone-800 focus:border-orange-500 focus:outline-none';

export const CampaignFormModal: React.FC<CampaignFormModalProps> = ({
  initialCampaign,
  pausedSeasonalCount = 0,
  onClose,
  onSave,
}) => {
  const minDateTime = getMinLocalDateTime();
  const [form, setForm] = useState<Partial<CampaignItem>>(() =>
    initialCampaign
      ? {
          ...initialCampaign,
          startDate: initialCampaign.startDate ? initialCampaign.startDate.slice(0, 16) : minDateTime,
          endDate: initialCampaign.endDate ? initialCampaign.endDate.slice(0, 16) : '',
          reactivatePausedProducts: pausedSeasonalCount > 0,
        }
      : {
          code: '',
          name: '',
          description: '',
          startDate: minDateTime,
          endDate: '',
          isActive: true,
          autoDeactivateOnEnd: true,
          reactivatePausedProducts: true,
        }
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.code?.trim() || form.code.trim().length < 2) {
      setError('El código de campaña debe tener al menos 2 caracteres (ej. C13).');
      return;
    }
    if (!form.name?.trim() || form.name.trim().length < 3) {
      setError('El nombre visible de la campaña debe tener al menos 3 caracteres.');
      return;
    }
    if (!form.endDate) {
      setError('Selecciona la fecha y hora de cierre de la campaña.');
      return;
    }
    if (form.startDate && new Date(form.endDate) <= new Date(form.startDate)) {
      setError('La fecha de cierre debe ser posterior a la fecha de inicio.');
      return;
    }
    if (isPastDateTime(form.endDate)) {
      setError('No se puede crear ni activar una campaña con fecha de cierre en el pasado.');
      return;
    }

    setSaving(true);
    const saved = await onSave({
      ...form,
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      description: form.description?.trim() || '',
      startDate: form.startDate || new Date().toISOString(),
      endDate: form.endDate.length === 16 ? `${form.endDate}:59` : form.endDate,
    });
    setSaving(false);

    if (saved) onClose();
    else setError('No se pudo guardar la campaña en este momento.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-editorial text-lg font-bold text-stone-900">
                {form.id ? `Editar Campaña ${form.code}` : 'Nueva Campaña por Temporada'}
              </h3>
              <p className="text-xs text-stone-500">
                Define fechas y desactivación automática de ofertas temporales.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
            aria-label="Cerrar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">Código *</label>
              <input
                type="text"
                placeholder="C13"
                value={form.code || ''}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className={inputClass}
                maxLength={20}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Nombre visible de la campaña *
              </label>
              <input
                type="text"
                placeholder="Ej: Campaña C13 · Esencia de Año Nuevo"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">Inicio</label>
              <input
                type="datetime-local"
                value={(form.startDate || '').slice(0, 16)}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Fecha y hora de cierre *
              </label>
              <input
                type="datetime-local"
                min={minDateTime}
                value={(form.endDate || '').slice(0, 16)}
                onChange={(e) => {
                  const nextEnd = e.target.value;
                  setError('');
                  setForm((prev) => ({
                    ...prev,
                    endDate: nextEnd,
                    isActive:
                      initialCampaign &&
                      (!initialCampaign.isActive ||
                        (initialCampaign.endDate && isPastDateTime(initialCampaign.endDate))) &&
                      nextEnd &&
                      !isPastDateTime(nextEnd)
                        ? true
                        : prev.isActive,
                  }));
                }}
                className={inputClass}
              />
            </div>
          </div>

          {form.id && pausedSeasonalCount > 0 && form.isActive && form.endDate && !isPastDateTime(form.endDate) && (
            <label className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-[11px] text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={form.reactivatePausedProducts ?? true}
                onChange={(e) =>
                  setForm({ ...form, reactivatePausedProducts: e.target.checked })
                }
                className="mt-0.5 rounded text-emerald-600"
              />
              <span>
                Reactivar los <strong>{pausedSeasonalCount} producto(s)</strong> de temporada pausados de esta campaña (con stock disponible) al guardar esta fecha de vigencia.
              </span>
            </label>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-stone-600 mb-1">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              placeholder="Notas internas o enfoque comercial de esta temporada..."
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoDeactivateOnEnd ?? true}
                onChange={(e) => setForm({ ...form, autoDeactivateOnEnd: e.target.checked })}
                className="rounded text-orange-600"
              />
              <span>Pausar productos temporales al vencer</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive ?? true}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded text-orange-600"
              />
              <span>Campaña activa</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{saving ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Crear campaña'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
