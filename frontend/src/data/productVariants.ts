export interface ProductVariantConfig {
  label: string;
  options: string[];
  allowCustom: boolean;
  placeholder: string;
}

const VARIANT_RULES: Record<string, ProductVariantConfig> = {
  '43846': {
    label: 'Talla de sortija',
    options: [
      'Talla 6 (Cód. 43846)',
      'Talla 7 (Cód. 43847)',
      'Talla 8 (Cód. 43848)',
      'Talla 9 (Cód. 43849)',
    ],
    allowCustom: false,
    placeholder: '',
  },
  '43560': {
    label: 'Letra inicial (A-Z)',
    options: [
      'Inicial A',
      'Inicial C',
      'Inicial D',
      'Inicial E',
      'Inicial J',
      'Inicial L',
      'Inicial M',
      'Inicial S',
      'Inicial V',
    ],
    allowCustom: true,
    placeholder: 'O escribe otra letra (A-Z)',
  },
  '5187': {
    label: 'Tono y acabado',
    options: [
      '1N Hidratante',
      '2N Hidratante',
      '3N Hidratante',
      '3N Matificante',
      '4N Matificante',
      '5N Matificante',
    ],
    allowCustom: true,
    placeholder: 'O especifica tono 1N-6N y acabado',
  },
  '5106': {
    label: 'Tono antiedad',
    options: ['Tono 1N', 'Tono 2N', 'Tono 3N', 'Tono 4N', 'Tono 5N', 'Tono 2C / 3C'],
    allowCustom: true,
    placeholder: 'Especificar tono (1N-6N o 2C-5C)',
  },
  '752': {
    label: 'Tono Instamate',
    options: ['Claro (Cód. 752)', 'Mediano Claro (Cód. 753)', 'Mediano (Cód. 754)'],
    allowCustom: false,
    placeholder: '',
  },
  '4718': {
    label: 'Selección de 2 tonos (Promo 2x1)',
    options: [
      '2x Caramel Nude',
      'Caramel Nude + Amore Rojo',
      'Capuccino + Rose Nude',
      'Amore Rojo + Oh My Wine',
    ],
    allowCustom: true,
    placeholder: 'Escribe los 2 tonos deseados de Hydra-Lip',
  },
  '4894': {
    label: 'Tono líquido mate',
    options: ['Amore Rojo', 'Capuccino', 'Oh My Wine', 'Caramel Nude'],
    allowCustom: true,
    placeholder: 'O escribe otro tono deseado',
  },
  '6249': {
    label: 'Combinación Promo 2x1',
    options: [
      '2x A Prueba de Agua (Cód. 6249)',
      '1x A Prueba de Agua (6249) + 1x Fácil Retirado (4681)',
    ],
    allowCustom: false,
    placeholder: '',
  },
  '249': {
    label: 'Combinación Xiss 2x1',
    options: [
      '2x Xiss Clásica (Cód. 249)',
      '1x Xiss (249) + 1x Xiss Active (2214)',
      '2x Xiss Active (Cód. 2214)',
    ],
    allowCustom: false,
    placeholder: '',
  },
  '60099': {
    label: 'Diseño de bolsa infantil',
    options: ['Bolsa Yanbal Kids (Cód. 60099)', 'Bolsa Yanbal Baby (Cód. 60100)'],
    allowCustom: false,
    placeholder: '',
  },
};

export const getProductVariantConfig = (code: string): ProductVariantConfig | null => {
  const clean = (code || '').trim().toUpperCase();
  return VARIANT_RULES[clean] || null;
};
