import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { BRAND_CONFIG } from '../../data/brandConfig';

interface CampaignCountdownProps {
  endDateIso?: string;
  campaignName?: string;
  variant?: 'compact' | 'card';
  tone?: 'dark' | 'light';
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

const computeRemaining = (targetIso: string): TimeRemaining => {
  const targetMs = Date.parse(targetIso);
  if (!Number.isFinite(targetMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false };
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Reloj en tiempo real que muestra cuánto tiempo queda antes del cierre de la campaña vigente.
 */
export const CampaignCountdown: React.FC<CampaignCountdownProps> = ({
  endDateIso = BRAND_CONFIG.defaultCampaign.endDate,
  campaignName = BRAND_CONFIG.defaultCampaign.name,
  variant = 'compact',
  tone = 'dark',
}) => {
  const [time, setTime] = useState<TimeRemaining>(() => computeRemaining(endDateIso));

  useEffect(() => {
    setTime(computeRemaining(endDateIso));
    const interval = window.setInterval(() => {
      setTime(computeRemaining(endDateIso));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [endDateIso]);

  if (variant === 'card') {
    return (
      <div className="inline-flex flex-col gap-2 rounded-2xl border border-stone-900/10 bg-white/85 px-4 py-3 shadow-xs backdrop-blur-sm dark:border-brand-gold/25 dark:bg-[#231417]/90">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-orange-700 dark:text-brand-gold-soft">
          <Clock className="h-3.5 w-3.5 animate-pulse" />
          <span>{time.expired ? 'Campaña finalizada' : `Cierre de ${campaignName}`}</span>
        </div>

        {time.expired ? (
          <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
            Nueva campaña en actualización — consulta por WhatsApp.
          </p>
        ) : (
          <div className="flex items-center gap-2">
            {[
              { label: 'Días', value: pad(time.days) },
              { label: 'Hrs', value: pad(time.hours) },
              { label: 'Min', value: pad(time.minutes) },
              { label: 'Seg', value: pad(time.seconds) },
            ].map((unit, idx) => (
              <React.Fragment key={unit.label}>
                <div className="flex min-w-[44px] flex-col items-center rounded-xl bg-stone-900 px-2.5 py-1.5 text-white">
                  <span className="font-mono text-sm font-bold leading-none">{unit.value}</span>
                  <span className="mt-0.5 text-[9px] uppercase tracking-wider text-stone-300">
                    {unit.label}
                  </span>
                </div>
                {idx < 3 && <span className="font-bold text-stone-400">:</span>}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    );
  }

  const isLight = tone === 'light';

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap ${
        isLight
          ? 'border-orange-200 bg-orange-50 text-stone-800 shadow-xs'
          : 'border-orange-500/30 bg-orange-500/15 px-2.5 py-1 text-[10px] text-orange-200'
      }`}
      title={`Tiempo restante para cerrar ${campaignName}`}
    >
      <Clock className={`h-3.5 w-3.5 shrink-0 ${isLight ? 'text-orange-600' : 'text-orange-400 h-3 w-3'}`} />
      {time.expired ? (
        <span>Campaña cerrada</span>
      ) : (
        <span className="font-mono tracking-tight">
          Cierra en <strong className={isLight ? 'text-orange-700' : 'text-white'}>{time.days}d</strong>{' '}
          {pad(time.hours)}:{pad(time.minutes)}:{pad(time.seconds)}
        </span>
      )}
    </div>
  );
};
