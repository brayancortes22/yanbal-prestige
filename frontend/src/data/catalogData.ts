import type { Product, LineAccordionItem, EventItem, HeroSlide, DigitalCatalogConfig, VideoTipItem } from '../types';
import { BRAND_CONFIG } from './brandConfig';
import { c12FallbackProducts } from './c12CatalogProducts';

export const productsData: Product[] = c12FallbackProducts;

export const heroSlidesData: HeroSlide[] = [
  {
    id: 'slide-1',
    title: 'NUEVO GENACTIVE',
    subtitle: 'SÉRUM FILLER ANTIARRUGAS',
    desc: 'Rellena líneas de expresión y reactiva la producción dérmica con Ácido Hialurónico biotecnológico.',
    badge: 'Lanzamiento Exclusivo',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1200&q=80',
    active: true,
  },
  {
    id: 'slide-2',
    title: 'TOTAL BLOCK SPF 100',
    subtitle: 'ULTRAPROTECCIÓN TOTAL',
    desc: 'Protección clínica multipantalla contra rayos UVA, UVB, Luz Azul e Infrarrojo.',
    badge: 'Línea N°1 en Latinoamérica',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80',
    active: true,
  }
];

export const linesAccordionData: LineAccordionItem[] = [
  {
    id: 'line-solar',
    title: 'Total Block Ultraprotección',
    tagline: 'Defensa Clínica Multirradiación',
    description: 'La línea líder en Latinoamérica contra rayos UVA, UVB, Luz Azul y radicales libres con acabado no graso.',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
    claims: ['SPF 100 y Protección IR', '100% Sin Residuo Blanco', 'Resistente al Agua y Sudor'],
    categoryFilter: 'solar'
  },
  {
    id: 'line-rostro',
    title: 'Sentiva Extracto Divino',
    tagline: 'Ciencia Botánica de Alta Potencia',
    description: 'Innovación antiedad inspirada en la biodiversidad andina para reactivar la producción natural de colágeno.',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80',
    claims: ['Cáliz de Uvilla 100% puro', 'Firmeza en 14 días', 'Acción Antiglicación'],
    categoryFilter: 'rostro'
  },
  {
    id: 'line-perfumes',
    title: 'Alta Perfumería Ccori',
    tagline: 'Creaciones Exclusivas de Grasse',
    description: 'Fragancias memorables elaboradas con aceites esenciales de la más alta concentración y fijación prolongada.',
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80',
    claims: ['Concentración Parfum', 'Hasta 16 Horas de Fijación', 'Diseño de Botella Joya'],
    categoryFilter: 'perfumes'
  },
  {
    id: 'line-joyeria',
    title: 'Joyería Artesanal Yanbal',
    tagline: 'Baño de Oro Puro & Cristales',
    description: 'Piezas exclusivas con metales preciosos hipoalergénicos diseñadas por maestros orfebres en Colombia.',
    image: 'https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=800&q=80',
    claims: ['Baño Oro 24K', 'Hipoalergénico 100%', 'Garantía de Brillo'],
    categoryFilter: 'joyeria'
  }
];

export const digitalCatalogData: DigitalCatalogConfig = {
  badge: 'Campaña C12 · 2026 (7 Nov – 4 Dic)',
  title: 'Explora Nuestro',
  titleHighlight: 'Catálogo Web C12',
  description:
    'Explora las ofertas reales de Navidad Yanbal directamente en nuestra vitrina web: filtra por categoría, elige tonos o tallas y compra en línea con asesoría personalizada.',
  coverImage: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80',
  specialEditionText: 'Navidad Yanbal C12 · Precios Especiales',
  discountText: BRAND_CONFIG.defaultCampaign.discountText,
  catalogPdfUrl: '',
};

export const videoTipsData: VideoTipItem[] = [
  {
    id: 'v1',
    title: 'Elixir de Vida: Rutina Anti-Edad',
    duration: '1:45 min',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80',
    description: 'Aprende los masajes linfáticos para maximizar la absorción de la crema rejuvenecedora.',
    active: true,
  },
  {
    id: 'v2',
    title: 'Extracto Divino: Cáliz de Uvilla',
    duration: '2:10 min',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    description: 'El secreto botánico andino para restaurar la densidad dérmica en pieles maduras.',
    active: true,
  },
  {
    id: 'v3',
    title: 'Aqua Fix: Hidratación Profunda',
    duration: '1:30 min',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    description: 'Fórmula en gel ultraligero con triple ácido hialurónico para piel fresca y luminosa.',
    active: true,
  }
];

export const eventsData: EventItem[] = [
  {
    id: 'ev-1',
    title: 'Masterclass Automaquillaje Glow & Piel Madura',
    date: 'Sábado, 14 de Noviembre',
    time: '3:00 PM - 5:30 PM',
    modality: 'Presencial',
    location: 'Sede Yanbal Norte / Salón de Belleza Prestige',
    image: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=600&q=80',
    description: 'Aprende a preparar la piel con la línea Sentiva, técnicas de visagismo y aplicación correcta de sombras y labiales.',
    spots: '12 Cupos Disponibles'
  },
  {
    id: 'ev-2',
    title: 'Oportunidad de Liderazgo: Genera Ingresos con tu Red',
    date: 'Jueves, 19 de Noviembre',
    time: '7:00 PM - 8:15 PM',
    modality: 'Virtual Vía Zoom',
    location: 'Enlace exclusivo enviado por WhatsApp',
    image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=600&q=80',
    description: 'Descubre cómo ascender a Directora Independiente, plan de compensación, bonos en auto y viajes internacionales.',
    spots: 'Entrada Libre con Registro Previo'
  }
];
