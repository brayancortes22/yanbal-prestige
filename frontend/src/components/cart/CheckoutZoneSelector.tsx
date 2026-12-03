import React, { useEffect, useMemo } from 'react';
import { MapPin, ShieldCheck } from 'lucide-react';
import type { AppUser, CoverageZoneItem, CoverageZoneType } from '../../types';

const ZONE_TYPE_LABELS: Record<CoverageZoneType, string> = {
  urbana: 'Urbana',
  periferica: 'Periférica / Afueras',
  rural: 'Rural / Corregimiento',
  municipio: 'Casco Municipal',
};

interface CheckoutZoneSelectorProps {
  zones: CoverageZoneItem[];
  selectedCity: string;
  selectedZoneId: string;
  referredConsultant?: AppUser | null;
  onSelectCity: (city: string) => void;
  onSelectZone: (zone: CoverageZoneItem | null) => void;
}

export const CheckoutZoneSelector: React.FC<CheckoutZoneSelectorProps> = ({
  zones,
  selectedCity,
  selectedZoneId,
  referredConsultant,
  onSelectCity,
  onSelectZone,
}) => {
  const activeZones = useMemo(() => zones.filter((z) => z.isActive), [zones]);

  const availableCities = useMemo(() => {
    const unique = Array.from(new Set(activeZones.map((z) => z.city.trim()).filter(Boolean)));
    return unique.sort((a, b) => (a === 'Neiva' ? -1 : b === 'Neiva' ? 1 : a.localeCompare(b, 'es')));
  }, [activeZones]);

  // Si solo hay 1 municipio habilitado hoy (ej. Neiva), lo selecciona automáticamente.
  useEffect(() => {
    if (!selectedCity && availableCities.length === 1) {
      onSelectCity(availableCities[0]);
    }
  }, [availableCities, selectedCity, onSelectCity]);

  const effectiveCity = selectedCity || (availableCities.length === 1 ? availableCities[0] : '');

  const zonesForCity = useMemo(
    () =>
      activeZones
        .filter((z) => z.city.trim().toLowerCase() === effectiveCity.trim().toLowerCase())
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es')),
    [activeZones, effectiveCity]
  );

  const selectedZone = useMemo(
    () => activeZones.find((z) => z.id === selectedZoneId) || null,
    [activeZones, selectedZoneId]
  );

  return (
    <div className="space-y-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5">
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-stone-800">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-orange-600" />
          <span>Municipio y Sector Habilitado para Entrega</span>
        </span>
        <span className="text-[10px] font-medium text-stone-500">
          {availableCities.length === 1 ? `Cobertura: ${availableCities[0]}` : `${availableCities.length} municipios`}
        </span>
      </div>

      {referredConsultant && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Pedido vinculado directamente al WhatsApp de tu asesora{' '}
            <strong>{referredConsultant.name}</strong>.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-stone-700 font-semibold mb-1">
            1. Municipio Habilitado *
          </label>
          <select
            required
            value={effectiveCity}
            onChange={(e) => {
              onSelectCity(e.target.value);
              onSelectZone(null);
            }}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white focus:border-orange-500 focus:outline-none"
          >
            {availableCities.length > 1 && <option value="">Selecciona municipio</option>}
            {availableCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-stone-700 font-semibold mb-1">
            2. Sector / Barrio / Corregimiento *
          </label>
          <select
            required
            disabled={!effectiveCity}
            value={selectedZoneId}
            onChange={(e) => {
              const found = zonesForCity.find((z) => z.id === e.target.value) || null;
              onSelectZone(found);
            }}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white disabled:bg-stone-100 focus:border-orange-500 focus:outline-none"
          >
            <option value="">
              {effectiveCity ? 'Elige tu sector o corregimiento' : 'Elige primero municipio'}
            </option>
            {zonesForCity.map((z) => {
              const kind = ZONE_TYPE_LABELS[z.zoneType || 'urbana'] || 'Urbana';
              return (
                <option key={z.id} value={z.id}>
                  {z.name} · [{kind}]
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {!referredConsultant && selectedZone && (
        <p className="text-[11px] text-stone-600 leading-snug">
          {(selectedZone.activeConsultantCount ?? 0) > 0 ? (
            <>
              <strong className="text-emerald-700">Asesora en tu sector:</strong> tu pedido irá al
              WhatsApp de una asesora verificada de <strong>{selectedZone.name}</strong> (nunca se
              mezcla con otros barrios ni corregimientos).
            </>
          ) : (
            <>
              <strong className="text-amber-700">Coordinación Directa:</strong> tu pedido llegará al
              WhatsApp principal de Dirección en {effectiveCity} para coordinar tu entrega.
            </>
          )}
        </p>
      )}
    </div>
  );
};
