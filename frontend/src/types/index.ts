export type TabType = 'inicio' | 'catalogo' | 'quienes-somos' | 'eventos' | 'tips' | 'unete';

export type MediaType = 'image' | 'video';

/**
 * Recurso multimedia asociado a un producto, evento o tip.
 * `demo` marca archivos que viven solo en la sesión del navegador
 * (URL.createObjectURL) y por tanto desaparecen al recargar.
 */
export interface MediaItem {
  id: string;
  url: string;
  type: MediaType;
  alt?: string;
  /** Imagen de portada para videos */
  poster?: string;
  demo?: boolean;
  /** Nombre original del archivo, útil en el panel de administración */
  fileName?: string;
}

export type UserRole =
  | 'SUPER_ADMIN'
  | 'DIRECTORA'
  | 'ASISTENTE'
  | 'LIDER_ZONA'
  | 'CONSULTORA'
  | 'CLIENTE';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  documentId: string; // Cédula de Ciudadanía para autodesbloqueo
  phone: string;
  zone: string;
  /** IDs exactos de zonas asignadas en usuario_zonas_cobertura (3NF). */
  coverageZoneIds?: string[];
  active: boolean;
  /** Líder de zona al que reporta una consultora (jerarquía de la red). */
  leaderId?: string;
}

export interface ConsultantClient {
  id: string;
  /** Consultora dueña de la ficha (CRM separado por vendedora). */
  consultantId?: string;
  name: string;
  phone: string;
  email?: string;
  documentId?: string;
  address?: string;
  neighborhood?: string;
  postalCode?: string;
  city?: string;
  skinType: 'Normal' | 'Grasa' | 'Mixta' | 'Seca' | 'Sensible';
  skinSubtone?: 'Cálido (C)' | 'Neutro (N)' | 'Frío (F)' | '';
  hairType?: string;
  ringSize?: string;
  allergies?: string;
  makeupPreference?: string;
  favoriteCategory:
    | 'Tratamiento Facial'
    | 'Perfumería'
    | 'Protección Solar'
    | 'Maquillaje'
    | 'Joyería Fina'
    | 'Cuidado Personal'
    | 'Mundo Hombre'
    | 'Bebés & Niños';
  fragrancePreference?: string;
  jewelryPreference?: string;
  notes: string;
  lastContactDate: string;
}

export interface AnnouncementConfig {
  topBannerText: string;
  topBannerActive: boolean;
  campaignName: string;
  campaignDiscountText: string;
  campaignEndDate?: string;
  campaignCountdownActive?: boolean;
  whatsAppWelcomeMsg: string;
  updatedAt: string;
}

export interface AboutTimelineItem {
  year: string;
  title: string;
  text: string;
}

export interface AboutWorkScene {
  id: string;
  badge: string;
  title: string;
  caption: string;
  advisorName?: string;
  image: string;
}

export interface AboutContentConfig {
  timeline?: AboutTimelineItem[];
  workScenes?: AboutWorkScene[];
  historyTag: string;
  historyTitle: string;
  historyDesc: string;
  missionTag: string;
  missionTitle: string;
  missionDesc: string;
  consultantsCountText: string;
  adviceTag: string;
  adviceTitle: string;
  adviceDesc: string;
  updatedAt: string;
}

export interface JoinContentConfig {
  tag: string;
  title: string;
  subtitle: string;
  consultantBadge: string;
  consultantTitle: string;
  consultantDesc: string;
  consultantBenefits: string[];
  consultantButtonText: string;
  directorBadge: string;
  directorTitle: string;
  directorDesc: string;
  directorBenefits: string[];
  directorButtonText: string;
  updatedAt: string;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  desc: string;
  badge: string;
  image: string;
  active: boolean;
}

export interface DigitalCatalogConfig {
  badge: string;
  title: string;
  titleHighlight: string;
  description: string;
  coverImage: string;
  specialEditionText: string;
  discountText: string;
  catalogPdfUrl?: string;
}

export interface VideoTipItem {
  id: string;
  title: string;
  duration: string;
  image: string;
  videoUrl?: string;
  description: string;
  active: boolean;
}

export type TipCategory = 'Rutina' | 'Maquillaje' | 'Cuidado' | 'Negocio';

/**
 * Consejo o artículo publicado en la vista pública /tips.
 * `content` usa saltos de línea dobles para separar párrafos y
 * líneas que empiezan por "- " para listas.
 */
export interface TipItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: TipCategory;
  image: string;
  videoUrl?: string;
  author: string;
  featured: boolean;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PasswordResetRequest {
  id: string;
  userEmail: string;
  userName: string;
  pinCode: string;
  documentId: string;
  status: 'pending' | 'approved' | 'completed';
  createdAt: string;
  expiresAt: string;
}

export type ProductCategoryId =
  | 'rostro'
  | 'solar'
  | 'perfumes'
  | 'maquillaje'
  | 'joyeria'
  | 'cuidado'
  | 'hombre'
  | 'ninos';

export type PromoType =
  | 'ninguna'
  | 'descuento'
  | 'combo'
  | 'dos_por_uno'
  | 'con_obsequio'
  | 'compra_especial';

export interface ProductVariantOption {
  label: string;
  sku?: string;
  subtone?: string;
  finish?: string;
  size?: string;
}

export interface ProductPurchaseCondition {
  requiresSku?: string;
  requiresCategory?: string;
  requiresMinQty?: number;
  conditionText?: string;
  comboOptionalLabel?: string;
  ageWarning?: string;
  safetyWarning?: string;
}

export interface ProductCategorySpecs {
  concentration?: string;
  olfactoryFamily?: string;
  olfactoryNotes?: string;
  intensity?: string;
  layeringComplements?: string;
  platingMaterial?: string;
  stones?: string;
  dimensions?: string;
  closureType?: string;
  makeupZone?: string;
  subtone?: string;
  finish?: string;
  durationHours?: string;
  waterproof?: boolean;
  spf?: string;
  skinOrHairType?: string;
  routineMoment?: string;
  keyActives?: string;
  spfSpectrum?: string;
  freeOfTags?: string[];
}

export interface PromoAcknowledgment {
  productCode: string;
  productName: string;
  conditionSummary: string;
  choice: 'compra_individual_informada' | 'combo_completado';
  actor: 'cliente' | 'vendedora';
  acknowledgedAt: string;
}

export interface ProductRelationItem {
  relatedId: string;
  code: string;
  name: string;
  price: number;
  image: string;
  reason: string;
}

export interface CampaignItem {
  id: string;
  code: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  autoDeactivateOnEnd: boolean;
  reactivatedProductsCount?: number;
  reactivatePausedProducts?: boolean;
}

export type CoverageZoneType = 'urbana' | 'periferica' | 'rural' | 'municipio';

export interface CoverageZoneItem {
  id: string;
  name: string;
  city: string;
  department: string;
  zoneType?: CoverageZoneType;
  responsibleLeaderId?: string | null;
  fallbackWhatsapp?: string | null;
  activeConsultantCount?: number;
  isActive: boolean;
  lastAssignedConsultantId?: string | null;
  order: number;
}

export interface SystemNotificationItem {
  id: string;
  userId?: string | null;
  targetRole?: string | null;
  type: string;
  title: string;
  message: string;
  referenceId?: string | null;
  targetRoute?: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  code: string; // Código de artículo / SKU Yanbal
  name: string;
  category: ProductCategoryId;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  image: string;
  /** Galería de fotos y videos. La primera imagen se usa como portada. */
  media?: MediaItem[];
  description: string;
  isTop?: boolean;
  badge?: string;
  usageSteps: string[];
  consultantTip: string;
  botanicalTitle?: string;
  botanicalDesc?: string;
  warrantyTitle?: string;
  warrantyDesc?: string;
  commitmentTitle?: string;
  commitmentText?: string;
  active: boolean; // Estado: true (En Catálogo) o false (Pausado/Vencido)
  campaignId?: string | null;
  campaignName?: string | null;
  campaignEndDate?: string | null;
  isPermanent?: boolean;
  stock?: number | null;
  minStockAlert?: number;
  promoType?: PromoType;
  giftName?: string | null;
  giftSku?: string | null;
  variants?: string[];
  consultationQuestions?: string[];
  relatedProducts?: ProductRelationItem[];
  brandLine?: string | null;
  netContentValue?: number | null;
  netContentUnit?: string | null;
  catalogPage?: number | null;
  capitalizationPrice?: number | null;
  purchaseCondition?: ProductPurchaseCondition | null;
  variantSkus?: ProductVariantOption[];
  categorySpecs?: ProductCategorySpecs | null;
}

export type PaymentStatus = 'pendiente' | 'abono' | 'pagado' | 'anulada';
export type DeliveryStatus = 'preparacion' | 'camino' | 'entregado' | 'cancelado';
export type OrderSource = 'web_catalogo' | 'tienda_web' | 'pedido_catalogo' | 'venta_directa';
export type PaymentMethod =
  | 'efectivo'
  | 'transferencia'
  | 'nequi'
  | 'daviplata'
  | 'tarjeta'
  | 'otro'
  | 'reembolso';

/**
 * Movimiento de pago de un pedido. Permite registrar el abono real
 * (monto, método y fecha) en lugar de guardar solo la etiqueta "abono"
 * sin saber cuánto dinero entregó la clienta.
 */
export interface PaymentRecord {
  id: string;
  amount: number;
  method: PaymentMethod;
  note?: string;
  date: string;
}

export interface OrderItem {
  productId: string;
  productCode: string;
  productName: string;
  /** Foto usada en el carrito y la factura (URL o data URL). */
  productImage?: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  invoiceNumber: string; // ej. FAC-2026-001
  clientId?: string;
  clientName: string;
  clientPhone: string;
  clientCity: string;
  clientAddress?: string;
  clientEmail?: string;
  clientDocumentId?: string;
  clientNeighborhood?: string;
  clientPostalCode?: string;
  consultantId: string;
  consultantName: string;
  consultantPhone?: string;
  items: OrderItem[];
  totalAmount: number;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus;
  source: OrderSource;
  notes?: string;
  coverageZone?: string;
  coverageZoneId?: string;
  referredConsultantId?: string;
  promoAcknowledgments?: PromoAcknowledgment[];
  /** Historial de pagos y abonos aplicados al pedido. */
  payments?: PaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  variantNote?: string;
}

export interface LineAccordionItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  claims: string[];
  categoryFilter: ProductCategoryId;
  /** Producto fijado por la administradora; vacío = más vendido automático. */
  pinnedProductId?: string;
  autoRotate?: boolean;
}

export interface EventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  /** Fecha/hora ISO de inicio y fin (para calendario y validación). */
  startAt?: string;
  endAt?: string;
  modality: 'Presencial' | 'Virtual Vía Zoom';
  location: string;
  image: string;
  /** Galería de fotos y videos del taller o evento. */
  media?: MediaItem[];
  description: string;
  spots: string;
}

export interface LegalSection {
  heading: string;
  body: string[];
}

export interface LegalDocument {
  tag: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  updatedAt?: string;
}

export type LegalKind = 'terminos' | 'privacidad' | 'cookies' | 'devoluciones';
export type LegalDocs = Record<LegalKind, LegalDocument>;

export interface SiteFooterConfig {
  whatsappUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  contactEmail: string;
  legalNote: string;
  updatedAt?: string;
}

export interface LeadProspect {
  id?: string;
  fullName: string;
  phone: string;
  city: string;
  email?: string;
  department?: string;
  address?: string;
  experience?: string;
  roleInterest: string;
  acceptedHabeasData: boolean;
  createdAt?: string;
  trapField?: string;
  turnstileToken?: string;
}
