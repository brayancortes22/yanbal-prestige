/**
 * Parámetros comerciales oficiales de Campaña C12 Colombia (ENTRENOS_C12.pdf).
 * Centralizados fuera de los componentes (Regla 6) para el cálculo interno
 * de ganancia, escalas de descuento, Ganamás y paquetes de demostradores.
 */
export interface DiscountScaleTier {
  label: string;
  rate: number;
  minAmount: number;
}

export interface GanamasTier {
  level: string;
  label: string;
  minAmount: number;
  maxAmount?: number;
  rewardSummary: string;
}

export interface DemoPackRule {
  id: 'perfumes' | 'facial_cuidado' | 'solar';
  label: string;
  unitPrice: number;
  bulkMinUnits: number;
  bulkUnitPrice: number;
  samples: Array<{ code: string; name: string }>;
}

export const C12_DISCOUNT_SCALES: DiscountScaleTier[] = [
  { label: 'Escala 25% (Pedido mínimo)', rate: 0.25, minAmount: 230_000 },
  { label: 'Escala 30%', rate: 0.30, minAmount: 700_000 },
  { label: 'Escala 35%', rate: 0.35, minAmount: 1_395_000 },
];

export const C12_GANAMAS_TIERS: GanamasTier[] = [
  { level: 'NE', label: 'Nivel Especial', minAmount: 330_000, maxAmount: 444_999, rewardSummary: 'Eau Vitale Lavanda (Unicampañal)' },
  { level: 'N1', label: 'Nivel 1', minAmount: 445_000, rewardSummary: 'Vajilla Sienna 16 piezas (Bi) o Ccori Rubí Parfum (Uni)' },
  { level: 'N2', label: 'Nivel 2', minAmount: 930_000, rewardSummary: 'Set Vajilla Sienna acumulado o Arom Absolute + Desodorante' },
  { level: 'N3', label: 'Nivel 3', minAmount: 1_860_000, rewardSummary: 'Efectivo $160.000 (Bi) / $75.000 (Uni) + niveles previos' },
  { level: 'N4', label: 'Nivel 4', minAmount: 3_720_000, rewardSummary: 'Efectivo hasta $620.000 (Bi) / $300.000 (Uni)' },
];

export const C12_VENDE_Y_GANA = [
  {
    id: 'vyg-fragancias',
    title: 'Vende y Gana Perfumería (43°N Pararel Parfum GRATIS)',
    minOrderAmount: 667_500,
    minUnits: 3,
    skus: ['2203', '230', '205', '212'],
    rewardName: '43°N Pararel Parfum GRATIS (valorizado en $185.500)',
  },
  {
    id: 'vyg-facial',
    title: 'Vende y Gana Rostro (Pigment Control Día SPF 50+ GRATIS)',
    minOrderAmount: 445_000,
    minUnits: 3,
    skus: ['780', '1802', '33', '24'],
    rewardName: 'Pigment Control Día SPF 50+ GRATIS (valorizado en $84.500)',
  },
];

export const C12_DEMO_PACKS: DemoPackRule[] = [
  {
    id: 'perfumes',
    label: 'Demostradores de Perfumes (Combinables entre sí)',
    unitPrice: 1400,
    bulkMinUnits: 5,
    bulkUnitPrice: 950,
    samples: [
      { code: '61609', name: 'Osadía Infinita (Demo)' },
      { code: '62007', name: 'Osadía (Demo)' },
      { code: '62565', name: 'Adrenaline (Demo)' },
      { code: '62019', name: 'Cielo (Demo)' },
      { code: '62605', name: 'Temptation (Demo)' },
      { code: '62868', name: 'Gaïa (Demo)' },
    ],
  },
  {
    id: 'facial_cuidado',
    label: 'Sachets Facial & Cuidado Personal (Combinables)',
    unitPrice: 1100,
    bulkMinUnits: 5,
    bulkUnitPrice: 750,
    samples: [
      { code: '61106', name: 'Sérum Filler Genactive (Sachet)' },
      { code: '62816', name: 'Pigment Control Día SPF 50+ (Sachet)' },
      { code: '62853', name: 'Crema Extracto Divino Hidratante (Sachet)' },
      { code: '62858', name: 'Elixir de Vida Hidratante (Sachet)' },
      { code: '62908', name: 'Aqua Fix Ultra Hidratante (Sachet)' },
      { code: '61605', name: 'Biomilk Original Corporal (Sachet)' },
    ],
  },
  {
    id: 'solar',
    label: 'Sachets Protección Solar Total Block (Combinables)',
    unitPrice: 1600,
    bulkMinUnits: 5,
    bulkUnitPrice: 1000,
    samples: [
      { code: '61094', name: 'Total Block Ultraprotección SPF 100 (Sachet)' },
      { code: '61092', name: 'Total Block Matificante SPF 100 (Sachet)' },
      { code: '61098', name: 'Total Block Sport SPF 100 (Sachet)' },
      { code: '62824', name: 'Total Block Dermafusión Fluido 50+ Color (Sachet)' },
      { code: '61096', name: 'Total Block Kids SPF 100 (Sachet)' },
    ],
  },
];

export const C12_CONSULTANT_TOOLS = [
  { code: '71741', name: 'Estuche Porta Demos', price: 12000 },
  { code: '81097', name: 'Product Book C12', price: 5300 },
  { code: '81141', name: 'Cartilla Asesora de Tonos (Paq. x 10 unid.)', price: 1400 },
];
