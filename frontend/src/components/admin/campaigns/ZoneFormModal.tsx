import React, { useState } from 'react';
import { AlertTriangle, MapPin, Plus, X } from 'lucide-react';
import type { AppUser, CoverageZoneItem, CoverageZoneType } from '../../../types';

interface ZoneFormModalProps {
  initialZone: Partial<CoverageZoneItem> | null;
  leaders: AppUser[];
  onClose: () => void;
  onSave: (zone: Partial<CoverageZoneItem>) => Promise<CoverageZoneItem | null>;
}

const inputClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs text-stone-800 focus:border-orange-500 focus:outline-none';

export const ZoneFormModal: React.FC<ZoneFormModalProps> = ({
  initialZone,
  leaders,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<Partial<CoverageZoneItem>>(() => ({
    name: initialZone?.name || '',
    city: initialZone?.city || 'Neiva',
    department: initialZone?.department || 'Huila',
    zoneType: initialZone?.zoneType || 'urbana',
    responsibleLeaderId: initialZone?.responsibleLeaderId || '',
    fallbackWhatsapp: initialZone?.fallbackWhatsapp || '',
    order: initialZone?.order ?? 10,
    isActive: initialZone?.isActive ?? true,
    id: initialZone?.id,
  }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!form.name?.trim() || form.name.trim().length < 3) {
      setError('Ingresa el nombre del sector o corregimiento (mínimo 3 caracteres).');
      return;
    }
    if (!form.city?.trim() || form.city.trim().length < 2) {
      setError('Ingresa el nombre del municipio.');
      return;
    }

    setSaving(true);
    const saved = await onSave({
      ...form,
      name: form.name.trim(),
      city: form.city.trim(),
      department: form.department?.trim() || 'Huila',
      zoneType: form.zoneType || 'urbana',
      responsibleLeaderId: form.responsibleLeaderId || null,
      fallbackWhatsapp: form.fallbackWhatsapp?.trim() || null,
      order: Number(form.order) || 10,
      isActive: form.isActive ?? true,
    });
    setSaving(false);

    if (saved) onClose();
    else setError('No se pudo guardar el sector en la base de datos.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-editorial text-lg font-bold text-stone-900">
                {form.id ? `Editar "${form.name}"` : 'Agregar Barrio, Sector o Corregimiento'}
              </h3>
              <p className="text-xs text-stone-500">
                Los pedidos de este sector se enrutarán solo a asesoras asignadas aquí.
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
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Nombre del sector o corregimiento *
              </label>
              <input
                type="text"
                placeholder="Ej: Fortalecillas o Zona Sur"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">Tipo</label>
              <select
                value={form.zoneType || 'urbana'}
                onChange={(e) => setForm({ ...form, zoneType: e.target.value as CoverageZoneType })}
                className={inputClass}
              >
                <option value="urbana">Zona Urbana</option>
                <option value="periferica">Periférica / Afueras</option>
                <option value="rural">Rural / Corregimiento</option>
                <option value="municipio">Casco Municipal</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">Municipio *</label>
              <input
                type="text"
                placeholder="Ej: Neiva"
                value={form.city || ''}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">Departamento</label>
              <input
                type="text"
                placeholder="Huila"
                value={form.department || ''}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Respaldo si no hay asesora activa
              </label>
              <select
                value={form.responsibleLeaderId || ''}
                onChange={(e) => setForm({ ...form, responsibleLeaderId: e.target.value })}
                className={inputClass}
              >
                <option value="">Directora Central</option>
                {leaders.map((l) => (
                  <option key={l.id} value={l.id}>
                    Líder: {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                WhatsApp respaldo (opcional)
              </label>
              <input
                type="text"
                placeholder="573001234567"
                value={form.fallbackWhatsapp || ''}
                onChange={(e) => setForm({ ...form, fallbackWhatsapp: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-stone-50/70 px-4 py-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive ?? true}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded text-orange-600"
              />
              <span>Sector activo para recibir pedidos</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-stone-500">Orden:</span>
              <input
                type="number"
                min={1}
                max={999}
                value={form.order ?? 10}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                className="w-16 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-800"
              />
            </div>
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-espresso hover:bg-stone-800 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{saving ? 'Guardando...' : form.id ? 'Guardar cambios' : 'Guardar sector'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
