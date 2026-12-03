import React from 'react';
import { Plus, Power, Search } from 'lucide-react';
import { COLOMBIA_DIRECTORY } from '../../../data/colombiaMunicipalities';

interface CitySummary {
  city: string;
  count: number;
  activeCount: number;
}

interface ZonesQuickToolbarProps {
  quickDept: string;
  quickMuni: string;
  deptMunicipalities: string[];
  totalZones: number;
  citiesSummary: CitySummary[];
  cityFilter: string;
  searchTerm: string;
  onChangeDept: (dept: string) => void;
  onChangeMuni: (muni: string) => void;
  onEnableMunicipality: () => void;
  onSelectCityFilter: (city: string) => void;
  onToggleMunicipality: (city: string) => void;
  onChangeSearch: (q: string) => void;
}

const selectClass =
  'w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-800 focus:border-orange-500 focus:outline-none';

export const ZonesQuickToolbar: React.FC<ZonesQuickToolbarProps> = ({
  quickDept,
  quickMuni,
  deptMunicipalities,
  totalZones,
  citiesSummary,
  cityFilter,
  searchTerm,
  onChangeDept,
  onChangeMuni,
  onEnableMunicipality,
  onSelectCityFilter,
  onToggleMunicipality,
  onChangeSearch,
}) => (
  <div className="rounded-3xl border border-stone-200/80 bg-white p-5 shadow-xs space-y-4">
    <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <span className="text-xs font-bold text-stone-800 shrink-0">
        ¿Empezaron a vender en otro municipio? Habilítalo aquí:
      </span>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 flex-1 max-w-2xl">
        <select value={quickDept} onChange={(e) => onChangeDept(e.target.value)} className={selectClass}>
          {COLOMBIA_DIRECTORY.map((d) => (
            <option key={d.department} value={d.department}>
              Dpto. {d.department}
            </option>
          ))}
        </select>
        <select value={quickMuni} onChange={(e) => onChangeMuni(e.target.value)} className={selectClass}>
          {deptMunicipalities.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onEnableMunicipality}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span>Habilitar municipio</span>
        </button>
      </div>
    </div>

    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectCityFilter('todos')}
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            cityFilter === 'todos'
              ? 'bg-stone-900 text-white'
              : 'border border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
          }`}
        >
          Todos ({totalZones})
        </button>
        {citiesSummary.map((item) => (
          <button
            key={item.city}
            type="button"
            onClick={() => onSelectCityFilter(item.city)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              cityFilter === item.city
                ? 'bg-amber-600 text-white'
                : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
            }`}
          >
            {item.city} ({item.activeCount}/{item.count})
          </button>
        ))}
        {cityFilter !== 'todos' && (
          <button
            type="button"
            onClick={() => onToggleMunicipality(cityFilter)}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <Power className="h-3.5 w-3.5" />
            <span>Pausar / Activar {cityFilter}</span>
          </button>
        )}
      </div>

      <div className="relative w-full sm:w-64">
        <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Buscar sector o municipio..."
          className="w-full rounded-xl border border-stone-200 bg-stone-50/70 pl-9 pr-3 py-2 text-xs text-stone-800 focus:border-orange-500 focus:outline-none"
        />
      </div>
    </div>
  </div>
);
