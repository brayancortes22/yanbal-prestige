import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Home, ShoppingBag, MessageCircle, ArrowLeft } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { BRAND_CONFIG } from '../data/brandConfig';

export const NotFoundView: React.FC = () => {
  const location = useLocation();
  const { footerConfig } = useConfig();

  useEffect(() => {
    // Auditoría de rutas erróneas / escaneo de URLs
    console.warn(`[Auditoría 404] Ruta no encontrada o no autorizada: ${location.pathname} [${new Date().toISOString()}]`);
  }, [location.pathname]);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-16 relative overflow-hidden bg-[#1E1113]">
      <img
        src="/images/home/chapter-nocturnal-bokeh.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(201,162,39,0.12) 0%, rgba(22,12,14,0.88) 72%)',
        }}
      />

      <div className="max-w-xl w-full text-center relative z-10 p-8 sm:p-12 rounded-3xl specular-glass-dark">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-brand-gold/30 text-brand-gold-soft text-xs font-semibold tracking-widest uppercase mb-6">
          <Compass className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '8s' }} />
          <span>Error 404 • Ruta no encontrada</span>
        </div>

        <h1 className="text-7xl sm:text-8xl font-black font-editorial tracking-tighter bg-gradient-to-b from-[#FAF8F5] via-[#E8D48B] to-[#C9A227]/40 bg-clip-text text-transparent mb-4">
          404
        </h1>

        <h2 className="text-2xl sm:text-3xl font-editorial text-[#FAF8F5] mb-4">
          La exclusividad que buscas cambió de lugar
        </h2>

        <p className="text-stone-300 text-sm sm:text-base leading-relaxed mb-8">
          La fragancia, producto o enlace que intentas abrir no existe o ha sido reubicado en nuestro catálogo oficial {BRAND_CONFIG.displayName}.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-brand-apricot hover:bg-brand-apricot-dark text-white font-bold text-sm tracking-wide transition-all shadow-[0_12px_28px_-12px_rgba(232,93,54,0.75)] active:scale-95"
          >
            <Home className="w-4 h-4" />
            <span>Regresar al Inicio</span>
          </Link>

          <Link
            to="/catalogo"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/5 hover:bg-white/10 text-[#FAF8F5] border border-brand-gold/30 font-semibold text-sm tracking-wide transition-all active:scale-95"
          >
            <ShoppingBag className="w-4 h-4 text-brand-gold-soft" />
            <span>Ver Catálogo</span>
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-stone-300">
          <MessageCircle className="w-4 h-4 text-emerald-400" />
          <span>¿Buscas un producto específico?</span>
          <a
            href={footerConfig.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-gold-soft hover:underline font-medium inline-flex items-center gap-1"
          >
            <span>Consultar por WhatsApp</span>
            <ArrowLeft className="w-3 h-3 rotate-180" />
          </a>
        </div>
      </div>
    </div>
  );
};
