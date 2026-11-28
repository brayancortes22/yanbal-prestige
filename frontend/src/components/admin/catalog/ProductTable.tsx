import React, { useState } from 'react';
import { Tag, Power, Edit3, Trash2, ChevronLeft, ChevronRight, Images } from 'lucide-react';
import type { Product } from '../../../types';

interface Props {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (id: string, name: string) => void;
  onToggle: (id: string) => void;
}

const ITEMS_PER_PAGE = 12;

export const ProductTable: React.FC<Props> = ({ products, onEdit, onDelete, onToggle }) => {
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(products.length / ITEMS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const visible = products.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  return (
    <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs overflow-hidden">
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 z-10 bg-stone-50/95 backdrop-blur text-stone-500 font-semibold border-b border-stone-200 shadow-2xs">
            <tr>
              <th className="p-4">Código / SKU</th>
              <th className="p-4">Producto</th>
              <th className="p-4">Categoría</th>
              <th className="p-4">Precio COP</th>
              <th className="p-4">Estado Stock</th>
              <th className="p-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {visible.map((product) => (
              <tr key={product.id} className="hover:bg-stone-50/60 transition-colors">
                <td className="p-4 font-mono font-bold text-amber-700 bg-amber-50/30 whitespace-nowrap">
                  <Tag className="w-3 h-3 inline mr-1 text-amber-600" />
                  {product.code}
                </td>
                <td className="p-4 font-semibold text-stone-900 max-w-[360px]">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-10 h-10 rounded-xl object-cover border border-stone-100 shrink-0"
                    />
                    <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                      <span className={`truncate max-w-[260px] ${!product.active ? 'line-through text-stone-400' : ''}`}>
                        {product.name}
                      </span>
                      {product.promoType && product.promoType !== 'ninguna' && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-[9px] font-bold text-amber-800 uppercase shrink-0">
                          {product.promoType === 'dos_por_uno' ? '2x1' : product.promoType === 'con_obsequio' ? '+ Obsequio' : product.promoType}
                        </span>
                      )}
                      {!product.isPermanent && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-orange-50 border border-orange-200 text-[9px] font-semibold text-orange-700 max-w-[190px] truncate">
                          {product.campaignName || 'Temporada'}
                        </span>
                      )}
                      {product.media && product.media.length > 1 && (
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-stone-100 text-[10px] font-bold text-stone-500 shrink-0"
                          title={`${product.media.length} archivos en la galería`}
                        >
                          <Images className="w-3 h-3" />
                          {product.media.length}
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="p-4 capitalize text-stone-600">{product.category}</td>
                <td className="p-4 font-bold text-stone-900">
                  ${product.price.toLocaleString('es-CO')}
                </td>
                <td className="p-4">
                  <div className="flex flex-col gap-1 items-start">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        product.active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-stone-100 text-stone-500 border-stone-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          product.active ? 'bg-emerald-500' : 'bg-stone-400'
                        }`}
                      />
                      {product.active ? 'En Catálogo' : 'Pausado'}
                    </span>
                    {typeof product.stock === 'number' && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          product.stock <= 0
                            ? 'bg-rose-100 text-rose-700'
                            : product.stock <= (product.minStockAlert ?? 3)
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {product.stock <= 0 ? 'Agotado (0)' : `Stock: ${product.stock}`}
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-4 text-right space-x-1 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onToggle(product.id)}
                    className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                    title={product.active ? 'Pausar referencia' : 'Activar referencia'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="p-1.5 text-stone-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                    title="Editar datos y fotos"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(product.id, product.name)}
                    className="p-1.5 text-stone-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Eliminar del catálogo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {products.length === 0 && (
        <div className="p-10 text-center text-xs text-stone-400">
          No hay referencias que coincidan con los filtros aplicados.
        </div>
      )}

      <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
        <span>
          Mostrando {visible.length} de {products.length} referencias
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage(Math.max(page - 1, 1))}
            disabled={page === 1}
            className="p-1.5 rounded-lg border border-stone-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 py-1 rounded-lg bg-white border border-stone-200 font-semibold text-stone-900">
            Pág. {page} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage(Math.min(page + 1, totalPages))}
            disabled={page === totalPages}
            className="p-1.5 rounded-lg border border-stone-200 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
