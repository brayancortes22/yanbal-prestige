import React from 'react';
import type { MediaItem } from '../../types';
import { getVideoEmbedUrl } from './mediaUtils';

interface Props {
  item: MediaItem;
  alt: string;
  controls?: boolean;
  fit?: 'cover' | 'contain';
  className?: string;
}

/** Renderiza una foto o un video respetando su orientación natural cuando `fit="contain"`. */
export const MediaFrame: React.FC<Props> = ({
  item,
  alt,
  controls = true,
  fit = 'cover',
  className = '',
}) => {
  if (item.type === 'video') {
    const embed = getVideoEmbedUrl(item.url);

    if (embed) {
      return (
        <iframe
          src={embed}
          title={item.alt || alt}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className={`h-full w-full ${className}`}
        />
      );
    }

    const videoClass =
      fit === 'contain'
        ? `max-h-[82vh] max-w-full w-auto h-auto rounded-xl bg-black object-contain ${className}`
        : `h-full w-full bg-stone-900 object-contain ${className}`;

    return (
      <video
        src={item.url}
        poster={item.poster}
        controls={controls}
        playsInline
        preload="metadata"
        className={videoClass}
      />
    );
  }

  const imgClass =
    fit === 'contain'
      ? `max-h-[82vh] max-w-full w-auto h-auto select-none rounded-xl object-contain ${className}`
      : `h-full w-full object-cover ${className}`;

  return (
    <img
      src={item.url}
      alt={item.alt || alt}
      loading={fit === 'contain' ? 'eager' : 'lazy'}
      className={imgClass}
    />
  );
};
