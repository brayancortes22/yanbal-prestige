import type { EventItem } from '../../types';

/** Construye el enlace de reserva por WhatsApp con el título y fecha del evento. */
export const buildEventReserveHref = (ev: EventItem): string =>
  `https://wa.me/573000000000?text=${encodeURIComponent(
    `Hola! Deseo reservar mi cupo para el evento: "${ev.title}" programado para el ${ev.date}.`
  )}`;
