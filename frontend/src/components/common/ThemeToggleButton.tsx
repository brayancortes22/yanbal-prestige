import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

interface ThemeToggleButtonProps {
  compact?: boolean;
  showAutoReset?: boolean;
}

/**
 * Botón de tema dual (Claro Silk Champagne / Oscuro Espresso Nocturno)
 * con detección automática del dispositivo y cambio manual instantáneo.
 */
export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  compact = false,
  showAutoReset = false,
}) => {
  const { mode, resolvedTheme, setMode, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        title={
          mode === 'system'
            ? `Modo automático (${isDark ? 'Oscuro' : 'Claro'}) — Clic para cambiar manualmente`
            : `Modo ${isDark ? 'Oscuro' : 'Claro'} — Clic para alternar`
        }
        className="relative inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#E6DACD] bg-white/85 px-3 py-2 text-stone-800 shadow-xs transition-colors hover:border-brand-apricot hover:text-brand-apricot-dark dark:border-brand-gold/25 dark:bg-[#231417] dark:text-[#FAF8F5] dark:hover:border-brand-gold-soft dark:hover:text-brand-gold-soft cursor-pointer"
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-brand-gold-soft" />
        ) : (
          <Moon className="h-4 w-4 text-brand-apricot-dark" />
        )}
        {!compact && (
          <span className="text-[11px] font-semibold whitespace-nowrap">
            {isDark ? 'Claro' : 'Oscuro'}
          </span>
        )}
        {mode === 'system' && (
          <span
            aria-hidden="true"
            className="hidden sm:inline rounded-full bg-brand-apricot-soft px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand-apricot-dark dark:bg-white/10 dark:text-brand-gold-soft"
          >
            Auto
          </span>
        )}
      </button>

      {showAutoReset && mode !== 'system' && (
        <button
          type="button"
          onClick={() => setMode('system')}
          aria-label="Seguir modo automático del dispositivo"
          title="Volver a detección automática del dispositivo"
          className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#E6DACD] bg-white/70 px-2.5 py-1.5 text-[10px] font-semibold text-stone-600 transition-colors hover:border-brand-apricot dark:border-white/15 dark:bg-white/5 dark:text-stone-300 cursor-pointer"
        >
          <Monitor className="h-3 w-3" />
          <span>Auto</span>
        </button>
      )}
    </div>
  );
};
