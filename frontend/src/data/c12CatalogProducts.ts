import type { Product } from '../types';
import { CATEGORY_LABEL_MAP } from './categories';

interface SeedTuple {
  code: string;
  name: string;
  category: Product['category'];
  price: number;
  originalPrice?: number;
  image: string;
  badge?: string;
  description: string;
  tip: string;
}

const IMG = {
  rostro: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
  solar: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
  perfumes: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
  maquillaje: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
  joyeria: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80',
  cuidado: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80',
  hombre: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80',
  ninos: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=800&q=80',
};

const TUPLES: SeedTuple[] = [
  { code: '2042', name: 'Cielo EDL Eau de Parfum 50 ml', category: 'perfumes', price: 101000, originalPrice: 202000, image: IMG.perfumes, badge: '50% dscto.', description: 'Aroma floral luminoso de alta fijación.', tip: 'Oferta destacada Campaña C12.' },
  { code: '79968', name: 'Set Ccori (Parfum + Loción + Desodorante)', category: 'perfumes', price: 146500, originalPrice: 327000, image: IMG.perfumes, badge: 'Set 55% dscto.', description: 'Estuche navideño completo Ccori.', tip: 'Regalo ideal con 55% de ahorro.' },
  { code: '33', name: 'Genactive Sérum Reafirmante Antigravedad 30 ml', category: 'rostro', price: 170000, originalPrice: 262000, image: IMG.rostro, badge: '35% dscto.', description: 'Redefine el óvalo facial con biotecnología.', tip: 'Aplicar mañana y noche.' },
  { code: '331', name: 'Total Block Ultraprotección SPF 100 80 g', category: 'solar', price: 54500, originalPrice: 109000, image: IMG.solar, badge: '50% dscto.', description: 'Defensa total UVA, UVB, Luz Azul e IR.', tip: 'Reaplicar cada 2-4 horas.' },
  { code: '5187', name: 'Base Líquida Hidratante / Matificante (1N-6N)', category: 'maquillaje', price: 60500, originalPrice: 110000, image: IMG.maquillaje, badge: '45% dscto.', description: 'Cobertura modulable en tonos 1N a 6N.', tip: 'Indica tu tono y acabado en notas.' },
  { code: '43846', name: 'Sortija Brilia Baño Oro 24K (Tallas 6 a 9)', category: 'joyeria', price: 107900, originalPrice: 134900, image: IMG.joyeria, badge: 'Elegir Talla', description: 'Anillo con cristales europeos baño oro 24K.', tip: 'Selecciona talla 6, 7, 8 o 9.' },
  { code: '802', name: 'Biomilk Orquídea Exótica Crema Corporal 750 ml', category: 'cuidado', price: 44500, originalPrice: 89000, image: IMG.cuidado, badge: '50% dscto.', description: 'Nutrición corporal con probióticos de yogurt.', tip: 'Tamaño familiar 750 ml.' },
  { code: '2043', name: 'Solo EDL Parfum Hombre 80 ml', category: 'hombre', price: 119000, originalPrice: 238000, image: IMG.hombre, badge: '50% dscto.', description: 'Fragancia masculina amaderada especiada.', tip: 'Top ventas línea masculina.' },
  { code: '736', name: 'Yanbal Baby Colonia Libre de Alcohol 200 ml', category: 'ninos', price: 34000, originalPrice: 68000, image: IMG.ninos, badge: '50% dscto.', description: 'Colonia hipoalergénica suave con manzanilla.', tip: 'Ideal para bebés y niños.' },
  { code: '8', name: 'Hidratante Rejuvenecedor SPF 20 Elixir de Vida', category: 'rostro', price: 139000, originalPrice: 215000, image: IMG.rostro, badge: '35% dscto.', description: 'Complejo Vid+ para luminosidad y firmeza facial diaria.', tip: 'Usar cada mañana después del sérum.' },
  { code: '2200', name: 'Temptation Eau de Parfum Mujer 50 ml', category: 'perfumes', price: 98000, originalPrice: 196000, image: IMG.perfumes, badge: 'Con obsequio', description: 'Notas seductoras de rosa búlgara, clavo y sándalo.', tip: 'Incluye loción hidratante perfumada en campaña.' },
  { code: '4718', name: 'Hydra-Lip Labial Larga Duración 2x1', category: 'maquillaje', price: 48000, originalPrice: 96000, image: IMG.maquillaje, badge: '2x1 Especial', description: 'Hidratación profunda con ácido hialurónico y ceramidas.', tip: 'Combina Caramel Nude, Amore Rojo o Capuccino.' },
  { code: '725', name: 'Total Block Kids SPF 100 Resistente al Agua 140 g', category: 'solar', price: 69000, originalPrice: 118000, image: IMG.solar, badge: '40% dscto.', description: 'Protección solar pediátrica dermatológicamente probada.', tip: 'Fórmula sin lágrimas, textura ligera.' },
  { code: '43560', name: 'Dije Dorezzi Inicial Baño Oro 24K', category: 'joyeria', price: 64900, originalPrice: 89900, image: IMG.joyeria, badge: 'Personalizable', description: 'Dije clásico con cristal brillante e inicial dorada.', tip: 'Elige tu letra favorita en variantes.' },
  { code: '1809', name: 'Aqua Fix Gel Hidratante Facial Refrescante 50 g', category: 'rostro', price: 79000, originalPrice: 132000, image: IMG.rostro, badge: '40% dscto.', description: 'Hidratación intensa 48h con textura oil-free ultra ligera.', tip: 'Ideal para clima cálido y piel mixta o grasa.' },
  { code: '2037', name: 'Ohm Now Eau de Toilette Hombre 100 ml', category: 'hombre', price: 109000, originalPrice: 218000, image: IMG.hombre, badge: '50% dscto.', description: 'Aroma herbal amaderado con toronja y vetiver.', tip: 'Perfecto para uso diario y regalos.' },
  { code: '2187', name: 'Batido Hidratante Corporal Colonia - Apple 200 ml', category: 'cuidado', price: 46000, originalPrice: 76000, image: IMG.cuidado, badge: 'Nuevo C12', description: 'Crema corporal batida aroma manzana verde fresca.', tip: 'Absorción rápida sin sensación pegajosa.' },
  { code: '6249', name: 'Rímel Mega Full Size A Prueba de Agua 2x1', category: 'maquillaje', price: 52000, originalPrice: 104000, image: IMG.maquillaje, badge: '2x1 C12', description: 'Alargamiento extremo y definición hasta por 12 horas.', tip: 'Disponible en versión waterproof y fácil retirado.' },
];

export const c12FallbackProducts: Product[] = TUPLES.map((item) => ({
  id: `c12-${item.code.toLowerCase()}`,
  code: item.code,
  name: item.name,
  category: item.category,
  categoryLabel: CATEGORY_LABEL_MAP[item.category],
  price: item.price,
  originalPrice: item.originalPrice,
  image: item.image,
  description: item.description,
  isTop: true,
  badge: item.badge,
  usageSteps: ['Paso 1: Usar según indicaciones de etiqueta.', 'Paso 2: Consultar variantes con tu asesora Zorvela.'],
  consultantTip: item.tip,
  active: true,
}));
