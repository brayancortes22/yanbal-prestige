import type {
  AppUser,
  ConsultantClient,
  EventItem,
  HeroSlide,
  MediaItem,
  Order,
  PaymentMethod,
  PaymentRecord,
  Product,
  ProductCategorySpecs,
  ProductPurchaseCondition,
  ProductRelationItem,
  ProductVariantOption,
  PromoAcknowledgment,
  PromoType,
  TipCategory,
  TipItem,
  UserRole,
  VideoTipItem,
} from '../types';
import { CATEGORY_LABEL_MAP, normalizeProductCategory } from '../data/categories';

export interface ApiUser {
  id: string;
  fullName: string;
  email: string;
  role: number | string;
  phone?: string;
  isActive: boolean;
  documentId?: string;
  zone?: string;
  coverageZoneIds?: string[];
  leaderId?: string | null;
}

export interface ApiProductMedia {
  type: string;
  url: string;
  alt?: string | null;
}

export interface ApiProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  categoryLabel?: string;
  price: number;
  originalPrice?: number | null;
  image: string;
  media?: ApiProductMedia[] | null;
  description: string;
  badge?: string | null;
  usageStepsJson?: string;
  consultantTip?: string;
  botanicalTitle?: string;
  botanicalDesc?: string;
  warrantyTitle?: string;
  warrantyDesc?: string;
  commitmentTitle?: string;
  commitmentText?: string;
  isActive: boolean;
  campaignId?: string | null;
  campaignName?: string | null;
  campaignEndDate?: string | null;
  isPermanent?: boolean;
  stock?: number | null;
  minStockAlert?: number;
  promoType?: string;
  giftName?: string | null;
  giftSku?: string | null;
  variantsJson?: string;
  consultationQuestionsJson?: string;
  brandLine?: string | null;
  netContentValue?: number | null;
  netContentUnit?: string | null;
  catalogPage?: number | null;
  capitalizationPrice?: number | null;
  purchaseConditionJson?: string;
  variantSkusJson?: string;
  categorySpecsJson?: string;
  relatedProducts?: ProductRelationItem[] | null;
}

export interface ApiClient {
  id: string;
  consultantId: string;
  fullName: string;
  phone: string;
  email?: string;
  documentId?: string;
  address?: string;
  neighborhood?: string;
  postalCode?: string;
  city?: string;
  skinType: string;
  skinSubtone?: string | null;
  hairType?: string | null;
  ringSize?: string | null;
  allergies?: string | null;
  makeupPreference?: string | null;
  favoriteCategory?: string;
  fragrancePreference?: string | null;
  jewelryPreference?: string | null;
  notes?: string | null;
  lastContactDate: string;
  createdAt?: string;
}

export interface ApiPayment {
  id: string;
  amount: number;
  method: string;
  note?: string | null;
  date: string;
}

export interface ApiOrderItem {
  id?: string;
  orderId?: string;
  productId: string;
  productSku: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface ApiOrder {
  id: string;
  invoiceNumber: string;
  clientId?: string | null;
  clientName: string;
  clientPhone: string;
  clientCity: string;
  clientAddress?: string;
  clientEmail?: string | null;
  clientDocumentId?: string | null;
  clientNeighborhood?: string | null;
  clientPostalCode?: string | null;
  consultantId: string;
  consultantName: string;
  consultantPhone?: string | null;
  totalAmount: number;
  paymentStatus: string;
  deliveryStatus: string;
  source: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: ApiOrderItem[];
  payments?: ApiPayment[];
  idempotencyKey?: string | null;
  acceptedHabeasData?: boolean;
  coverageZone?: string | null;
  coverageZoneId?: string | null;
  promoAcknowledgmentsJson?: string | null;
}

const numericRole: Record<UserRole, number> = {
  DIRECTORA: 1,
  CONSULTORA: 2,
  CLIENTE: 3,
  LIDER_ZONA: 4,
  ASISTENTE: 5,
  SUPER_ADMIN: 6,
};

const roleFromApi = (role: number | string): UserRole => {
  if (typeof role === 'string') {
    const clean = role.toLowerCase();
    if (clean.includes('developer') || clean.includes('desarrollador') || clean.includes('soporte')) {
      return 'SUPER_ADMIN';
    }
    if (clean.includes('director') || clean.includes('admin')) return 'DIRECTORA';
    if (clean.includes('assistant') || clean.includes('asistente')) return 'ASISTENTE';
    if (clean.includes('leader') || clean.includes('lider')) return 'LIDER_ZONA';
    if (clean.includes('consult')) return 'CONSULTORA';
    return 'CLIENTE';
  }
  switch (role) {
    case 1:
      return 'DIRECTORA';
    case 2:
      return 'CONSULTORA';
    case 4:
      return 'LIDER_ZONA';
    case 5:
      return 'ASISTENTE';
    case 6:
      return 'SUPER_ADMIN';
    default:
      return 'CLIENTE';
  }
};

const paymentMethod = (value: string): PaymentMethod => {
  const allowed: PaymentMethod[] = [
    'efectivo',
    'transferencia',
    'nequi',
    'daviplata',
    'tarjeta',
    'otro',
    'reembolso',
  ];
  const clean = (value || '').toLowerCase() as PaymentMethod;
  return allowed.includes(clean) ? clean : 'otro';
};

export const mapApiUser = (user: ApiUser): AppUser => ({
  id: user.id,
  name: user.fullName,
  email: user.email,
  role: roleFromApi(user.role),
  documentId: user.documentId || '',
  phone: user.phone || '',
  zone: user.zone || '',
  coverageZoneIds: Array.isArray(user.coverageZoneIds) ? user.coverageZoneIds : [],
  active: user.isActive,
  leaderId: user.leaderId || undefined,
});

export const toApiUser = (user: AppUser) => ({
  id: user.id,
  fullName: user.name,
  email: user.email,
  role: numericRole[user.role] ?? 2,
  phone: user.phone,
  isActive: user.active,
  documentId: user.documentId,
  zone: user.zone,
  coverageZoneIds: user.coverageZoneIds || [],
  leaderId: user.leaderId ?? null,
});

export const mapApiProduct = (product: ApiProduct): Product => {
  const parseJsonArray = (raw?: string): string[] => {
    try {
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
    } catch {
      return [];
    }
  };
  const parseJsonObj = <T>(raw: string | undefined, fallback: T): T => {
    try {
      const parsed = JSON.parse(raw || '');
      return parsed && typeof parsed === 'object' ? (parsed as T) : fallback;
    } catch {
      return fallback;
    }
  };
  const steps = parseJsonArray(product.usageStepsJson);
  const variants = parseJsonArray(product.variantsJson);
  const consultationQuestions = parseJsonArray(product.consultationQuestionsJson);
  const variantSkus = parseJsonObj<ProductVariantOption[]>(product.variantSkusJson, []);
  const purchaseCondition = parseJsonObj<ProductPurchaseCondition>(product.purchaseConditionJson, {});
  const categorySpecs = parseJsonObj<ProductCategorySpecs>(product.categorySpecsJson, {});
  const normalizedCat = normalizeProductCategory(product.category);
  return {
    id: product.id,
    code: product.code,
    name: product.name,
    category: normalizedCat,
    categoryLabel:
      product.categoryLabel && product.categoryLabel !== product.category
        ? product.categoryLabel
        : CATEGORY_LABEL_MAP[normalizedCat],
    price: Number(product.price),
    originalPrice: product.originalPrice ?? undefined,
    image: product.image,
    media: (product.media || []).map((item, index) => ({
      id: `${product.id}-media-${index}`,
      url: item.url,
      type: (item.type === 'video' ? 'video' : 'image') as MediaItem['type'],
      alt: item.alt || undefined,
    })),
    description: product.description,
    badge: product.badge ?? undefined,
    usageSteps: steps,
    consultantTip: product.consultantTip || '',
    botanicalTitle: product.botanicalTitle,
    botanicalDesc: product.botanicalDesc,
    warrantyTitle: product.warrantyTitle,
    warrantyDesc: product.warrantyDesc,
    commitmentTitle: product.commitmentTitle,
    commitmentText: product.commitmentText,
    active: product.isActive,
    campaignId: product.campaignId ?? null,
    campaignName: product.campaignName ?? null,
    campaignEndDate: product.campaignEndDate ?? null,
    isPermanent: product.isPermanent ?? true,
    stock: product.stock ?? null,
    minStockAlert: product.minStockAlert ?? 3,
    promoType: (product.promoType || 'ninguna') as PromoType,
    giftName: product.giftName ?? null,
    giftSku: product.giftSku ?? null,
    variants,
    consultationQuestions,
    relatedProducts: product.relatedProducts || [],
    brandLine: product.brandLine ?? null,
    netContentValue: product.netContentValue ?? null,
    netContentUnit: product.netContentUnit ?? null,
    catalogPage: product.catalogPage ?? null,
    capitalizationPrice: product.capitalizationPrice ?? null,
    purchaseCondition: Object.keys(purchaseCondition).length > 0 ? purchaseCondition : null,
    variantSkus: Array.isArray(variantSkus) ? variantSkus : [],
    categorySpecs: Object.keys(categorySpecs).length > 0 ? categorySpecs : null,
  };
};

export const toApiProduct = (product: Product) => ({
  id: product.id,
  code: product.code,
  name: product.name,
  category: product.category,
  categoryLabel: product.categoryLabel,
  price: product.price,
  originalPrice: product.originalPrice ?? null,
  image: product.image,
  // Solo se persisten archivos del servidor o URLs; los blob locales no
  // sobreviven a la recarga y no deben viajar a la API.
  media: (product.media || [])
    .filter((item) => item.url && !item.url.startsWith('blob:'))
    .map((item) => ({
      type: item.type,
      url: item.url,
      alt: item.alt ?? null,
    })),
  description: product.description,
  badge: product.badge ?? null,
  usageStepsJson: JSON.stringify(product.usageSteps || []),
  consultantTip: product.consultantTip || '',
  botanicalTitle: product.botanicalTitle || 'Fórmula Botánica',
  botanicalDesc: product.botanicalDesc || 'Ingredientes activos puros',
  warrantyTitle: product.warrantyTitle || '100% Original Yanbal',
  warrantyDesc: product.warrantyDesc || 'Garantía oficial de fábrica',
  commitmentTitle: product.commitmentTitle || 'Compromiso Zorvela',
  commitmentText: product.commitmentText || '',
  isActive: product.active,
  campaignId: product.campaignId || null,
  isPermanent: product.isPermanent ?? true,
  stock: product.stock ?? null,
  minStockAlert: product.minStockAlert ?? 3,
  promoType: product.promoType || 'ninguna',
  giftName: product.giftName || null,
  giftSku: product.giftSku || null,
  variantsJson: JSON.stringify(product.variants || []),
  consultationQuestionsJson: JSON.stringify(product.consultationQuestions || []),
  brandLine: product.brandLine || null,
  netContentValue: product.netContentValue ?? null,
  netContentUnit: product.netContentUnit || null,
  catalogPage: product.catalogPage ?? null,
  capitalizationPrice: product.capitalizationPrice ?? null,
  purchaseConditionJson: JSON.stringify(product.purchaseCondition || {}),
  variantSkusJson: JSON.stringify(product.variantSkus || []),
  categorySpecsJson: JSON.stringify(product.categorySpecs || {}),
  relatedProducts: (product.relatedProducts || []).map((rel) => ({
    relatedId: rel.relatedId,
    reason: rel.reason || '',
  })),
});

export const mapApiClient = (client: ApiClient): ConsultantClient => ({
  id: client.id,
  consultantId: client.consultantId,
  name: client.fullName,
  phone: client.phone,
  email: client.email || '',
  documentId: client.documentId || '',
  address: client.address || '',
  neighborhood: client.neighborhood || '',
  postalCode: client.postalCode || '',
  city: client.city || '',
  skinType: (client.skinType || 'Mixta') as ConsultantClient['skinType'],
  skinSubtone: (client.skinSubtone || '') as ConsultantClient['skinSubtone'],
  hairType: client.hairType || '',
  ringSize: client.ringSize || '',
  allergies: client.allergies || '',
  makeupPreference: client.makeupPreference || '',
  favoriteCategory:
    (client.favoriteCategory || 'Tratamiento Facial') as ConsultantClient['favoriteCategory'],
  fragrancePreference: client.fragrancePreference || '',
  jewelryPreference: client.jewelryPreference || '',
  notes: client.notes || '',
  lastContactDate: (client.lastContactDate || new Date().toISOString()).slice(0, 10),
});

export const toApiClient = (client: ConsultantClient) => ({
  id: client.id.startsWith('cli-') && client.id.length > 20 ? client.id : client.id,
  consultantId: client.consultantId,
  fullName: client.name,
  phone: client.phone,
  email: client.email || '',
  documentId: client.documentId || '',
  address: client.address || '',
  neighborhood: client.neighborhood || '',
  postalCode: client.postalCode || '',
  city: client.city || '',
  skinType: client.skinType,
  skinSubtone: client.skinSubtone || '',
  hairType: client.hairType || '',
  ringSize: client.ringSize || '',
  allergies: client.allergies || '',
  makeupPreference: client.makeupPreference || '',
  favoriteCategory: client.favoriteCategory,
  fragrancePreference: client.fragrancePreference || '',
  jewelryPreference: client.jewelryPreference || '',
  notes: client.notes,
  lastContactDate: client.lastContactDate,
});

export const mapApiPayment = (payment: ApiPayment): PaymentRecord => ({
  id: payment.id,
  amount: Number(payment.amount),
  method: paymentMethod(payment.method),
  note: payment.note || undefined,
  date: payment.date,
});

export const mapApiOrder = (order: ApiOrder): Order => ({
  id: order.id,
  invoiceNumber: order.invoiceNumber,
  clientId: order.clientId || undefined,
  clientName: order.clientName,
  clientPhone: order.clientPhone,
  clientCity: order.clientCity,
  clientAddress: order.clientAddress || '',
  clientEmail: order.clientEmail || '',
  clientDocumentId: order.clientDocumentId || '',
  clientNeighborhood: order.clientNeighborhood || '',
  clientPostalCode: order.clientPostalCode || '',
  consultantId: order.consultantId,
  consultantName: order.consultantName,
  consultantPhone: order.consultantPhone || undefined,
  items: (order.items || []).map((item) => ({
    productId: item.productId,
    productCode: item.productSku,
    productName: item.productName,
    unitPrice: Number(item.unitPrice),
    quantity: item.quantity,
    subtotal: Number(item.subtotal),
  })),
  totalAmount: Number(order.totalAmount),
  paymentStatus: order.paymentStatus as Order['paymentStatus'],
  deliveryStatus: order.deliveryStatus as Order['deliveryStatus'],
  source: order.source as Order['source'],
  notes: order.notes || undefined,
  coverageZone: order.coverageZone || undefined,
  coverageZoneId: order.coverageZoneId || undefined,
  promoAcknowledgments: (() => {
    try {
      const parsed = JSON.parse(order.promoAcknowledgmentsJson || '[]');
      return Array.isArray(parsed) ? (parsed as PromoAcknowledgment[]) : [];
    } catch {
      return [];
    }
  })(),
  payments: (order.payments || []).map(mapApiPayment),
  createdAt: order.createdAt,
  updatedAt: order.updatedAt,
});

export const toApiCreateOrder = (order: Order) => ({
  clientName: order.clientName,
  clientPhone: order.clientPhone,
  clientCity: order.clientCity,
  clientAddress: order.clientAddress || '',
  clientEmail: order.clientEmail || '',
  clientDocumentId: order.clientDocumentId || '',
  clientNeighborhood: order.clientNeighborhood || '',
  clientPostalCode: order.clientPostalCode || '',
  clientId: order.clientId ?? null,
  consultantId: order.consultantId,
  consultantName: order.consultantName,
  consultantPhone: order.consultantPhone || undefined,
  idempotencyKey: `web-${order.id}`,
  source: order.source,
  notes: order.notes ?? null,
  coverageZone: order.coverageZone ?? null,
  coverageZoneId: order.coverageZoneId ?? null,
  referredConsultantId: order.referredConsultantId ?? null,
  promoAcknowledgmentsJson: JSON.stringify(order.promoAcknowledgments || []),
  items: order.items.map((item) => ({
    productId: item.productId,
    productSku: item.productCode,
    productName: item.productName,
    unitPrice: item.unitPrice,
    quantity: item.quantity,
  })),
  acceptedHabeasData: true,
  payments: (order.payments || []).map((payment) => ({
    amount: payment.amount,
    method: payment.method,
    note: payment.note ?? null,
    date: payment.date,
  })),
});

export const toApiPayments = (payments: PaymentRecord[]) =>
  payments.map((payment) => ({
    amount: payment.amount,
    method: payment.method,
    note: payment.note ?? null,
    date: payment.date,
  }));

// ── CMS & Tips ──────────────────────────────────────────────────────────────

export interface ApiHeroSlide {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  bgGradient: string;
  imageUrl: string;
  buttonText?: string;
  buttonLink?: string;
  order?: number;
  isActive: boolean;
}

export interface ApiVideoTip {
  id: string;
  title: string;
  duration: string;
  thumbnailUrl: string;
  videoUrl: string;
  category: string;
  order?: number;
  isActive: boolean;
}

export interface ApiTip {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  image: string;
  videoUrl?: string | null;
  author: string;
  featured: boolean;
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiEventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  modality: string;
  location: string;
  image: string;
  description: string;
  spots: string;
  isActive?: boolean;
}

export const mapApiHeroSlide = (s: ApiHeroSlide): HeroSlide => ({
  id: s.id,
  title: s.title,
  subtitle: s.subtitle,
  desc: s.bgGradient || '',
  badge: s.tag || '',
  image: s.imageUrl,
  active: s.isActive,
});

export const toApiHeroSlide = (s: HeroSlide, order = 0): ApiHeroSlide => ({
  id: s.id,
  title: s.title,
  subtitle: s.subtitle,
  tag: s.badge || '',
  bgGradient: s.desc || '',
  imageUrl: s.image,
  buttonText: 'Ver Catálogo',
  buttonLink: '/catalogo',
  order,
  isActive: s.active,
});

export const mapApiVideoTip = (v: ApiVideoTip): VideoTipItem => ({
  id: v.id,
  title: v.title,
  duration: v.duration,
  image: v.thumbnailUrl,
  videoUrl: v.videoUrl || undefined,
  description: v.category || '',
  active: v.isActive,
});

export const toApiVideoTip = (v: VideoTipItem, order = 0): ApiVideoTip => ({
  id: v.id,
  title: v.title,
  duration: v.duration,
  thumbnailUrl: v.image,
  videoUrl: v.videoUrl || '',
  category: v.description || '',
  order,
  isActive: v.active,
});

export const mapApiTip = (t: ApiTip): TipItem => ({
  id: t.id,
  title: t.title,
  summary: t.summary,
  content: t.content,
  category: (t.category || 'Rutina') as TipCategory,
  image: t.image,
  videoUrl: t.videoUrl || undefined,
  author: t.author,
  featured: t.featured,
  order: t.order,
  active: t.isActive,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
});

export const toApiTip = (t: TipItem): ApiTip => ({
  id: t.id,
  title: t.title,
  summary: t.summary,
  content: t.content,
  category: t.category,
  image: t.image,
  videoUrl: t.videoUrl ?? null,
  author: t.author,
  featured: t.featured,
  order: t.order,
  isActive: t.active,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
});

export const mapApiEventItem = (e: ApiEventItem): EventItem => ({
  id: e.id,
  title: e.title,
  date: e.date,
  time: e.time,
  modality: e.modality as EventItem['modality'],
  location: e.location,
  image: e.image,
  description: e.description,
  spots: e.spots,
});

export const toApiEventItem = (e: EventItem): ApiEventItem => ({
  id: e.id,
  title: e.title,
  date: e.date,
  time: e.time,
  modality: e.modality,
  location: e.location,
  image: e.image,
  description: e.description,
  spots: e.spots,
  isActive: true,
});
