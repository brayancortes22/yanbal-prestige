import React, { useMemo, useState } from 'react';
import { Edit3, MapPin, Plus, Trash2, Users } from 'lucide-react';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../ui/ToastProvider';
import { useConfirm } from '../../ui/ConfirmProvider';
import { COLOMBIA_DIRECTORY } from '../../../data/colombiaMunicipalities';
import { ZoneFormModal } from './ZoneFormModal';
import { ZonesQuickToolbar } from './ZonesQuickToolbar';
import type { CoverageZoneItem, CoverageZoneType } from '../../../types';

const ZONE_TYPE_BADGES: Record<CoverageZoneType, { label: string; style: string }> = {
  urbana: { label: 'Urbana', style: 'bg-sky-50 text-sky-700 border-sky-200' },
  periferica: { label: 'Periférica', style: 'bg-amber-50 text-amber-700 border-amber-200' },
  rural: { label: 'Rural / Corregimiento', style: 'bg-purple-50 text-purple-700 border-purple-200' },
  municipio: { label: 'Casco Municipal', style: 'bg-stone-100 text-stone-700 border-stone-200' },
};

export const AdminZonesTableSection: React.FC = () => {
  const { zones, saveZone, toggleZone, deleteZone, users } = useConfig();
  const { notify } = useToast();
  const confirm = useConfirm();

  const [quickDept, setQuickDept] = useState('Huila');
  const [quickMuni, setQuickMuni] = useState('Rivera');
  const [cityFilter, setCityFilter] = useState('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Partial<CoverageZoneItem> | null>(null);

  const leaders = useMemo(
    () => users.filter((u) => u.active && (u.role === 'LIDER_ZONA' || u.role === 'DIRECTORA')),
    [users]
  );

  const deptMunicipalities = useMemo(
    () => COLOMBIA_DIRECTORY.find((d) => d.department === quickDept)?.municipalities || [],
    [quickDept]
  );

  const citiesSummary = useMemo(() => {
    const map = new Map<string, { city: string; count: number; activeCount: number }>();
    for (const z of zones) {
      const c = z.city.trim();
      const prev = map.get(c) || { city: c, count: 0, activeCount: 0 };
      prev.count += 1;
      if (z.isActive) prev.activeCount += 1;
      map.set(c, prev);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.city === 'Neiva' ? -1 : b.city === 'Neiva' ? 1 : a.city.localeCompare(b.city, 'es')
    );
  }, [zones]);

  const filteredZones = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...zones]
      .filter((z) => {
        const matchCity = cityFilter === 'todos' || z.city.trim() === cityFilter;
        const matchQuery =
          !q || z.name.toLowerCase().includes(q) || z.city.toLowerCase().includes(q) || z.department.toLowerCase().includes(q);
        return matchCity && matchQuery;
      })
      .sort((a, b) =>
        a.city !== b.city
          ? a.city === 'Neiva'
            ? -1
            : b.city === 'Neiva'
              ? 1
              : a.city.localeCompare(b.city, 'es')
          : a.order - b.order
      );
  }, [zones, cityFilter, searchTerm]);

  const handleEnableMunicipality = async () => {
    if (!quickMuni.trim()) return;
    const defaultSectorName = `${quickMuni.trim()} - Casco Urbano`;
    if (zones.some((z) => z.name.toLowerCase() === defaultSectorName.toLowerCase())) {
      notify(`El municipio ${quickMuni} ya está habilitado en la tabla.`, 'info');
      return;
    }
    const saved = await saveZone({
      name: defaultSectorName,
      city: quickMuni.trim(),
      department: quickDept,
      zoneType: 'municipio',
      order: 20,
      isActive: true,
    });
    if (saved) notify(`Municipio "${quickMuni}" habilitado para recibir pedidos.`);
  };

  const handleToggleMunicipality = async (cityName: string) => {
    const citySectors = zones.filter((z) => z.city.trim() === cityName);
    const anyActive = citySectors.some((z) => z.isActive);
    for (const s of citySectors) {
      if (s.isActive === anyActive) await toggleZone(s.id);
    }
    notify(anyActive ? `Se pausaron los sectores de ${cityName}.` : `Se activaron los sectores de ${cityName}.`, 'info');
  };

  const handleDeleteZone = async (zone: CoverageZoneItem) => {
    const ok = await confirm({
      title: `¿Eliminar "${zone.name}"?`,
      message: `Este sector dejará de aparecer en el carrito para ${zone.city}.`,
      confirmText: 'Sí, eliminar',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteZone(zone.id);
    notify(`Sector "${zone.name}" eliminado.`, 'info');
  };

  const handleSaveZone = async (zone: Partial<CoverageZoneItem>) => {
    const saved = await saveZone(zone);
    if (saved) notify(`Sector "${saved.name}" guardado en ${saved.city}.`);
    return saved;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 block">
            Municipios & Sectores donde Vende el Equipo
          </span>
          <h3 className="font-editorial text-xl font-bold text-stone-900 flex items-center gap-2 mt-0.5">
            <MapPin className="h-5 w-5 text-amber-600 shrink-0" />
            <span>Municipios y Sectores Habilitados</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Por defecto opera <strong>Neiva y El Caguán</strong> sin cruzar pedidos. Cuando crezcan, habilita otro municipio en 1 clic.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingZone({
              city: cityFilter !== 'todos' ? cityFilter : 'Neiva',
              department: 'Huila',
              zoneType: 'urbana',
              isActive: true,
              order: 10,
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-espresso hover:bg-stone-800 px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shadow-xs cursor-pointer self-start lg:self-auto"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Nuevo barrio / sector</span>
        </button>
      </div>

      <ZonesQuickToolbar
        quickDept={quickDept}
        quickMuni={quickMuni}
        deptMunicipalities={deptMunicipalities}
        totalZones={zones.length}
        citiesSummary={citiesSummary}
        cityFilter={cityFilter}
        searchTerm={searchTerm}
        onChangeDept={(dept) => {
          setQuickDept(dept);
          const first = COLOMBIA_DIRECTORY.find((item) => item.department === dept)?.municipalities[0] || '';
          setQuickMuni(first);
        }}
        onChangeMuni={setQuickMuni}
        onEnableMunicipality={() => void handleEnableMunicipality()}
        onSelectCityFilter={setCityFilter}
        onToggleMunicipality={(c) => void handleToggleMunicipality(c)}
        onChangeSearch={setSearchTerm}
      />

      <div className="rounded-3xl border border-stone-200/80 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/95 backdrop-blur font-semibold text-stone-500 shadow-2xs">
              <tr>
                <th className="p-4">Municipio</th>
                <th className="p-4">Sector / Barrio</th>
                <th className="p-4">Tipo</th>
                <th className="p-4">Asesoras / Respaldo</th>
                <th className="p-4">Estado</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredZones.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-400">
                    No hay sectores que coincidan con tu búsqueda.
                  </td>
                </tr>
              ) : (
                filteredZones.map((zone) => {
                  const badge = ZONE_TYPE_BADGES[zone.zoneType || 'urbana'] || ZONE_TYPE_BADGES.urbana;
                  const count = zone.activeConsultantCount ?? 0;
                  const leader = leaders.find((l) => l.id === zone.responsibleLeaderId);

                  return (
                    <tr key={zone.id} className={`hover:bg-stone-50/60 transition-opacity ${zone.isActive ? '' : 'opacity-60'}`}>
                      <td className="p-4 whitespace-nowrap">
                        <p className="font-bold text-stone-900">{zone.city}</p>
                        <p className="text-[11px] text-stone-500">{zone.department || 'Huila'}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-stone-900">{zone.name}</p>
                        {zone.fallbackWhatsapp && <p className="text-[11px] text-stone-500">WA respaldo: {zone.fallbackWhatsapp}</p>}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.style}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                            count > 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'
                          }`}
                        >
                          <Users className="h-3 w-3 shrink-0" />
                          {count > 0 ? `${count} asesora(s)` : leader ? `Cae a ${leader.name}` : 'Cae a Directora'}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void toggleZone(zone.id)}
                          className={`rounded-xl border px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                            zone.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200'
                          }`}
                        >
                          {zone.isActive ? 'Activo' : 'Pausado'}
                        </button>
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingZone(zone);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-2.5 py-1.5 text-[11px] font-semibold text-orange-600 hover:bg-orange-50 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteZone(zone)}
                            className="rounded-xl border border-stone-200 p-1.5 text-stone-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                            title={`Eliminar ${zone.name}`}
                            aria-label={`Eliminar ${zone.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <ZoneFormModal
          key={editingZone?.id || `new-${editingZone?.city || 'neiva'}`}
          initialZone={editingZone}
          leaders={leaders}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveZone}
        />
      )}
    </div>
  );
};
