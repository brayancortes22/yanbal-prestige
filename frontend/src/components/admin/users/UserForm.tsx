import React, { useMemo, useState } from 'react';
import { UserCheck, X, ShieldCheck, Crown, Sparkles, MapPin } from 'lucide-react';
import type { AppUser, UserRole } from '../../../types';
import { SearchableSelect } from '../../common/SearchableSelect';
import { useConfig } from '../../../context/ConfigContext';
import { isValidDocumentId, isValidEmail, isValidPhone } from '../../../utils/formValidators';
import { hasValidColombianWhatsapp } from '../../../utils/referralTracker';

interface UserFormProps {
  editingUser: AppUser | null;
  prefill?: Partial<AppUser> | null;
  users: AppUser[];
  onSave: (user: AppUser) => void;
  onCancel: () => void;
}

const roleHelp: Record<string, { label: string; description: string; Icon: typeof Crown }> = {
  DIRECTORA: {
    label: 'Administradora / Directora',
    description: 'Control total: red, catálogo, CMS, prospectos y usuarios.',
    Icon: Crown,
  },
  ASISTENTE: {
    label: 'Asistente administrativa',
    description:
      'Apoya a la administradora con catálogo, CMS, anuncios, prospectos y ventas. No gestiona usuarios ni roles.',
    Icon: ShieldCheck,
  },
  LIDER_ZONA: {
    label: 'Líder de zona',
    description:
      'Vende igual que una consultora y, además, tiene trabajadoras a cargo: ve su equipo y sus ventas.',
    Icon: ShieldCheck,
  },
  CONSULTORA: {
    label: 'Consultora / Vendedora',
    description: 'Vende, registra pedidos y recibe clientes únicamente de los sectores asignados.',
    Icon: Sparkles,
  },
};

export const UserForm: React.FC<UserFormProps> = ({
  editingUser,
  prefill,
  users,
  onSave,
  onCancel,
}) => {
  const { zones } = useConfig();
  const [name, setName] = useState(editingUser?.name ?? prefill?.name ?? '');
  const [email, setEmail] = useState(editingUser?.email ?? prefill?.email ?? '');
  const [role, setRole] = useState<UserRole>(
    editingUser?.role ?? prefill?.role ?? 'CONSULTORA'
  );
  const [documentId, setDocumentId] = useState(editingUser?.documentId ?? '');
  const [phone, setPhone] = useState(editingUser?.phone ?? prefill?.phone ?? '');
  const [zone, setZone] = useState(editingUser?.zone ?? prefill?.zone ?? '');
  const [selectedZoneIds, setSelectedZoneIds] = useState<string[]>(() => {
    if (editingUser?.coverageZoneIds && editingUser.coverageZoneIds.length > 0) {
      return editingUser.coverageZoneIds;
    }
    const raw = (editingUser?.zone ?? prefill?.zone ?? '').trim().toLowerCase();
    const matched = zones.find((z) => z.name.toLowerCase() === raw);
    return matched ? [matched.id] : [];
  });
  const [leaderId, setLeaderId] = useState(editingUser?.leaderId ?? '');
  const [error, setError] = useState('');

  const leaders = users.filter(
    (user) => user.role === 'LIDER_ZONA' && user.active && user.id !== editingUser?.id
  );

  const zonesByCity = useMemo(() => {
    const map = new Map<string, typeof zones>();
    for (const z of zones.filter((item) => item.isActive)) {
      const cityKey = z.city || 'General';
      map.set(cityKey, [...(map.get(cityKey) || []), z]);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'es'));
  }, [zones]);

  const isFieldSalesRole = role === 'CONSULTORA' || role === 'LIDER_ZONA';

  const toggleZoneId = (id: string) => {
    setSelectedZoneIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (name.trim().length < 3) {
      setError('El nombre completo es obligatorio (mínimo 3 caracteres).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Ingresa un correo electrónico con formato válido.');
      return;
    }
    if (!isValidDocumentId(documentId)) {
      setError('Ingresa una cédula o documento válido (5 a 20 caracteres).');
      return;
    }
    if (isFieldSalesRole && !hasValidColombianWhatsapp(phone)) {
      setError('Las consultoras y líderes deben tener un número de WhatsApp válido (mínimo 10 dígitos) para recibir pedidos de su sector.');
      return;
    }
    if (phone.trim() && !isValidPhone(phone)) {
      setError('Ingresa un número de WhatsApp válido (mínimo 7 dígitos).');
      return;
    }
    const duplicatedEmail = users.some(
      (user) =>
        user.email.toLowerCase() === email.trim().toLowerCase() &&
        user.id !== editingUser?.id
    );
    if (duplicatedEmail) {
      setError('Ya existe una integrante con ese correo electrónico.');
      return;
    }

    const pickedNames = zones
      .filter((z) => selectedZoneIds.includes(z.id))
      .map((z) => z.name);

    const target: AppUser = {
      id: editingUser?.id ?? `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      documentId: documentId.trim(),
      phone: phone.trim(),
      zone: isFieldSalesRole && pickedNames.length > 0 ? pickedNames.join(' · ') : zone.trim(),
      coverageZoneIds: isFieldSalesRole ? selectedZoneIds : [],
      active: editingUser ? editingUser.active : true,
      leaderId: role === 'CONSULTORA' ? leaderId || undefined : undefined,
    };

    onSave(target);
  };

  const help = roleHelp[role] ?? roleHelp.CONSULTORA;
  const HelpIcon = help.Icon;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-3xl border border-brand-apricot/30 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-stone-100 pb-2">
        <h3 className="font-editorial text-base font-bold text-stone-900">
          {editingUser ? 'Editar integrante de la red' : 'Registrar nueva integrante'}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer text-stone-400 hover:text-stone-700"
          aria-label="Cerrar formulario"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {prefill && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-2.5 text-[11px] text-sky-800">
          <strong>Datos precargados desde Prospectos.</strong> Completa la cédula, verifica el
          WhatsApp y marca abajo el sector exacto donde atenderá pedidos.
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-[11px] font-semibold text-stone-600">
          Nombre completo *
          <input
            type="text"
            required
            maxLength={150}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs font-normal"
          />
        </label>
        <label className="text-[11px] font-semibold text-stone-600">
          Correo electrónico *
          <input
            type="email"
            required
            maxLength={150}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs font-normal"
          />
        </label>
        <label className="text-[11px] font-semibold text-stone-600">
          Cédula de ciudadanía *
          <input
            type="text"
            required
            inputMode="numeric"
            value={documentId}
            onChange={(event) => setDocumentId(event.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 font-mono text-xs font-normal"
          />
        </label>
        <label className="text-[11px] font-semibold text-stone-600">
          WhatsApp {isFieldSalesRole ? '* (recibe pedidos)' : ''}
          <input
            type="tel"
            required={isFieldSalesRole}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="+57 315 222 3344"
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs font-normal"
          />
        </label>
        <label className="text-[11px] font-semibold text-stone-600">
          Rol en la red
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs font-semibold"
          >
            <option value="CONSULTORA">Consultora / Vendedora</option>
            <option value="LIDER_ZONA">Líder de zona</option>
            <option value="ASISTENTE">Asistente administrativa</option>
            <option value="DIRECTORA">Administradora / Directora</option>
          </select>
        </label>
        {!isFieldSalesRole && (
          <label className="text-[11px] font-semibold text-stone-600">
            Sede administrativa
            <input
              type="text"
              value={zone}
              placeholder="Ej: Sede Central Neiva / Bogotá"
              onChange={(event) => setZone(event.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs font-normal"
            />
          </label>
        )}
      </div>

      {isFieldSalesRole && zonesByCity.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-stone-800">
              <MapPin className="h-3.5 w-3.5 text-orange-600" />
              Sectores exactos donde atiende pedidos por WhatsApp
            </span>
            <span className="text-[10px] font-semibold text-stone-500">
              {selectedZoneIds.length} seleccionado(s)
            </span>
          </div>
          <p className="text-[10px] text-stone-500">
            Marca solo los barrios o corregimientos que esta trabajadora realmente cubre (así un
            pedido del Sur jamás le llegará a alguien de El Caguán o de otra zona).
          </p>
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {zonesByCity.map(([cityLabel, cityZones]) => (
              <div key={cityLabel} className="space-y-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  {cityLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {cityZones.map((z) => {
                    const checked = selectedZoneIds.includes(z.id);
                    return (
                      <label
                        key={z.id}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                          checked
                            ? 'border-orange-400 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleZoneId(z.id)}
                          className="rounded text-orange-600"
                        />
                        <span>{z.name}</span>
                        {z.zoneType && z.zoneType !== 'urbana' && (
                          <span className="text-[9px] uppercase text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                            {z.zoneType}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl bg-stone-50 p-3">
        <HelpIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-apricot" />
        <p className="text-[11px] leading-relaxed text-stone-600">
          <strong className="text-stone-800">{help.label}:</strong> {help.description}
        </p>
      </div>

      {role === 'CONSULTORA' && (
        <div className="block text-[11px] font-semibold text-stone-600">
          Líder a cargo (equipo)
          <div className="mt-1">
            <SearchableSelect
              options={leaders.map((leader) => ({
                value: leader.id,
                label: leader.name,
                hint: leader.zone,
                keywords: leader.email,
              }))}
              value={leaderId}
              onChange={setLeaderId}
              placeholder="Sin líder asignado — buscar por nombre o zona"
              emptyMessage="No hay líderes que coincidan con la búsqueda."
              clearable
            />
          </div>
        </div>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="cursor-pointer rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-espresso px-5 py-2 text-xs font-semibold text-white shadow-sm"
        >
          <UserCheck className="h-3.5 w-3.5" />
          <span>{editingUser ? 'Guardar cambios' : 'Registrar en la red'}</span>
        </button>
      </div>
    </form>
  );
};
