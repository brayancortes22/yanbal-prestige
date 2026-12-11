import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { MediaItem } from '../../types';
import { MediaFrame } from './MediaFrame';
import { getVideoEmbedUrl } from './mediaUtils';

interface Props {
  media: MediaItem[];
  index: number;
  alt: string;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/**
 * Visor a pantalla completa montado en `document.body` mediante portal para evitar
 * que `transform` de tarjetas padre (.card-luxury:hover) recorten o desplacen el modal,
 * respetando proporciones verticales, cuadradas u horizontales sin recorte.
 */
export const MediaViewer: React.FC<Props> = ({ media, index, alt, onClose, onNavigate }) => {
  const current = media[index];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft' && index > 0) onNavigate(index - 1);
      if (event.key === 'ArrowRight' && index < media.length - 1) onNavigate(index + 1);
    };

    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [index, media.length, onClose, onNavigate]);

  if (!current || typeof document === 'undefined') return null;

  const isEmbedVideo = current.type === 'video' && Boolean(getVideoEmbedUrl(current.url));

  const viewer = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/95 p-4 backdrop-blur-sm sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Galería de ${alt}`}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 cursor-pointer rounded-full bg-white/15 p-2.5 text-white transition-colors hover:bg-white/25"
        aria-label="Cerrar galería"
      >
        <X className="h-5 w-5" />
      </button>

      {index > 0 && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onNavigate(index - 1);
          }}
          className="absolute left-3 z-10 cursor-pointer rounded-full bg-white/15 p-2.5 text-white transition-colors hover:bg-white/25 sm:left-6"
          aria-label="Anterior"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}

      {isEmbedVideo ? (
        <div
          className="aspect-video w-full max-w-4xl overflow-hidden rounded-2xl bg-black shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <MediaFrame item={current} alt={alt} fit="contain" />
        </div>
      ) : (
        <div
          className="relative flex max-h-[85vh] max-w-[92vw] items-center justify-center overflow-hidden rounded-2xl bg-black/50 shadow-2xl"
          onClick={(event) => event.stopPropagation()}
        >
          <MediaFrame item={current} alt={alt} fit="contain" />
        </div>
      )}

      {index < media.length - 1 && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onNavigate(index + 1);
          }}
          className="absolute right-3 z-10 cursor-pointer rounded-full bg-white/15 p-2.5 text-white transition-colors hover:bg-white/25 sm:right-6"
          aria-label="Siguiente"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      <span className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
        {index + 1} / {media.length}
      </span>
    </div>
  );

  return createPortal(viewer, document.body);
};
