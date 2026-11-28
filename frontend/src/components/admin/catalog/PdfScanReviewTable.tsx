import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crop,
  ImagePlus,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Product, PromoType } from '../../../types';
import {
  resolveDraftImage,
  resolveDraftPageImage,
  type ScannedPdfDraft,
} from '../../../utils/pdfProductHeuristics';
import {
  buildSelectedSkuCounts,
  validatePdfDraftRow,
} from '../../../utils/pdfDraftValidator';
import { PdfPageCropperModal } from './PdfPageCropperModal';

interface Props {
  drafts: ScannedPdfDraft[];
  pagePreviews?: Record<number, string>;
  campaignId?: string;
  existingBySku?: Map<string, Product>;
  onChangeDrafts: (next: ScannedPdfDraft[]) => void;
}

const CATEGORIES: Array<{ id: Product['category']; label: string }> = [
  { id: 'rostro', label: 'Tratamiento Facial' },
  { id: 'solar', label: 'Protección Solar' },
  { id: 'perfumes', label: 'Perfumería Fina' },
  { id: 'maquillaje', label: 'Maquillaje' },
  { id: 'joyeria', label: 'Joyería Fina' },
  { id: 'cuidado', label: 'Cuidado Personal' },
  { id: 'hombre', label: 'Mundo Hombre' },
  { id: 'ninos', label: 'Bebés & Niños' },
];

const cellInput =
  'w-full rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px] focus:border-orange-500 focus:outline-none';

/**
 * Tabla editable estilo hoja de cálculo (Excel) para validar SKUs, nombres,
 * precios, promociones y fotos extraídas del PDF antes de la carga masiva final.
 */
export const PdfScanReviewTable: React.FC<Props> = ({
  drafts,
  pagePreviews,
  campaignId = '',
  existingBySku,
  onChangeDrafts,
}) => {
  const [filterMode, setFilterMode] = useState<
    'all' | 'new' | 'existing' | 'errors' | 'review' | 'promos' | 'selected'
  >('all');
  const [query, setQuery] = useState('');
  const [inspectingUid, setInspectingUid] = useState<string | null>(null);

  const selectedSkuCounts = useMemo(() => buildSelectedSkuCounts(drafts), [drafts]);
  const validationByUid = useMemo(() => {
    const map = new Map<string, ReturnType<typeof validatePdfDraftRow>>();
    drafts.forEach((d) => {
      map.set(d.uid, validatePdfDraftRow(d, campaignId, d.selected ? selectedSkuCounts : undefined));
    });
    return map;
  }, [drafts, campaignId, selectedSkuCounts]);

  const visibleDrafts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drafts.filter((d) => {
      const val = validationByUid.get(d.uid);
      const isExisting = Boolean(existingBySku?.has(d.code.trim().toUpperCase()));
      if (filterMode === 'new' && isExisting) return false;
      if (filterMode === 'existing' && !isExisting) return false;
      if (filterMode === 'errors' && (!val || val.valid)) return false;
      if (filterMode === 'review' && d.confidence !== 'review' && val?.valid) return false;
      if (filterMode === 'promos' && d.promoType === 'ninguna' && d.pageKind !== 'promocion_combo') return false;
      if (filterMode === 'selected' && !d.selected) return false;
      if (!q) return true;
      return `${d.code} ${d.name} ${d.brandLine} p.${d.pageNumber}`.toLowerCase().includes(q);
    });
  }, [drafts, filterMode, query, validationByUid, existingBySku]);

  const updateRow = (uid: string, patch: Partial<ScannedPdfDraft>) => {
    onChangeDrafts(drafts.map((d) => (d.uid === uid ? { ...d, ...patch } : d)));
  };

  const toggleAllVisible = (checked: boolean) => {
    const visibleSet = new Set(visibleDrafts.map((v) => v.uid));
    onChangeDrafts(drafts.map((d) => (visibleSet.has(d.uid) ? { ...d, selected: checked } : d)));
  };

  const handleImageFile = (uid: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      updateRow(uid, {
        imageDataUrl: String(reader.result),
        customImageUrl: '',
        imageMode: 'custom_upload',
        confidence: 'high',
        reviewReason: undefined,
      });
    };
    reader.readAsDataURL(file);
  };

  const inspectingDraft = drafts.find((d) => d.uid === inspectingUid) || null;
  const allVisibleChecked = visibleDrafts.length > 0 && visibleDrafts.every((d) => d.selected);
  const errorRowsCount = drafts.filter((d) => !validationByUid.get(d.uid)?.valid).length;
  const reviewCount = drafts.filter((d) => d.confidence === 'review' || !validationByUid.get(d.uid)?.valid).length;
  const croppedCount = drafts.filter((d) => d.imageMode === 'manual_crop' || d.imageMode === 'custom_upload').length;
  const existingRowsCount = drafts.filter((d) => existingBySku?.has(d.code.trim().toUpperCase())).length;
  const newRowsCount = drafts.length - existingRowsCount;
  const selectedExistingCount = drafts.filter(
    (d) => d.selected && existingBySku?.has(d.code.trim().toUpperCase())
  ).length;

  const uncheckExisting = () => {
    if (!existingBySku) return;
    onChangeDrafts(
      drafts.map((d) =>
        existingBySku.has(d.code.trim().toUpperCase()) ? { ...d, selected: false } : d
      )
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Todos (${drafts.length})` },
            { id: 'new', label: `Nuevos (${newRowsCount})` },
            ...(existingRowsCount > 0
              ? [{ id: 'existing', label: `Ya en catálogo (${existingRowsCount})` }]
              : []),
            { id: 'errors', label: `Con error obligatorio (${errorRowsCount})` },
            { id: 'review', label: `Por revisar (${reviewCount})` },
            { id: 'promos', label: 'Promociones / Combos' },
            { id: 'selected', label: `Seleccionados (${drafts.filter((d) => d.selected).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                filterMode === tab.id
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
          {selectedExistingCount > 0 && (
            <button
              type="button"
              onClick={uncheckExisting}
              className="rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
              title="Desmarca los SKUs que ya existen en el catálogo para importar únicamente productos nuevos"
            >
              Omitir ya existentes ({selectedExistingCount})
            </button>
          )}
          <span className="rounded-xl bg-stone-100 px-2.5 py-1.5 text-[11px] font-medium text-stone-600">
            Fotos recortadas: <strong>{croppedCount}</strong> / {drafts.length}
          </span>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2" />
          <input
            type="text"
            placeholder="Filtrar SKU, nombre o pág..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-stone-50 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      <div className="overflow-x-auto max-h-[58vh] rounded-2xl border border-stone-200">
        <table className="w-full text-left text-[11px] min-w-[1260px]">
          <thead className="sticky top-0 z-10 bg-stone-100 text-[10px] font-bold uppercase text-stone-600 border-b border-stone-200">
            <tr>
              <th className="p-2 text-center w-9">
                <input
                  type="checkbox"
                  checked={allVisibleChecked}
                  onChange={(e) => toggleAllVisible(e.target.checked)}
                  aria-label="Seleccionar todos"
                />
              </th>
              <th className="p-2 w-14">Pág.</th>
              <th className="p-2 w-36">Imagen / Recorte</th>
              <th className="p-2 min-w-[96px]">SKU *</th>
              <th className="p-2 min-w-[230px]">Nombre *</th>
              <th className="p-2 min-w-[140px]">Categoría</th>
              <th className="p-2 min-w-[115px]">Línea</th>
              <th className="p-2 min-w-[108px]">Precio (COP) *</th>
              <th className="p-2 min-w-[100px]">P. Normal</th>
              <th className="p-2 min-w-[105px]">P. Cap. (Priv.)</th>
              <th className="p-2 min-w-[105px]">Promoción</th>
              <th className="p-2 min-w-[130px]">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 bg-white">
            {visibleDrafts.map((row) => {
              const thumbSrc = resolveDraftImage(row, pagePreviews);
              const isCropped = row.imageMode === 'manual_crop';
              const isCustom = row.imageMode === 'custom_upload';
              const rowVal = validationByUid.get(row.uid);
              const hasBlockingError = Boolean(rowVal && !rowVal.valid);
              return (
                <tr
                  key={row.uid}
                  className={
                    hasBlockingError
                      ? 'bg-rose-50/50'
                      : row.confidence === 'review'
                        ? 'bg-amber-50/35'
                        : ''
                  }
                >
                  <td className="p-2 text-center">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={(e) => updateRow(row.uid, { selected: e.target.checked })}
                      aria-label={`Incluir SKU ${row.code}`}
                    />
                  </td>
                  <td className="p-2 whitespace-nowrap font-mono text-stone-500">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-stone-800">p.{row.pageNumber}</span>
                        {row.calloutNumber != null && (
                          <span
                            title={`Número señalador #${row.calloutNumber} en la cartilla`}
                            className="inline-flex items-center rounded bg-orange-100 px-1 py-0.5 text-[9px] font-bold text-orange-800"
                          >
                            #{row.calloutNumber}
                          </span>
                        )}
                        {row.pageKind === 'promocion_combo' && (
                          <span className="inline-flex items-center text-[9px] font-bold text-orange-600">
                            <Sparkles className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      {(row.pageProductCount ?? 1) > 1 && (
                        <span className="text-[9px] font-sans font-semibold text-stone-400">
                          {row.pageProductCount} refs/pág
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInspectingUid(row.uid)}
                        className="relative group h-12 w-12 rounded-lg border border-stone-200 overflow-hidden bg-white shrink-0 cursor-pointer"
                        title="Abrir página completa y recortar foto del producto"
                      >
                        {thumbSrc && (
                          <img
                            src={thumbSrc}
                            alt={row.name}
                            className="h-full w-full object-contain"
                          />
                        )}
                        <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                          <Crop className="w-3.5 h-3.5" />
                        </span>
                      </button>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => setInspectingUid(row.uid)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold cursor-pointer border ${
                            isCropped
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : isCustom
                                ? 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                                : 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100'
                          }`}
                        >
                          <Crop className="w-3 h-3" />
                          <span>{isCropped ? 'Recortada' : isCustom ? 'Foto propia' : 'Recortar'}</span>
                        </button>
                        <label
                          className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-0.5 text-[10px] font-medium text-stone-500 hover:bg-stone-100"
                          title="Subir foto desde tu dispositivo"
                        >
                          <ImagePlus className="w-2.5 h-2.5" />
                          <span>Subir</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleImageFile(row.uid, f);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </td>
                <td className="p-1.5">
                  <input
                    type="text"
                    value={row.code}
                    onChange={(e) => updateRow(row.uid, { code: e.target.value.toUpperCase() })}
                    className={`font-mono font-bold ${cellInput}`}
                  />
                </td>
                <td className="p-1.5">
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateRow(row.uid, { name: e.target.value })}
                    className={cellInput}
                  />
                </td>
                <td className="p-1.5">
                  <select
                    value={row.category}
                    onChange={(e) => updateRow(row.uid, { category: e.target.value as Product['category'] })}
                    className={cellInput}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </td>
                <td className="p-1.5">
                  <input
                    type="text"
                    value={row.brandLine}
                    onChange={(e) => updateRow(row.uid, { brandLine: e.target.value })}
                    className={cellInput}
                  />
                </td>
                <td className="p-1.5">
                  <input
                    type="number"
                    min={0}
                    value={row.price || ''}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      updateRow(row.uid, {
                        price: val,
                        confidence: val > 0 ? 'high' : 'review',
                        reviewReason: val > 0 ? undefined : 'Verificar precio',
                      });
                    }}
                    className={`font-semibold ${cellInput}`}
                  />
                </td>
                <td className="p-1.5">
                  <input
                    type="number"
                    min={0}
                    value={row.originalPrice ?? ''}
                    onChange={(e) =>
                      updateRow(row.uid, { originalPrice: e.target.value ? Number(e.target.value) : null })
                    }
                    className={cellInput}
                  />
                </td>
                <td className="p-1.5">
                  <input
                    type="number"
                    min={0}
                    value={row.capitalizationPrice ?? ''}
                    onChange={(e) =>
                      updateRow(row.uid, { capitalizationPrice: e.target.value ? Number(e.target.value) : null })
                    }
                    placeholder="Opcional"
                    className={cellInput}
                  />
                </td>
                <td className="p-1.5">
                  <select
                    value={row.promoType}
                    onChange={(e) => updateRow(row.uid, { promoType: e.target.value as PromoType })}
                    className={cellInput}
                  >
                    <option value="ninguna">Normal</option>
                    <option value="descuento">Descuento</option>
                    <option value="combo">Combo</option>
                    <option value="dos_por_uno">2x1</option>
                    <option value="con_obsequio">Obsequio</option>
                    <option value="compra_especial">Condic.</option>
                  </select>
                </td>
                <td className="p-2 whitespace-nowrap">
                  {(() => {
                    const existingProd = existingBySku?.get(row.code.trim().toUpperCase());
                    if (hasBlockingError && rowVal) {
                      return (
                        <span
                          title={rowVal.blockingErrors.join(' | ')}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200 max-w-[210px] truncate"
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" /> {rowVal.blockingErrors[0]}
                        </span>
                      );
                    }
                    return (
                      <div className="flex flex-col gap-0.5 items-start">
                        {existingProd ? (
                          <span
                            title={`Ya existe en catálogo: "${existingProd.name}" ($${existingProd.price.toLocaleString('es-CO')})`}
                            className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-800 border border-sky-200"
                          >
                            Actualizará existente
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" /> {row.aiExtracted ? 'Nuevo (IA)' : 'Nuevo'}
                          </span>
                        )}
                        {rowVal && rowVal.warnings.length > 0 && (
                          <span
                            title={rowVal.warnings.join(' | ')}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9px] font-semibold text-amber-800 border border-amber-200 max-w-[210px] truncate"
                          >
                            <AlertTriangle className="w-2.5 h-2.5 shrink-0" /> {rowVal.warnings[0]}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {inspectingDraft && (
        <PdfPageCropperModal
          draft={inspectingDraft}
          fullPageSrc={resolveDraftPageImage(inspectingDraft, pagePreviews)}
          currentImageSrc={resolveDraftImage(inspectingDraft, pagePreviews)}
          onSaveCrop={(croppedDataUrl) =>
            updateRow(inspectingDraft.uid, {
              imageDataUrl: croppedDataUrl,
              customImageUrl: '',
              imageMode: 'manual_crop',
              confidence: inspectingDraft.price > 0 ? 'high' : 'review',
              reviewReason: inspectingDraft.price > 0 ? undefined : 'Verificar precio',
            })
          }
          onUseFullPage={() =>
            updateRow(inspectingDraft.uid, {
              imageDataUrl: '',
              customImageUrl: '',
              imageMode: 'full_page',
            })
          }
          onUploadExternal={(file) => handleImageFile(inspectingDraft.uid, file)}
          onClose={() => setInspectingUid(null)}
        />
      )}
    </div>
  );
};
