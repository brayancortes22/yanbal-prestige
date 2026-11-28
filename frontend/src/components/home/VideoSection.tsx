import React, { useMemo, useState } from 'react';
import { Play, X } from 'lucide-react';
import { PaginationControls } from '../common/PaginationControls';
import { useConfig } from '../../context/ConfigContext';
import { useQueryPageState } from '../../hooks/usePersistedState';
import type { VideoTipItem } from '../../types';

const PAGE_SIZE = 3;
const FALLBACK_VIDEO_THUMB =
  'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80';

export const VideoSection: React.FC = () => {
  const { videoTips } = useConfig();
  const [activeVideo, setActiveVideo] = useState<VideoTipItem | null>(null);
  const [currentPage, setCurrentPage] = useQueryPageState('vpage');
  const activeVideos = videoTips.filter((v) => v.active);
  const displayVideos = activeVideos.length > 0 ? activeVideos : videoTips;

  const totalPages = Math.max(1, Math.ceil(displayVideos.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedVideos = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return displayVideos.slice(start, start + PAGE_SIZE);
  }, [displayVideos, safePage]);

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Título */}
        <div className="text-center space-y-2">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-orange-600">
            Últimos Videos
          </h2>
          <p className="text-xs text-stone-500">
            Aprende a aplicar cada tratamiento con tutoriales paso a paso de nuestras asesoras expertas.
          </p>
        </div>

        {/* Grid de Tarjetas de Video */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {paginatedVideos.map((vid) => (
            <div
              key={vid.id}
              onClick={() => setActiveVideo(vid)}
              className="group card-luxury rounded-3xl overflow-hidden cursor-pointer flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                <img
                  src={vid.image?.trim() || FALLBACK_VIDEO_THUMB}
                  alt={vid.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-stone-900/30 group-hover:bg-stone-900/40 transition-colors" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-white/90 text-orange-600 flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-orange-600 group-hover:text-white transition-all">
                    <Play className="w-6 h-6 fill-current ml-1" />
                  </div>
                </div>

                <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-stone-950/80 text-white text-[10px] font-mono tracking-wider">
                  {vid.duration}
                </span>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-3 bg-white">
                <div className="space-y-1.5">
                  <h3 className="font-editorial text-base sm:text-lg font-bold text-stone-900 group-hover:text-orange-600 transition-colors">
                    {vid.title}
                  </h3>
                  <p className="text-xs text-stone-500 leading-relaxed">
                    {vid.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <PaginationControls
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={displayVideos.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
          itemName="videos"
        />

        {/* Modal Simulado de Reproducción */}
        {activeVideo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-4 animate-fadeIn">
            <div className="relative w-full max-w-2xl bg-stone-900 rounded-3xl overflow-hidden shadow-2xl border border-stone-800">
              <div className="p-4 border-b border-stone-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-200">Reproduciendo: {activeVideo.title}</span>
                <button
                  type="button"
                  aria-label="Cerrar video"
                  onClick={() => setActiveVideo(null)}
                  className="w-11 h-11 rounded-full bg-stone-800 text-stone-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeVideo.videoUrl ? (
                <video
                  src={activeVideo.videoUrl}
                  controls
                  autoPlay
                  playsInline
                  className="aspect-video w-full bg-black"
                />
              ) : (
                <div className="aspect-video bg-black flex flex-col items-center justify-center p-8 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-orange-600/20 text-orange-500 flex items-center justify-center animate-pulse">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </div>
                  <p className="text-xs text-stone-400 max-w-sm">
                    Este tutorial aún no tiene un archivo de video. La administradora puede subirlo
                    desde Contenido CMS → Videos Tutoriales.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </section>
  );
};
