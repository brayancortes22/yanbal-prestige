import React from 'react';
import { Camera, Plus, Trash2 } from 'lucide-react';
import { MediaUploader } from '../../media/MediaUploader';
import type { AboutWorkScene, MediaItem } from '../../../types';

interface CmsAboutScenesEditorProps {
  scenes: AboutWorkScene[];
  onChange: (scenes: AboutWorkScene[]) => void;
}

export const CmsAboutScenesEditor: React.FC<CmsAboutScenesEditorProps> = ({
  scenes,
  onChange,
}) => {
  const handleFieldChange = (
    index: number,
    field: keyof AboutWorkScene,
    value: string
  ) => {
    const next = [...scenes];
    next[index] = { ...next[index], [field]: value };
    onChange(next);
  };

  const handleAddScene = () => {
    onChange([
      ...scenes,
      {
        id: `scene-${Date.now()}`,
        badge: 'Momento ZORVELA',
        title: 'Nueva escena de trabajo',
        caption: 'Describe cómo acompañamos, aplicamos o entregamos nuestros productos.',
        advisorName: 'Equipo ZORVELA',
        image: '',
      },
    ]);
  };

  const handleRemoveScene = (index: number) => {
    onChange(scenes.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4 pt-4 border-t border-stone-200/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Camera className="w-4 h-4 text-orange-600" />
          <div>
            <label className="text-xs font-bold text-stone-800 block">
              Fotos &amp; Escenas Reales del Equipo ("Así Trabajamos")
            </label>
            <span className="text-[11px] text-stone-500">
              Sube fotos de consultoras aplicando tratamientos, entregando pedidos o en reuniones. Se guardan en el servidor.
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleAddScene}
          className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Agregar Escena</span>
        </button>
      </div>

      <div className="space-y-4">
        {scenes.map((scene, idx) => {
          const mediaItems: MediaItem[] = scene.image
            ? [{ id: `scene-img-${scene.id}`, url: scene.image, type: 'image', alt: scene.title }]
            : [];
          return (
            <div
              key={scene.id}
              className="p-4 rounded-2xl bg-stone-50/75 border border-stone-200/80 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                  Escena {String(idx + 1).padStart(2, '0')}
                </span>
                {scenes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveScene(idx)}
                    title="Eliminar escena"
                    className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-semibold text-stone-600 block mb-1">
                    Etiqueta / Momento
                  </label>
                  <input
                    type="text"
                    value={scene.badge}
                    onChange={(e) => handleFieldChange(idx, 'badge', e.target.value)}
                    placeholder="Ej: Asesoría & Aplicación"
                    className="w-full p-2 text-xs rounded-xl border border-stone-200 bg-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-stone-600 block mb-1">
                    Título de la Escena
                  </label>
                  <input
                    type="text"
                    value={scene.title}
                    onChange={(e) => handleFieldChange(idx, 'title', e.target.value)}
                    placeholder="Ej: Demostración paso a paso"
                    className="w-full p-2 text-xs font-semibold rounded-xl border border-stone-200 bg-white"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-stone-600 block mb-1">
                    Consultora / Líder
                  </label>
                  <input
                    type="text"
                    value={scene.advisorName || ''}
                    onChange={(e) => handleFieldChange(idx, 'advisorName', e.target.value)}
                    placeholder="Ej: Yuli Cortés · Directora"
                    className="w-full p-2 text-xs rounded-xl border border-stone-200 bg-white"
                  />
                </div>
              </div>

              <textarea
                rows={2}
                value={scene.caption}
                onChange={(e) => handleFieldChange(idx, 'caption', e.target.value)}
                placeholder="Explica qué muestra esta fotografía..."
                className="w-full p-2 text-xs rounded-xl border border-stone-200 bg-white"
              />

              <div className="p-3 rounded-xl border border-stone-200 bg-white">
                <MediaUploader
                  media={mediaItems}
                  onChange={(next) => handleFieldChange(idx, 'image', next[0]?.url || '')}
                  accept="image"
                  maxFiles={1}
                  subFolder="about"
                  label="Fotografía de la escena"
                  hint="Sube desde celular o PC (se optimiza automáticamente a WebP) o pega una URL."
                  showAlt={false}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
