import React, { useState } from 'react';
import { Lock, Power, ShieldAlert, Wrench } from 'lucide-react';
import { getMinLocalDateTime, isPastDateTime } from '../../../utils/dateValidation';

export interface MaintenanceStatusData {
  active: boolean;
  message: string;
  estimatedReturnAt?: string | null;
  updatedByName?: string | null;
  updatedByEmail?: string | null;
  updatedAt?: string;
}

interface Props {
  status: MaintenanceStatusData | null;
  isDeveloper: boolean;
  saving: boolean;
  onToggle: (active: boolean, message: string, estimatedReturnAt: string | null) => Promise<void>;
}

/**
 * Interruptor de ventana de mantenimiento: solo el rol Desarrollador (SUPER_ADMIN)
 * puede activarlo o desactivarlo; otros administradores ven estado informativo.
 */
export const MaintenanceSwitchCard: React.FC<Props> = ({
  status,
  isDeveloper,
  saving,
  onToggle,
}) => {
  const isActive = Boolean(status?.active);
  const [message, setMessage] = useState(
    status?.message ||
      'Estamos realizando mejoras técnicas en ZORVELA para garantizar tu experiencia. Volvemos en breve.'
  );
  const [returnAt, setReturnAt] = useState('');
  const [validationErr, setValidationErr] = useState('');

  const handleAction = async (nextState: boolean) => {
    setValidationErr('');
    if (nextState && returnAt && isPastDateTime(returnAt)) {
      setValidationErr('La fecha y hora estimada de retorno no puede estar en el pasado.');
      return;
    }
    const isoReturn = nextState && returnAt ? new Date(returnAt).toISOString() : null;
    await onToggle(nextState, message.trim(), isoReturn);
  };

  return (
    <section
      className={`rounded-3xl border p-6 shadow-xs transition-colors ${
        isActive
          ? 'border-amber-300 bg-amber-50/70'
          : 'border-stone-200/80 bg-white'
      }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                isActive
                  ? 'border-amber-400 bg-amber-100 text-amber-950'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isActive ? 'bg-amber-600 animate-pulse' : 'bg-emerald-500'
                }`}
              />
              {isActive ? 'Ventana de Mantenimiento ACTIVA' : 'Sitio Web Operativo (En línea)'}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500">
              <Wrench className="h-3.5 w-3.5 text-orange-600" />
              Control exclusivo Desarrollador (Developer)
            </span>
          </div>

          <h3 className="font-editorial text-lg font-bold text-stone-900">
            Cortacircuitos de Emergencia y Mantenimiento Programado
          </h3>
          <p className="max-w-3xl text-xs text-stone-600">
            Al activarlo, los clientes, consultoras y personal operativo ven la ventana de mantenimiento y las APIs bloquean cambios (HTTP 503), mientras tú conservas acceso completo a todas las vistas para corregir y validar antes de reabrir.
          </p>
          {status?.updatedAt && status?.updatedByName && (
            <p className="text-[11px] text-stone-500">
              Último cambio por <strong>{status.updatedByName}</strong> ({new Date(status.updatedAt).toLocaleString('es-CO')}).
            </p>
          )}
        </div>

        {!isDeveloper && (
          <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-600">
            <Lock className="h-4 w-4 text-stone-400" />
            <span>Solo el rol Desarrollador puede activar o apagar mantenimiento</span>
          </div>
        )}
      </div>

      {isDeveloper && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-stone-200/70 pt-4 lg:grid-cols-12">
          <label className="text-[11px] font-semibold text-stone-700 lg:col-span-6">
            Mensaje público en ventana de mantenimiento
            <input
              type="text"
              maxLength={400}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ej: Estamos corrigiendo un ajuste en pedidos. Volvemos en 15 minutos."
              className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
            />
          </label>

          <label className="text-[11px] font-semibold text-stone-700 lg:col-span-3">
            Retorno estimado (opcional)
            <input
              type="datetime-local"
              min={getMinLocalDateTime()}
              value={returnAt}
              onChange={(e) => {
                setReturnAt(e.target.value);
                setValidationErr('');
              }}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
            />
          </label>

          <div className="flex items-end lg:col-span-3">
            {isActive ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleAction(false)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                <Power className="h-4 w-4" />
                <span>{saving ? 'Aplicando...' : 'Reactivar Sitio Web'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleAction(true)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                <ShieldAlert className="h-4 w-4" />
                <span>{saving ? 'Activando...' : 'Activar Mantenimiento'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {validationErr && (
        <p role="alert" className="mt-2 text-xs font-semibold text-rose-700">
          {validationErr}
        </p>
      )}
    </section>
  );
};
