import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfig } from '../../context/ConfigContext';
import type { Product } from '../../types';

interface Props {
  currentProduct: Product;
}

export const RelatedProducts: React.FC<Props> = ({ currentProduct }) => {
  const navigate = useNavigate();
  const { products } = useConfig();

  const explicitIds = new Set((currentProduct.relatedProducts || []).map((r) => r.relatedId));
  const explicitReasonMap = new Map(
    (currentProduct.relatedProducts || []).map((r) => [r.relatedId, r.reason])
  );
  const explicitProducts = products.filter((p) => p.active && explicitIds.has(p.id));
  const fallbackProducts = products.filter(
    (p) => p.active && p.id !== currentProduct.id && !explicitIds.has(p.id) && (p.category === currentProduct.category || p.isTop)
  );
  const related = [...explicitProducts, ...fallbackProducts].slice(0, 4);

  if (related.length === 0) return null;

  return (
    <div className="space-y-6 pt-12 border-t border-[#E6DACD] dark:border-white/10">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-brand-apricot-dark dark:text-brand-gold-soft block">
            {explicitProducts.length > 0 ? 'Combo & Sinergia Recomendada' : 'Rutina Complementaria'}
          </span>
          <h3 className="font-editorial text-2xl font-bold text-stone-900 dark:text-[#FAF8F5]">
            {explicitProducts.length > 0 ? 'Combínalo para Mejores Resultados' : 'Completa tu Tratamiento'}
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {related.map((prod) => (
          <div
            key={prod.id}
            onClick={() => {
              navigate(`/producto/${prod.id}`);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group card-luxury p-3 rounded-2xl border border-[#EADFD3] dark:border-white/15 cursor-pointer flex flex-col justify-between space-y-3"
          >
            <div className="aspect-square rounded-xl overflow-hidden bg-[#F5EFE8] dark:bg-[#261618]">
              <img
                src={prod.image}
                alt={prod.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>

            <div>
              <span className="text-[10px] text-brand-apricot-dark dark:text-brand-gold-soft font-semibold uppercase block truncate">
                {prod.categoryLabel}
              </span>
              <h4 className="font-editorial text-xs font-bold text-stone-900 dark:text-[#FAF8F5] line-clamp-1 group-hover:text-brand-apricot dark:group-hover:text-brand-gold-soft transition-colors">
                {prod.name}
              </h4>
              {explicitReasonMap.get(prod.id) && (
                <p className="text-[10px] text-stone-500 dark:text-stone-300 line-clamp-2 mt-0.5 leading-snug">
                  {explicitReasonMap.get(prod.id)}
                </p>
              )}
              <span className="text-xs font-bold text-stone-900 dark:text-[#FAF8F5] mt-1 block">
                ${prod.price.toLocaleString('es-CO')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
