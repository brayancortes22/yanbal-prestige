import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfig } from '../../context/ConfigContext';
import { BotanicalChapterCard } from './BotanicalChapterCard';

/**
 * Capítulos botánicos continuos de las líneas emblemáticas Yanbal.
 * Fluye directamente desde el Hero sin bandas intermedias que interfieran con
 * la coreografía del frasco flotante y conserva `bestSellers` reales del CMS/BD.
 */
export const LineAccordion: React.FC = () => {
  const { linesAccordion, products, orders } = useConfig();
  const navigate = useNavigate();

  const bestSellers = useMemo(() => {
    const unitsByProduct = new Map<string, number>();
    for (const order of orders) {
      if (order.deliveryStatus === 'cancelado' || order.paymentStatus === 'anulada') continue;
      for (const item of order.items) {
        unitsByProduct.set(
          item.productId,
          (unitsByProduct.get(item.productId) || 0) + item.quantity
        );
      }
    }

    const map = new Map<string, (typeof products)[number] | undefined>();
    for (const line of linesAccordion) {
      const categoryProducts = products.filter(
        (product) => product.active && product.category === line.categoryFilter
      );

      if (line.pinnedProductId) {
        map.set(
          line.id,
          products.find((product) => product.id === line.pinnedProductId)
        );
        continue;
      }

      const ranked = [...categoryProducts].sort(
        (a, b) => (unitsByProduct.get(b.id) || 0) - (unitsByProduct.get(a.id) || 0)
      );
      map.set(line.id, ranked[0]);
    }
    return map;
  }, [linesAccordion, products, orders]);

  const handleExploreLine = (category: string) => {
    navigate(`/catalogo?cat=${category}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectProduct = (productId: string) => {
    navigate(`/producto/${productId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpLine = (lineId: string) => {
    const target = document.getElementById(`linea-${lineId}`);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section aria-label="Líneas Emblemáticas Yanbal" className="bg-brand-cream">
      {linesAccordion.map((line, idx) => (
        <BotanicalChapterCard
          key={line.id}
          line={line}
          index={idx}
          allLines={linesAccordion}
          bestSeller={bestSellers.get(line.id)}
          onJumpLine={handleJumpLine}
          onExploreLine={handleExploreLine}
          onSelectProduct={handleSelectProduct}
        />
      ))}
    </section>
  );
};
