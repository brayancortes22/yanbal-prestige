import React from 'react';
import { Sliders } from 'lucide-react';
import type { Product, ProductCategorySpecs } from '../../../types';

interface Props {
  category: Product['category'];
  specs: ProductCategorySpecs;
  onChange: (next: ProductCategorySpecs) => void;
}

const inputCls =
  'w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs focus:border-orange-500 focus:outline-none';

const FREE_OF_OPTIONS = [
  'Hipoalergénico',
  '0% Alcohol',
  'Vegano',
  'Sin sal / sulfatos',
  'Sin parabenos',
  'No comedogénico',
  'Testado dermatológicamente',
  'No lágrimas (pediátrico)',
];

/**
 * Muestra únicamente las especificaciones técnicas reales que coinciden en
 * las cartillas para la categoría elegida (Perfumes, Joyería, Maquillaje o Cuidado).
 */
export const ProductCategorySpecsForm: React.FC<Props> = ({ category, specs, onChange }) => {
  const update = <K extends keyof ProductCategorySpecs>(key: K, val: ProductCategorySpecs[K]) => {
    onChange({ ...specs, [key]: val });
  };

  const toggleTag = (tag: string) => {
    const current = specs.freeOfTags || [];
    const next = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag];
    update('freeOfTags', next);
  };

  const isFragrance = category === 'perfumes' || category === 'hombre';
  const isJewelry = category === 'joyeria';
  const isMakeup = category === 'maquillaje';

  return (
    <section className="space-y-3 rounded-2xl border border-stone-200 bg-amber-50/25 p-4">
      <div className="flex items-center gap-2 border-b border-stone-200/70 pb-2 text-xs font-bold text-stone-800">
        <Sliders className="h-4 w-4 text-orange-600" />
        <span>Especificaciones de Cartilla según Categoría</span>
      </div>

      {isFragrance && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[10px] font-semibold text-stone-600">
            Concentración
            <select
              value={specs.concentration || ''}
              onChange={(e) => update('concentration', e.target.value)}
              className={`mt-1 ${inputCls}`}
            >
              <option value="">Seleccionar...</option>
              <option value="Parfum">Parfum (Alta fijación)</option>
              <option value="Eau de Parfum">Eau de Parfum</option>
              <option value="Eau de Toilette">Eau de Toilette</option>
              <option value="Colonia">Colonia / Eau de Cologne</option>
            </select>
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Familia olfativa
            <input
              type="text"
              placeholder="Ej: Floral Ambarado, Maderoso"
              value={specs.olfactoryFamily || ''}
              onChange={(e) => update('olfactoryFamily', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Intensidad
            <select
              value={specs.intensity || ''}
              onChange={(e) => update('intensity', e.target.value)}
              className={`mt-1 ${inputCls}`}
            >
              <option value="">Seleccionar...</option>
              <option value="Muy Alta">Muy Alta</option>
              <option value="Alta">Alta</option>
              <option value="Moderada">Moderada</option>
              <option value="Suave / Fresca">Suave / Fresca</option>
            </select>
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Notas olfativas (3)
            <input
              type="text"
              placeholder="Ej: Yuzu, Cedro, Haba Tonka"
              value={specs.olfactoryNotes || ''}
              onChange={(e) => update('olfactoryNotes', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-600 sm:col-span-2 lg:col-span-4">
            Complementos misma fragancia (capas de perfumación)
            <input
              type="text"
              placeholder="Ej: Jabón + Desodorante + Loción Perfumada + Perfume"
              value={specs.layeringComplements || ''}
              onChange={(e) => update('layeringComplements', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
        </div>
      )}

      {isJewelry && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-[10px] font-semibold text-stone-600">
            Baño / Material
            <input
              type="text"
              placeholder="Ej: Baño de oro 24K, Plata, Rutenio"
              value={specs.platingMaterial || ''}
              onChange={(e) => update('platingMaterial', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Cristales / Piedras
            <input
              type="text"
              placeholder="Ej: Zircones, Perlas barrocas"
              value={specs.stones || ''}
              onChange={(e) => update('stones', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Medidas (cm / mm)
            <input
              type="text"
              placeholder="Ej: Largo 42 a 49 cm · Dije 1.2 cm"
              value={specs.dimensions || ''}
              onChange={(e) => update('dimensions', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Tipo de cierre
            <input
              type="text"
              placeholder="Ej: Poste, Pasador, Snap-in"
              value={specs.closureType || ''}
              onChange={(e) => update('closureType', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
        </div>
      )}

      {isMakeup && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-[10px] font-semibold text-stone-600">
            Zona
            <select
              value={specs.makeupZone || ''}
              onChange={(e) => update('makeupZone', e.target.value)}
              className={`mt-1 ${inputCls}`}
            >
              <option value="">Seleccionar...</option>
              <option value="Rostro">Rostro</option>
              <option value="Ojos">Ojos</option>
              <option value="Cejas">Cejas</option>
              <option value="Labios">Labios</option>
              <option value="Uñas">Uñas</option>
              <option value="Brochas">Brochas / Accesorios</option>
            </select>
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Subtono
            <select
              value={specs.subtone || ''}
              onChange={(e) => update('subtone', e.target.value)}
              className={`mt-1 ${inputCls}`}
            >
              <option value="">Universal / N/A</option>
              <option value="C (Tonos Cálidos)">C (Tonos Cálidos)</option>
              <option value="N (Tonos Neutros)">N (Tonos Neutros)</option>
              <option value="F (Tonos Fríos)">F (Tonos Fríos)</option>
            </select>
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Acabado
            <input
              type="text"
              placeholder="Ej: Hidratante, Matificante, Mate"
              value={specs.finish || ''}
              onChange={(e) => update('finish', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="text-[10px] font-semibold text-stone-600">
            Duración / SPF
            <input
              type="text"
              placeholder="Ej: 12h · SPF 25"
              value={specs.durationHours || ''}
              onChange={(e) => update('durationHours', e.target.value)}
              className={`mt-1 ${inputCls}`}
            />
          </label>
          <label className="flex items-center gap-2 pt-5 text-[11px] font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(specs.waterproof)}
              onChange={(e) => update('waterproof', e.target.checked)}
              className="rounded border-stone-300 text-orange-600"
            />
            <span>A prueba de agua / No transfer</span>
          </label>
        </div>
      )}

      {!isFragrance && !isJewelry && !isMakeup && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-[10px] font-semibold text-stone-600">
              Tipo de piel o cabello
              <input
                type="text"
                placeholder="Ej: Seca-extraseca, Mixta-grasa, Rizos"
                value={specs.skinOrHairType || ''}
                onChange={(e) => update('skinOrHairType', e.target.value)}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="text-[10px] font-semibold text-stone-600">
              Momento / Rutina
              <input
                type="text"
                placeholder="Ej: Día y Noche, Después del baño"
                value={specs.routineMoment || ''}
                onChange={(e) => update('routineMoment', e.target.value)}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="text-[10px] font-semibold text-stone-600">
              Activos principales
              <input
                type="text"
                placeholder="Ej: Ácido Hialurónico, Niacinamida, Uvilla"
                value={specs.keyActives || ''}
                onChange={(e) => update('keyActives', e.target.value)}
                className={`mt-1 ${inputCls}`}
              />
            </label>
            <label className="text-[10px] font-semibold text-stone-600">
              SPF / Filtros
              <input
                type="text"
                placeholder="Ej: SPF 100 · UVA/UVB/Luz Azul"
                value={specs.spfSpectrum || ''}
                onChange={(e) => update('spfSpectrum', e.target.value)}
                className={`mt-1 ${inputCls}`}
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {FREE_OF_OPTIONS.map((tag) => {
              const active = (specs.freeOfTags || []).includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
