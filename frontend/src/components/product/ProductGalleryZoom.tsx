import React, { useState } from 'react';
import { ZoomIn, ZoomOut, Expand, Play } from 'lucide-react';
import type { Product } from '../../types';
import { resolveMediaList } from '../media/mediaUtils';
import { MediaFrame } from '../media/MediaFrame';
import { MediaViewer } from '../media/MediaViewer';

interface Props {
  product: Product;
}

/**
 * Galería de la ficha de producto: miniaturas al costado izquierdo (estilo
 * Mercado Libre) para cambiar entre fotos y videos. Soporta zoom óptico con
 * puntero en escritorio y zoom táctil interactivo (tocar para ampliar/salir
 * y arrastrar para explorar) en dispositivos móviles.
 */
export const ProductGalleryZoom: React.FC<Props> = ({ product }) => {
  const items = resolveMediaList(product.media, product.image);
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);
  const [touchZoomActive, setTouchZoomActive] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const active = items[Math.min(activeIndex, items.length - 1)];
  const isImage = active?.type !== 'video';

  const clampPercent = (val: number) => Math.max(0, Math.min(100, val));

  const updatePosFromClient = (clientX: number, clientY: number, el: HTMLDivElement) => {
    const rect = el.getBoundingClientRect();
    setZoomPos({
      x: clampPercent(((clientX - rect.left) / rect.width) * 100),
      y: clampPercent(((clientY - rect.top) / rect.height) * 100),
    });
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isImage || event.pointerType !== 'mouse') return;
    updatePosFromClient(event.clientX, event.clientY, event.currentTarget);
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && !touchZoomActive) {
      setZoomPos(null);
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isImage || !touchZoomActive || event.touches.length === 0) return;
    const t = event.touches[0];
    updatePosFromClient(t.clientX, t.clientY, event.currentTarget);
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!isImage || !touchZoomActive || event.touches.length === 0) return;
    const t = event.touches[0];
    updatePosFromClient(t.clientX, t.clientY, event.currentTarget);
  };

  const toggleTouchZoom = () => {
    if (!isImage) return;
    if (touchZoomActive) {
      setTouchZoomActive(false);
      setZoomPos(null);
    } else {
      setTouchZoomActive(true);
      setZoomPos({ x: 50, y: 50 });
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
      {/* Miniaturas: vertical en escritorio, horizontal en móvil */}
      {items.length > 1 && (
        <div className="order-2 flex shrink-0 items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:order-1 sm:w-20 sm:flex-col sm:overflow-visible sm:pb-0">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIndex(index);
                setZoomPos(null);
                setTouchZoomActive(false);
              }}
              className={`relative shrink-0 w-16 h-16 sm:w-full sm:h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                index === activeIndex
                  ? 'border-orange-500 shadow-sm'
                  : 'border-stone-200 hover:border-stone-400'
              }`}
              aria-label={`Ver recurso ${index + 1} de ${product.name}`}
            >
              {item.type === 'video' ? (
                <span className="w-full h-full bg-stone-900 flex items-center justify-center">
                  <Play className="w-4 h-4 text-white" />
                </span>
              ) : (
                <img src={item.url} alt="" className="w-full h-full object-cover" />
              )}
              {item.type === 'video' && (
                <span className="absolute bottom-1 right-1 rounded bg-stone-950/80 px-1 text-[9px] font-bold text-white">
                  Video
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      <div className="order-1 flex-1 space-y-4 sm:order-2">
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          style={{ touchAction: touchZoomActive ? 'none' : 'pan-y' }}
          className={`relative aspect-square w-full rounded-3xl overflow-hidden bg-white border border-stone-200/80 shadow-sm select-none group ${
            isImage ? 'cursor-crosshair' : ''
          }`}
        >
          {active && (
            <MediaFrame
              item={active}
              alt={product.name}
              className={isImage && zoomPos ? 'transition-transform duration-150 ease-out will-change-transform' : ''}
            />
          )}

          {/* Zoom óptico solo para fotos */}
          {isImage && zoomPos && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `url(${active?.url})`,
                backgroundSize: '220%',
                backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                backgroundRepeat: 'no-repeat',
              }}
            />
          )}

          {product.badge && (
            <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-stone-900/90 text-white text-[11px] font-bold uppercase tracking-wider backdrop-blur-md shadow-md">
              {product.badge}
            </span>
          )}

          {/* Botón Zoom táctil para móvil/tablet */}
          {isImage && (
            <button
              type="button"
              onClick={toggleTouchZoom}
              className={`sm:hidden absolute bottom-4 right-14 z-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold backdrop-blur-md shadow-sm border transition-colors cursor-pointer ${
                touchZoomActive
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-white/95 text-stone-800 border-stone-200'
              }`}
              aria-label={touchZoomActive ? 'Salir del zoom' : 'Activar zoom táctil'}
            >
              {touchZoomActive ? (
                <>
                  <ZoomOut className="w-3.5 h-3.5" />
                  <span>Salir zoom</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3.5 h-3.5 text-orange-600" />
                  <span>Zoom</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setViewerIndex(activeIndex)}
            className="absolute bottom-4 right-4 z-10 p-2 rounded-xl bg-white/95 hover:bg-white text-stone-800 shadow-sm border border-stone-200/80 cursor-pointer"
            aria-label="Ver galería completa"
          >
            <Expand className="w-4 h-4" />
          </button>

          {isImage && (
            <div className="hidden sm:flex absolute bottom-4 right-16 z-10 items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-stone-700 text-[11px] font-semibold backdrop-blur-md shadow-sm border border-stone-100 group-hover:opacity-0 transition-opacity pointer-events-none">
              <ZoomIn className="w-3.5 h-3.5 text-orange-600" />
              <span>Pasa el cursor para zoom</span>
            </div>
          )}

          {isImage && touchZoomActive && (
            <span className="sm:hidden absolute top-4 right-4 z-10 rounded-full bg-stone-900/85 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
              Desliza el dedo para mover
            </span>
          )}

          {items.length > 1 && (
            <span className="absolute left-4 bottom-4 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-stone-600 shadow-sm">
              {activeIndex + 1} / {items.length}
            </span>
          )}
        </div>
      </div>

      {viewerIndex !== null && (
        <MediaViewer
          media={items}
          index={viewerIndex}
          alt={product.name}
          onClose={() => setViewerIndex(null)}
          onNavigate={setViewerIndex}
        />
      )}
    </div>
  );
};
