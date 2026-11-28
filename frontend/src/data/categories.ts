import type { ProductCategoryId } from '../types';

export interface ProductCategoryMeta {
  id: ProductCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export const PRODUCT_CATEGORIES: ProductCategoryMeta[] = [
  {
    id: 'rostro',
    label: 'Tratamiento Facial',
    shortLabel: 'Facial',
    description: 'Sérums antiedad, limpiadores, hidratación y antimanchas',
  },
  {
    id: 'solar',
    label: 'Protección Solar',
    shortLabel: 'Solar',
    description: 'Total Block SPF 100, con color, sport y compactos',
  },
  {
    id: 'perfumes',
    label: 'Perfumería Fina',
    shortLabel: 'Perfumes',
    description: 'Parfums, Eau de Parfum, sets regalo y colonias frescas',
  },
  {
    id: 'maquillaje',
    label: 'Maquillaje',
    shortLabel: 'Maquillaje',
    description: 'Bases, máscaras de pestañas, labiales 2x1 y Ya!',
  },
  {
    id: 'joyeria',
    label: 'Joyería Fina',
    shortLabel: 'Joyería',
    description: 'Collares, aretes, pulseras, sortijas por talla e iniciales',
  },
  {
    id: 'cuidado',
    label: 'Cuidado Personal',
    shortLabel: 'Cuidado',
    description: 'Cremas corporales Biomilk, Mix & Chic, Uña de Gato y cabello Blum',
  },
  {
    id: 'hombre',
    label: 'Mundo Hombre',
    shortLabel: 'Hombre',
    description: 'Perfumería masculina, sets regalo y desodorantes',
  },
  {
    id: 'ninos',
    label: 'Bebés & Niños',
    shortLabel: 'Bebés y Niños',
    description: 'Colonias Yanbal Baby, Yanbal Kids y joyería Petite',
  },
];

export const CATEGORY_LABEL_MAP: Record<ProductCategoryId, string> = PRODUCT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item.label;
    return acc;
  },
  {} as Record<ProductCategoryId, string>
);

const CATEGORY_ALIASES: Record<string, ProductCategoryId> = {
  rostro: 'rostro',
  facial: 'rostro',
  solar: 'solar',
  solares: 'solar',
  perfumes: 'perfumes',
  perfumeria: 'perfumes',
  fragancias: 'perfumes',
  maquillaje: 'maquillaje',
  joyeria: 'joyeria',
  cuidado: 'cuidado',
  corporal: 'cuidado',
  hombre: 'hombre',
  caballero: 'hombre',
  ninos: 'ninos',
  bebes: 'ninos',
};

export const normalizeProductCategory = (raw?: string | null): ProductCategoryId => {
  const key = (raw || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (CATEGORY_ALIASES[key]) return CATEGORY_ALIASES[key];
  if (key.includes('solar')) return 'solar';
  if (key.includes('perfum') || key.includes('frag')) return 'perfumes';
  if (key.includes('maquill')) return 'maquillaje';
  if (key.includes('joy')) return 'joyeria';
  if (key.includes('cuid') || key.includes('corp') || key.includes('biomilk')) return 'cuidado';
  if (key.includes('hombr')) return 'hombre';
  if (key.includes('nino') || key.includes('bebe') || key.includes('kids')) return 'ninos';
  return 'rostro';
};
