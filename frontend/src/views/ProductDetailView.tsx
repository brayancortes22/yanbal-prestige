import React, { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { ProductGalleryZoom } from '../components/product/ProductGalleryZoom';
import { ProductPurchaseBox } from '../components/product/ProductPurchaseBox';
import { ProductDermoTabs } from '../components/product/ProductDermoTabs';
import { RelatedProducts } from '../components/product/RelatedProducts';

export const ProductDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products } = useConfig();

  const product = products.find(
    (p) => p.id === id || p.code.toLowerCase() === id?.toLowerCase()
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  if (!product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-8 bg-brand-cream text-center space-y-4">
        <h2 className="font-editorial text-2xl font-bold text-stone-900 dark:text-[#FAF8F5]">Referencia No Encontrada</h2>
        <p className="text-xs text-stone-500 dark:text-stone-300 max-w-sm">
          El producto solicitado no existe o fue descontinuado de la campaña oficial.
        </p>
        <button
          onClick={() => navigate('/catalogo')}
          className="px-5 py-2.5 rounded-full bg-stone-900 dark:bg-brand-gold-soft dark:text-stone-950 text-white text-xs font-semibold cursor-pointer"
        >
          Regresar al Catálogo
        </button>
      </div>
    );
  }

  return (
    <div className="relative py-8 bg-brand-cream min-h-[85vh] animate-fadeIn overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-45 dark:hidden"
        style={{
          backgroundImage: 'url(/images/home/hero-bokeh-silk.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 0%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none hidden dark:block absolute inset-x-0 top-0 h-80 opacity-55"
        style={{
          backgroundImage: 'url(/images/home/chapter-nocturnal-bokeh.webp)',
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 0%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,1) 0%, transparent 100%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Navegación y Breadcrumbs */}
        <div className="specular-glass-warm rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-500 dark:text-stone-300">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Link to="/" className="hover:text-stone-900 dark:hover:text-white transition-colors">Inicio</Link>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <Link to="/catalogo" className="hover:text-stone-900 dark:hover:text-white transition-colors">Catálogo</Link>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-brand-apricot-dark dark:text-brand-gold-soft font-semibold">{product.categoryLabel}</span>
            <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
            <span className="text-stone-900 dark:text-[#FAF8F5] font-bold truncate max-w-[200px]">{product.name}</span>
          </div>

          <button
            onClick={() => navigate('/catalogo')}
            className="self-start sm:self-auto inline-flex items-center gap-1 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al Catálogo</span>
          </button>
        </div>

        {/* Ficha Principal: Galería con Zoom Óptico + Caja de Compra */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-6">
            <ProductGalleryZoom product={product} />
          </div>

          <div className="lg:col-span-6">
            <ProductPurchaseBox product={product} />
          </div>
        </div>

        {/* Información Dermocosmética & Rutina */}
        <ProductDermoTabs product={product} />

        {/* Productos Relacionados */}
        <RelatedProducts currentProduct={product} />

      </div>
    </div>
  );
};
