/**
 * Configuración centralizada de identidad de marca de la tienda.
 * Centraliza nombre, lema, logotipo, campaña vigente por defecto y
 * rutas oficiales para evitar texto quemado en componentes (Regla 6).
 */
export const BRAND_CONFIG = {
  name: 'ZORVELA',
  displayName: 'Zorvela',
  tagline: 'Tienda Independiente · Productos Yanbal',
  description:
    'Tienda independiente distribuidora de cosmética botánica, alta perfumería, joyería y cuidado personal Yanbal. Asesoría personalizada y pedidos en línea.',
  logoUrl: '/images/zorvela-logo.svg',
  contactEmail: 'contacto@zorvela.com',
  whatsappFallback: '573000000000',
  freeShippingThreshold: 150000,
  defaultCampaign: {
    code: 'C12',
    year: 2026,
    name: 'Campaña C12 · Donde florecen los sueños',
    startDate: '2026-11-07',
    endDate: '2026-12-04T23:59:59-05:00',
    discountText: 'Hasta 55% OFF en Sets y Ofertas Top Navidad',
  },
} as const;
