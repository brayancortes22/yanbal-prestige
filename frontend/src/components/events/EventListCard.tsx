import React from 'react';
import { Calendar, Clock, MapPin, ArrowRight } from 'lucide-react';
import { MediaGallery } from '../media/MediaGallery';
import { buildEventReserveHref } from './eventUtils';
import type { EventItem } from '../../types';

interface Props {
  event: EventItem;
  darkCard?: boolean;
}

/** Tarjeta editorial de agenda VIP con galería CMS y reserva directa por WhatsApp. */
export const EventListCard: React.FC<Props> = ({ event: ev, darkCard = false }) => (
  <div
    className={`stage-reveal card-luxury rounded-3xl overflow-hidden flex flex-col sm:flex-row ${
      darkCard ? 'specular-glass-dark text-[#FAF8F5]' : 'specular-glass-warm text-stone-900'
    }`}
  >
    <div className="sm:w-2/5 aspect-[4/3] sm:aspect-auto bg-[#F5EFE8] relative">
      <MediaGallery media={ev.media} fallback={ev.image} alt={ev.title} variant="compact" />
      <span className="absolute top-3 left-3 bg-[#1E1113]/90 text-brand-gold-soft border border-brand-gold/25 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md pointer-events-none">
        {ev.modality}
      </span>
    </div>

    <div className="sm:w-3/5 p-6 flex flex-col justify-between space-y-4">
      <div className="space-y-2">
        <div
          className={`flex flex-wrap items-center gap-2 text-xs font-semibold ${
            darkCard ? 'text-brand-gold-soft' : 'text-brand-apricot-dark dark:text-brand-gold-soft'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>{ev.date}</span>
          <span>·</span>
          <Clock className="w-3.5 h-3.5" />
          <span>{ev.time}</span>
        </div>
        <h3 className={`font-editorial text-xl font-bold leading-snug ${darkCard ? '' : 'text-stone-900 dark:text-[#FAF8F5]'}`}>{ev.title}</h3>
        <p className={`text-xs leading-relaxed ${darkCard ? 'text-stone-300' : 'text-stone-600 dark:text-stone-300'}`}>
          {ev.description}
        </p>
        <div
          className={`flex items-center gap-1.5 text-[11px] pt-1 ${
            darkCard ? 'text-stone-300' : 'text-stone-600 dark:text-stone-300'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 opacity-70 shrink-0" />
          <span className="truncate">{ev.location}</span>
        </div>
      </div>

      <div
        className={`pt-4 border-t flex items-center justify-between gap-3 ${
          darkCard ? 'border-white/10' : 'border-[#E6DACD] dark:border-white/10'
        }`}
      >
        <span className={`text-xs font-bold ${darkCard ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-300'}`}>
          {ev.spots}
        </span>
        <a
          href={buildEventReserveHref(ev)}
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2 rounded-full bg-brand-apricot hover:bg-brand-apricot-dark text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[0_8px_18px_-8px_rgba(232,93,54,0.65)] transition-colors"
        >
          <span>Reservar Cupo</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  </div>
);
