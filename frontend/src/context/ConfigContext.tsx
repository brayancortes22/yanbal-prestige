import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { 
  AnnouncementConfig, 
  AppUser, 
  ConsultantClient, 
  PasswordResetRequest, 
  Product,
  AboutContentConfig,
  JoinContentConfig,
  EventItem,
  HeroSlide,
  LineAccordionItem,
  DigitalCatalogConfig,
  VideoTipItem,
  TipItem,
  Order,
  PaymentStatus,
  DeliveryStatus,
  LegalDocs,
  LegalKind,
  LegalDocument,
  SiteFooterConfig,
  CampaignItem,
  CoverageZoneItem,
  SystemNotificationItem
} from '../types';
import { initialOrders } from '../data/ordersData';
import { legalDefaults } from '../data/legalData';
import { BRAND_CONFIG } from '../data/brandConfig';
import { 
  productsData, 
  eventsData, 
  heroSlidesData, 
  linesAccordionData, 
  digitalCatalogData, 
  videoTipsData 
} from '../data/catalogData';
import { tipsData } from '../data/tipsData';
import { useCacheSync } from '../hooks/useCacheSync';
import { DEFAULT_ABOUT_SCENES, DEFAULT_ABOUT_TIMELINE } from '../data/aboutScenes';
import {
  api,
  BACKEND_OFFLINE_MESSAGE,
  isApiConfigured,
  MaintenanceModeError,
} from '../services/api';
import { isOperationalRoute } from '../utils/routeScope';
import type { ApiClient, ApiUser } from '../services/apiMappers';
import {
  mapApiClient,
  mapApiEventItem,
  mapApiHeroSlide,
  mapApiOrder,
  mapApiProduct,
  mapApiTip,
  mapApiUser,
  mapApiVideoTip,
  toApiClient,
  toApiCreateOrder,
  toApiEventItem,
  toApiHeroSlide,
  toApiPayments,
  toApiProduct,
  toApiTip,
  toApiUser,
  toApiVideoTip,
} from '../services/apiMappers';
import { useAuth } from './AuthContext';
import { useToast } from '../components/ui/ToastProvider';
import { useBackgroundTasks } from '../hooks/useBackgroundTasks';

const defaultFooter: SiteFooterConfig = {
  whatsappUrl: 'https://wa.me/573000000000',
  instagramUrl: 'https://instagram.com',
  tiktokUrl: 'https://tiktok.com',
  contactEmail: BRAND_CONFIG.contactEmail,
  legalNote:
    `Este sitio web es propiedad y está administrado por ${BRAND_CONFIG.name} (${BRAND_CONFIG.tagline}). No es el sitio web corporativo oficial de Yanbal International ni de Yanbal de Colombia S.A.S. Las marcas registradas, logotipos y productos son propiedad de Yanbal International.`,
  updatedAt: new Date().toISOString(),
};

const defaultAnnouncements: AnnouncementConfig = {
  topBannerText:
    'Navidad Yanbal C12 en Zorvela: Envíos gratis por compras desde $150.000 COP en nuestra tienda oficial.',
  topBannerActive: true,
  campaignName: BRAND_CONFIG.defaultCampaign.name,
  campaignDiscountText: BRAND_CONFIG.defaultCampaign.discountText,
  campaignEndDate: BRAND_CONFIG.defaultCampaign.endDate,
  campaignCountdownActive: true,
  whatsAppWelcomeMsg: `Hola ${BRAND_CONFIG.displayName}, vi el catálogo de Campaña C12 y deseo asesoría personalizada.`,
  updatedAt: new Date().toISOString(),
};

const defaultJoinContent: JoinContentConfig = {
  tag: 'Carrera de Emprendimiento & Liderazgo',
  title: 'Sé Parte de Nuestro Equipo',
  subtitle: 'Elige la modalidad que mejor se adapte a tus metas: vende de forma libre con rentabilidad inmediata o construye una carrera corporativa liderando tu propio grupo de consultoras.',
  consultantBadge: 'Emprendimiento Directo',
  consultantTitle: 'Consultora de Belleza Independiente',
  consultantDesc: 'Vende los productos emblemáticos de Yanbal con catálogo digital y físico. Administra tu tiempo y gana comisiones inmediatas.',
  consultantBenefits: [
    'Ganancias del 25% al 35% sobre cada referencia vendida.',
    'Kit de inicio bonificado con productos de alta rotación.',
    'Talleres gratuitos de automaquillaje y cuidado de la piel.',
    'Tienda virtual propia y pedidos directos a tu WhatsApp.'
  ],
  consultantButtonText: 'Quiero ser Consultora de Belleza',
  directorBadge: 'Carrera de Liderazgo',
  directorTitle: 'Directora Independiente & Líder',
  directorDesc: 'Forma, guía y empodera a tu propio equipo de consultoras. Escala a la cima corporativa con bonos de red e ingresos residuales.',
  directorBenefits: [
    'Bonificaciones por ventas grupales de toda tu red.',
    'Viajes de convención nacionales e internacionales.',
    'Auto 0 km en comodato y reconocimientos de prestigio.',
    'Mentoría ejecutiva personalizada con la Directora Yuli Cortés.'
  ],
  directorButtonText: 'Postularme para Líder / Directora',
  updatedAt: new Date().toISOString(),
};

const defaultAbout: AboutContentConfig = {
  timeline: DEFAULT_ABOUT_TIMELINE,
  workScenes: DEFAULT_ABOUT_SCENES,
  historyTag: 'Nuestra Historia & Propósito',
  historyTitle: 'Quiénes Somos',
  historyDesc: 'Somos una comunidad de líderes y consultoras de belleza que fusionamos la ciencia cosmética de Yanbal con un acompañamiento cercano para potenciar tu autoestima y bienestar.',
  missionTag: 'Misión de Equipo',
  missionTitle: 'Transformamos vidas a través de la belleza responsable y el liderazgo financiero.',
  missionDesc: 'Creemos que la cosmética va mucho más allá de un producto; es una herramienta de empoderamiento. Guiamos a mujeres en Colombia a construir negocios rentables sin sacrificar tiempo con su familia, respaldadas por una multinacional de 55 años de trayectoria.',
  consultantsCountText: '+45 Consultoras Activas',
  adviceTag: 'Asesoría Fisiológica',
  adviceTitle: 'Diagnóstico Cutáneo Personalizado',
  adviceDesc: 'Cada tipo de piel tiene necesidades distintas. Evaluamos tu fototipo y condición cutánea antes de recomendarte cualquier tratamiento.',
  updatedAt: new Date().toISOString(),
};

const initialUsers: AppUser[] = [
  {
    id: 'usr-1',
    name: 'Yuli Cortés',
    email: 'yuli.directora@yanbalprestige.com',
    role: 'DIRECTORA',
    documentId: '1020304050',
    phone: '+57 310 000 0000',
    zone: 'Neiva - Coordinación Central',
    active: true,
  },
  {
    id: 'usr-2',
    name: 'Carolina Mejía',
    email: 'carolina.consultora@yanbalprestige.com',
    role: 'CONSULTORA',
    documentId: '1098765432',
    phone: '+57 315 222 3344',
    zone: 'Neiva - Zona Sur',
    coverageZoneIds: ['zona-neiva-sur'],
    active: true,
    leaderId: 'usr-3',
  },
  {
    id: 'usr-3',
    name: 'Andrea Gómez',
    email: 'andrea.lider@yanbalprestige.com',
    role: 'LIDER_ZONA',
    documentId: '52890123',
    phone: '+57 320 888 9900',
    zone: 'Neiva - Centro y Occidente',
    coverageZoneIds: ['zona-neiva-centro'],
    active: true,
  },
  {
    id: 'usr-4',
    name: 'Paula Ríos',
    email: 'paula.rios@yanbalprestige.com',
    role: 'CONSULTORA',
    documentId: '1017888999',
    phone: '+57 312 555 7788',
    zone: 'Neiva - Zona Norte',
    coverageZoneIds: ['zona-neiva-norte'],
    active: true,
    leaderId: 'usr-3',
  },
  {
    id: 'usr-5',
    name: 'Diana Salazar',
    email: 'diana.salazar@yanbalprestige.com',
    role: 'CONSULTORA',
    documentId: '1122334455',
    phone: '+57 300 111 2233',
    zone: 'Corregimiento El Caguán',
    coverageZoneIds: ['zona-neiva-caguan'],
    active: true,
  },
  {
    id: 'usr-6',
    name: 'Laura Asistente',
    email: 'laura.asistente@yanbalprestige.com',
    role: 'ASISTENTE',
    documentId: '1033445566',
    phone: '+57 311 444 5566',
    zone: 'Sede Neiva',
    active: true,
  },
];

const initialClients: ConsultantClient[] = [
  {
    id: 'cli-1',
    consultantId: 'usr-2',
    name: 'Camila Restrepo',
    phone: '+57 312 456 7890',
    skinType: 'Mixta',
    favoriteCategory: 'Tratamiento Facial',
    notes: 'Usa Suero Extracto Divino cada noche. Le encanta la textura no grasa.',
    lastContactDate: '2026-04-12',
  },
  {
    id: 'cli-2',
    consultantId: 'usr-2',
    name: 'Valentina Morales',
    phone: '+57 318 999 1122',
    skinType: 'Normal',
    favoriteCategory: 'Perfumería',
    notes: 'Fanática de Ccori Cristal. Comprar en fechas especiales o promociones.',
    lastContactDate: '2026-04-18',
  },
  {
    id: 'cli-3',
    consultantId: 'usr-4',
    name: 'Laura Cárdenas',
    phone: '+57 301 444 8899',
    skinType: 'Seca',
    favoriteCategory: 'Protección Solar',
    notes: 'Piel sensible al sol. Prefiere texturas ligeras y sin fragancia.',
    lastContactDate: '2026-04-20',
  },
  {
    id: 'cli-4',
    consultantId: 'usr-3',
    name: 'Sofía Betancur',
    phone: '+57 310 777 1122',
    skinType: 'Grasa',
    favoriteCategory: 'Maquillaje',
    notes: 'Clienta de la líder. Busca base de cobertura media para eventos.',
    lastContactDate: '2026-04-22',
  },
  {
    id: 'cli-5',
    consultantId: 'usr-5',
    name: 'Marcela Ospina',
    phone: '+57 317 222 3344',
    skinType: 'Sensible',
    favoriteCategory: 'Joyería Fina',
    notes: 'Prefiere joyería hipoalergénica. Aún sin líder asignado.',
    lastContactDate: '2026-04-25',
  },
];

interface ConfigContextType {
  announcements: AnnouncementConfig;
  setAnnouncements: (config: AnnouncementConfig) => void;
  aboutContent: AboutContentConfig;
  setAboutContent: (config: AboutContentConfig) => void;
  joinContent: JoinContentConfig;
  setJoinContent: (config: JoinContentConfig) => void;
  products: Product[];
  saveProduct: (product: Product) => void;
  toggleProductActive: (id: string) => void;
  deleteProduct: (id: string) => void;
  users: AppUser[];
  saveUser: (user: AppUser) => void;
  toggleUserActive: (id: string) => void;
  deleteUser: (id: string) => void;
  clients: ConsultantClient[];
  addClient: (c: Omit<ConsultantClient, 'id'>) => void;
  updateClient: (c: ConsultantClient) => void;
  deleteClient: (id: string) => void;
  events: EventItem[];
  saveEvent: (event: EventItem) => void;
  deleteEvent: (id: string) => void;
  heroSlides: HeroSlide[];
  saveHeroSlide: (slide: HeroSlide) => void;
  toggleHeroSlide: (id: string) => void;
  deleteHeroSlide: (id: string) => void;
  linesAccordion: LineAccordionItem[];
  saveLineAccordion: (line: LineAccordionItem) => void;
  deleteLineAccordion: (id: string) => void;
  digitalCatalog: DigitalCatalogConfig;
  setDigitalCatalog: (cfg: DigitalCatalogConfig) => void;
  videoTips: VideoTipItem[];
  saveVideoTip: (vid: VideoTipItem) => void;
  toggleVideoTip: (id: string) => void;
  deleteVideoTip: (id: string) => void;
  tips: TipItem[];
  saveTip: (tip: TipItem) => void;
  toggleTip: (id: string) => void;
  deleteTip: (id: string) => void;
  resetRequests: PasswordResetRequest[];
  createResetRequest: (email: string, docId: string) => PasswordResetRequest;
  approveResetRequest: (reqId: string) => void;
  completeResetPassword: (reqId: string) => void;
  orders: Order[];
  saveOrder: (order: Order) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, paymentStatus?: PaymentStatus, deliveryStatus?: DeliveryStatus) => void;
  assignOrder: (orderId: string, consultantId: string, consultantName: string) => void;
  bulkAddProducts: (newProducts: Product[]) => Promise<number>;
  saveProductsBatchSilent: (
    newProducts: Product[],
    onProgress?: (done: number, total: number) => void,
    signal?: AbortSignal
  ) => Promise<number>;
  bulkAddUsers: (newUsers: AppUser[]) => Promise<{ saved: number; failed: number }>;
  legalDocs: LegalDocs;
  saveLegalDoc: (kind: LegalKind, doc: LegalDocument) => void;
  footerConfig: SiteFooterConfig;
  setFooterConfig: (config: SiteFooterConfig) => void;
  /** true cuando VITE_API_URL apunta al backend y los datos vienen de MySQL. */
  apiMode: boolean;
  apiLoading: boolean;
  apiError: string;
  campaigns: CampaignItem[];
  saveCampaign: (campaign: Partial<CampaignItem>) => Promise<CampaignItem | null>;
  expireDueCampaigns: () => Promise<void>;
  zones: CoverageZoneItem[];
  saveZone: (zone: Partial<CoverageZoneItem>) => Promise<CoverageZoneItem | null>;
  toggleZone: (id: string) => Promise<void>;
  deleteZone: (id: string) => Promise<void>;
  notifications: SystemNotificationItem[];
  unreadNotifications: number;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const apiMode = isApiConfigured();
  const { token, isAuthenticated, role } = useAuth();
  const { notify } = useToast();
  const { runTrackedJob } = useBackgroundTasks();
  const [apiLoading, setApiLoading] = useState(apiMode);
  const [apiError, setApiError] = useState('');
  const lastTokenRef = useRef<string | null>(null);

  // En modo API el estado nace vacío y se hidrata desde MySQL. Los seeds
  // locales solo se usan en modo demostración explícito.
  const prefix = apiMode ? 'api_' : '';
  const { data: announcements, updateData: setAnnouncements } = useCacheSync<AnnouncementConfig>('announcements_v4', defaultAnnouncements);
  const { data: aboutContent, updateData: setAboutContentState } = useCacheSync<AboutContentConfig>('about_content_v2', defaultAbout);
  const { data: joinContent, updateData: setJoinContent } = useCacheSync<JoinContentConfig>('join_content_v1', defaultJoinContent);
  const { data: products, updateData: setProducts } = useCacheSync<Product[]>(`${prefix}products_v1`, apiMode ? [] : productsData);
  const { data: users, updateData: setUsers } = useCacheSync<AppUser[]>(`${prefix}users_v1`, apiMode ? [] : initialUsers);
  const { data: clients, updateData: setClients } = useCacheSync<ConsultantClient[]>(`${prefix}clients_v1`, apiMode ? [] : initialClients);
  const { data: events, updateData: setEvents } = useCacheSync<EventItem[]>('events_v3', eventsData);
  const { data: heroSlides, updateData: setHeroSlides } = useCacheSync<HeroSlide[]>('hero_slides_v1', heroSlidesData);
  const { data: linesAccordion, updateData: setLinesAccordion } = useCacheSync<LineAccordionItem[]>('lines_accordion_v1', linesAccordionData);
  const { data: digitalCatalog, updateData: setDigitalCatalog } = useCacheSync<DigitalCatalogConfig>('digital_catalog_v4', digitalCatalogData);
  const { data: videoTips, updateData: setVideoTips } = useCacheSync<VideoTipItem[]>('video_tips_v2', videoTipsData);
  const { data: tips, updateData: setTips } = useCacheSync<TipItem[]>('tips_v1', tipsData);
  const { data: resetRequests, updateData: setResetRequests } = useCacheSync<PasswordResetRequest[]>('reset_requests_v3', []);
  const { data: legalDocs, updateData: setLegalDocs } = useCacheSync<LegalDocs>('legal_docs_v3', legalDefaults);
  const { data: footerConfig, updateData: setFooterConfig } = useCacheSync<SiteFooterConfig>('footer_config_v2', defaultFooter);
  const { data: orders, updateData: setOrders } = useCacheSync<Order[]>(`${prefix}orders_v1`, apiMode ? [] : initialOrders);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const { data: zones, updateData: setZones } = useCacheSync<CoverageZoneItem[]>(`${prefix}zones_neiva_v1`, [
    { id: 'zona-neiva-norte', name: 'Neiva - Zona Norte', city: 'Neiva', department: 'Huila', zoneType: 'urbana', activeConsultantCount: 1, isActive: true, order: 1 },
    { id: 'zona-neiva-centro', name: 'Neiva - Centro y Occidente', city: 'Neiva', department: 'Huila', zoneType: 'urbana', activeConsultantCount: 1, isActive: true, order: 2 },
    { id: 'zona-neiva-oriente', name: 'Neiva - Zona Oriente', city: 'Neiva', department: 'Huila', zoneType: 'urbana', activeConsultantCount: 0, isActive: true, order: 3 },
    { id: 'zona-neiva-sur', name: 'Neiva - Zona Sur', city: 'Neiva', department: 'Huila', zoneType: 'urbana', activeConsultantCount: 1, isActive: true, order: 4 },
    { id: 'zona-neiva-caguan', name: 'Corregimiento El Caguán', city: 'Neiva', department: 'Huila', zoneType: 'rural', activeConsultantCount: 1, isActive: true, order: 5 },
  ]);
  const [notifications, setNotifications] = useState<SystemNotificationItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const reportApiError = (error: unknown, fallback: string) => {
    const rawMessage = error instanceof Error ? error.message : 'Error de conexión con la API.';
    const isStaffView =
      typeof window !== 'undefined' && isOperationalRoute(window.location.pathname);
    const displayMessage =
      rawMessage === BACKEND_OFFLINE_MESSAGE && !isStaffView
        ? 'Presentamos intermitencia temporal al conectar. Intenta de nuevo en unos momentos.'
        : rawMessage;
    setApiError(rawMessage);
    notify(`${fallback}: ${displayMessage}`, 'error');
  };

  // Cache-first: pinta lo que ya está en localStorage y revalida en silencio.
  // No se recarga la página ni se vacía la pantalla mientras llega la API.
  useEffect(() => {
    if (!apiMode) return;
    let cancelled = false;

    const load = async (silent = false) => {
      if (!silent) setApiLoading(true);
      if (!silent) setApiError('');

      try {
        const canManageAll = isAuthenticated && (role === 'DIRECTORA' || role === 'ASISTENTE' || role === 'SUPER_ADMIN');
        const isStaff = isAuthenticated && role !== 'CLIENTE';
        const [remoteProducts, remoteSlides, remoteEvents, remoteVideos, remoteTips, remoteCampaigns, remoteZones, remoteAbout] =
          await Promise.all([
            isStaff ? api.getStaffProducts(!canManageAll) : api.getProducts(true),
            api.getHeroSlides(),
            api.getEvents(),
            api.getVideoTips(),
            canManageAll
              ? api.getAllTips().catch(() => api.getTips())
              : api.getTips(),
            api.getCampaigns(false).catch(() => null),
            api.getZones(!canManageAll).catch(() => null),
            api.getAboutSection().catch(() => null),
          ]);

        if (!cancelled && remoteProducts) {
          setProducts(remoteProducts.map(mapApiProduct));
        } else if (!cancelled && (products.length === 0 || (products.length <= 3 && productsData.length > products.length))) {
          // Regla 14 (Resiliencia Offline): si la API no responde en frío, respalda con semilla C12 para nunca mostrar catálogo vacío o incompleto.
          setProducts(productsData);
        }
        if (!cancelled && remoteCampaigns) {
          setCampaigns(remoteCampaigns);
          const liveCampaign = remoteCampaigns.find(
            (c) => c.isActive && Date.parse(c.endDate) > Date.now()
          );
          if (liveCampaign) {
            setAnnouncements((prev) => {
              const prevEndMs = prev.campaignEndDate ? Date.parse(prev.campaignEndDate) : 0;
              if (Number.isFinite(prevEndMs) && prevEndMs > Date.now()) return prev;
              return {
                ...prev,
                campaignName: liveCampaign.name,
                campaignEndDate: liveCampaign.endDate,
                updatedAt: new Date().toISOString(),
              };
            });
          }
        }
        if (!cancelled && remoteZones && remoteZones.length > 0) {
          setZones(remoteZones);
        }
        if (!cancelled && remoteSlides && remoteSlides.length > 0) {
          setHeroSlides(remoteSlides.map(mapApiHeroSlide));
        }
        if (!cancelled && remoteEvents && remoteEvents.length > 0) {
          setEvents(remoteEvents.map(mapApiEventItem));
        }
        if (!cancelled && remoteVideos && remoteVideos.length > 0) {
          setVideoTips(remoteVideos.map(mapApiVideoTip));
        }
        if (!cancelled && remoteTips && remoteTips.length > 0) {
          setTips(remoteTips.map(mapApiTip).sort((a, b) => a.order - b.order));
        }
        if (!cancelled && remoteAbout?.jsonPayload) {
          try {
            const parsedAbout = JSON.parse(remoteAbout.jsonPayload) as Partial<AboutContentConfig>;
            setAboutContentState({
              ...defaultAbout,
              ...parsedAbout,
              timeline:
                parsedAbout.timeline && parsedAbout.timeline.length > 0
                  ? parsedAbout.timeline
                  : defaultAbout.timeline,
              workScenes:
                parsedAbout.workScenes && parsedAbout.workScenes.length > 0
                  ? parsedAbout.workScenes
                  : defaultAbout.workScenes,
            });
          } catch {
            // Mantener valores actuales si el JSON remoto está dañado
          }
        }

        if (!isAuthenticated) {
          if (!cancelled) {
            // Si la API no responde en frío, conserva semilla pública para enlaces ?asesora= y rotación offline (Regla 14).
            setUsers(remoteProducts ? [] : initialUsers);
            setClients([]);
            setOrders([]);
            setNotifications([]);
            setUnreadNotifications(0);
          }
          return;
        }

        try {
          const notifRes = await api.getNotifications();
          if (!cancelled) {
            setNotifications(notifRes.items);
            setUnreadNotifications(notifRes.unread);
          }
        } catch {
          // Opcional en entornos sin tablas migradas
        }

        // El backend recorta la respuesta según el rol:
        // directora = toda la red, líder = su equipo, consultora = lo propio.
        let remoteUsers: ApiUser[] = [];
        try {
          remoteUsers = await api.getUsers();
        } catch {
          try {
            remoteUsers = [await api.getMe()];
          } catch {
            remoteUsers = [];
          }
        }

        let remoteClients: ApiClient[] = [];
        try {
          remoteClients = await api.getAllClients();
        } catch {
          try {
            remoteClients = await api.getClients();
          } catch {
            remoteClients = [];
          }
        }

        const remoteOrders = await api.getOrders();

        if (cancelled) return;
        setUsers(remoteUsers.map(mapApiUser));
        setClients(remoteClients.map(mapApiClient));
        setOrders(remoteOrders.map(mapApiOrder));
      } catch (error) {
        // Durante mantenimiento el sitio muestra MaintenanceScreen sin apilar toasts de error.
        if (error instanceof MaintenanceModeError) return;
        // En una revalidación silenciosa no se interrumpe al usuario; solo
        // se registra el error para diagnóstico.
        if (!cancelled && !silent) reportApiError(error, 'No se pudieron cargar los datos');
      } finally {
        if (!cancelled && !silent) setApiLoading(false);
      }
    };

    // Si cambia la cuenta (no en el primer montaje), limpia para no mezclar
    // datos de dos usuarios. En carga normal se conserva la caché.
    if (
      lastTokenRef.current &&
      token &&
      lastTokenRef.current !== token &&
      !cancelled
    ) {
      setUsers([]);
      setClients([]);
      setOrders([]);
    }
    lastTokenRef.current = token;

    void load(false);

    let wasOffline = false;
    const onBackendStatus = (ev: Event) => {
      const detail = (ev as CustomEvent<{ online?: boolean }>).detail;
      if (!detail) return;
      if (!detail.online) {
        wasOffline = true;
      } else if (wasOffline) {
        wasOffline = false;
        void load(true);
      }
    };

    const revalidate = () => {
      if (document.visibilityState === 'visible') void load(true);
    };
    window.addEventListener('zorvela:backend-status', onBackendStatus);
    window.addEventListener('focus', revalidate);
    document.addEventListener('visibilitychange', revalidate);
    const interval = window.setInterval(() => void load(true), 120_000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('zorvela:backend-status', onBackendStatus);
      window.removeEventListener('focus', revalidate);
      document.removeEventListener('visibilitychange', revalidate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiMode, isAuthenticated, token, role]);

  const upsertOrder = (order: Order) =>
    setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);

  // Carga Masiva Catálogo (lotes de 40 con progreso y seguimiento en segundo plano)
  const saveProductsBatchSilent = async (
    newProducts: Product[],
    onProgress?: (done: number, total: number) => void,
    signal?: AbortSignal
  ): Promise<number> => {
    if (newProducts.length === 0) return 0;
    if (!apiMode) {
      setProducts((prev) => {
        const map = new Map(prev.map((p) => [p.code.trim().toUpperCase(), p]));
        for (const p of newProducts) map.set(p.code.trim().toUpperCase(), p);
        return Array.from(map.values());
      });
      onProgress?.(newProducts.length, newProducts.length);
      return newProducts.length;
    }

    const savedAll: Product[] = [];
    for (let i = 0; i < newProducts.length; i += 40) {
      if (signal?.aborted) throw new DOMException('Carga cancelada', 'AbortError');
      const chunk = newProducts.slice(i, i + 40).map(toApiProduct);
      const res = await api.saveProductBatch(chunk);
      const mappedChunk = (res.products || []).map(mapApiProduct);
      savedAll.push(...mappedChunk);
      setProducts((prev) => {
        const map = new Map(prev.map((item) => [item.id, item]));
        for (const item of mappedChunk) map.set(item.id, item);
        return Array.from(map.values());
      });
      onProgress?.(Math.min(i + chunk.length, newProducts.length), newProducts.length);
    }
    return savedAll.length;
  };

  const bulkAddProducts = async (newProducts: Product[]): Promise<number> => {
    if (newProducts.length === 0) return 0;
    const total = newProducts.length;
    const saved = await runTrackedJob(
      {
        kind: 'catalog_batch_upload',
        title: `Subiendo ${total} productos al catálogo`,
        subtitle: `Preparando carga por lotes de ${Math.min(40, total)} referencias...`,
        routeTarget: '/admin/catalogo',
        totalCount: total,
        canCancel: true,
      },
      async (ctrl) => {
        const count = await saveProductsBatchSilent(
          newProducts,
          (done, all) => {
            ctrl.updateProgress(
              Math.round((done / Math.max(all, 1)) * 100),
              `Guardando catálogo (${done}/${all} referencias)...`,
              { processedCount: done, totalCount: all }
            );
          },
          ctrl.signal
        );
        return {
          summary: `${count} referencias importadas correctamente al catálogo.`,
          status: 'completed',
          processedCount: count,
          result: count,
        };
      }
    );
    return saved ?? 0;
  };

  // Carga Masiva Usuarios en lotes concurrentes con reporte real de guardados/errores
  const bulkAddUsers = async (newUsers: AppUser[]): Promise<{ saved: number; failed: number }> => {
    if (newUsers.length === 0) return { saved: 0, failed: 0 };
    const total = newUsers.length;
    const outcome = await runTrackedJob(
      {
        kind: 'user_batch_upload',
        title: `Importando ${total} integrantes a la red`,
        subtitle: `Iniciando carga masiva de ${total} integrantes...`,
        routeTarget: '/admin/usuarios',
        totalCount: total,
        canCancel: true,
      },
      async (ctrl) => {
        if (!apiMode) {
          setUsers((prev) => {
            const map = new Map(prev.map((u) => [u.email.toLowerCase(), u]));
            for (const u of newUsers) map.set(u.email.toLowerCase(), u);
            return Array.from(map.values());
          });
          return {
            summary: `${total} integrantes importados correctamente.`,
            status: 'completed',
            processedCount: total,
            failedCount: 0,
            result: { saved: total, failed: 0 },
          };
        }

        let savedCount = 0;
        let failedCount = 0;
        for (let i = 0; i < newUsers.length; i += 5) {
          if (ctrl.signal.aborted) throw new DOMException('Carga cancelada', 'AbortError');
          const batch = newUsers.slice(i, i + 5);
          const settled = await Promise.allSettled(
            batch.map((u) => api.saveUser(toApiUser(u)).then(mapApiUser))
          );
          const batchSaved: AppUser[] = [];
          for (const item of settled) {
            if (item.status === 'fulfilled') {
              savedCount++;
              batchSaved.push(item.value);
            } else {
              failedCount++;
            }
          }
          if (batchSaved.length > 0) {
            setUsers((prev) => {
              const map = new Map(prev.map((u) => [u.id, u]));
              for (const u of batchSaved) map.set(u.id, u);
              return Array.from(map.values());
            });
          }
          const done = Math.min(i + batch.length, total);
          ctrl.updateProgress(
            Math.round((done / total) * 100),
            `Registrando integrantes (${done}/${total} · ${failedCount} error)...`,
            { processedCount: savedCount, totalCount: total, failedCount }
          );
        }

        return {
          summary:
            failedCount > 0
              ? `${savedCount} guardados · ${failedCount} no pudieron registrarse.`
              : `${savedCount} integrantes registrados correctamente en la red.`,
          status: 'completed',
          processedCount: savedCount,
          failedCount,
          result: { saved: savedCount, failed: failedCount },
        };
      }
    );
    return outcome ?? { saved: 0, failed: 0 };
  };

  // CRUD Pedidos & Ventas
  const saveOrder = async (order: Order): Promise<Order | null> => {
    if (!apiMode) {
      let resolvedOrder = { ...order };
      if (order.source === 'web_catalogo') {
        const validWp = (p?: string) => (p || '').replace(/\D/g, '').length >= 10;
        const refUser = order.referredConsultantId
          ? users.find((u) => u.active && u.id === order.referredConsultantId && validWp(u.phone))
          : undefined;
        const exactPool = !refUser && order.coverageZoneId
          ? users.filter(
              (u) =>
                u.active &&
                (u.role === 'CONSULTORA' || u.role === 'LIDER_ZONA') &&
                validWp(u.phone) &&
                (u.coverageZoneIds?.includes(order.coverageZoneId!) ||
                  u.zone.trim().toLowerCase() === (order.coverageZone || '').trim().toLowerCase())
            )
          : [];
        const directorFallback = users.find((u) => u.active && u.role === 'DIRECTORA');
        const chosen = refUser || exactPool[0] || directorFallback;
        if (chosen) {
          resolvedOrder = {
            ...resolvedOrder,
            consultantId: chosen.id,
            consultantName: chosen.name,
            consultantPhone: chosen.phone,
          };
        }
      }
      upsertOrder(resolvedOrder);
      return resolvedOrder;
    }

    const exists = orders.some((o) => o.id === order.id);
    try {
      const saved = exists
        ? await api.updateOrderPayments(order.id, toApiPayments(order.payments || []))
        : await api.createOrder(toApiCreateOrder(order));
      const mapped = mapApiOrder(saved);
      upsertOrder(mapped);
      return mapped;
    } catch (error) {
      reportApiError(error, 'No se pudo guardar el pedido');
      return null;
    }
  };

  const updateOrderStatus = (
    orderId: string,
    paymentStatus?: PaymentStatus,
    deliveryStatus?: DeliveryStatus
  ) => {
    if (!apiMode) {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          const nextDelivery = deliveryStatus ?? o.deliveryStatus;
          const paid =
            o.payments && o.payments.length > 0
              ? o.payments.reduce((sum, p) => sum + p.amount, 0)
              : o.paymentStatus === 'pagado'
                ? o.totalAmount
                : 0;
          const recalculated: PaymentStatus =
            paid <= 0 ? 'pendiente' : paid + 0.5 >= o.totalAmount ? 'pagado' : 'abono';
          return {
            ...o,
            paymentStatus:
              paymentStatus ??
              (nextDelivery === 'cancelado'
                ? 'anulada'
                : o.paymentStatus === 'anulada'
                  ? recalculated
                  : o.paymentStatus),
            deliveryStatus: nextDelivery,
            updatedAt: new Date().toISOString(),
          };
        })
      );
      return;
    }

    // El estado de pago ya no se envía: el backend lo deriva de los abonos
    // y de la anulación.
    if (!deliveryStatus) return;
    void api
      .updateOrderStatus(orderId, { deliveryStatus })
      .then(() => {
        setOrders((prev) =>
          prev.map((o) => {
            if (o.id !== orderId) return o;
            const paid =
              o.payments && o.payments.length > 0
                ? o.payments.reduce((sum, p) => sum + p.amount, 0)
                : o.paymentStatus === 'pagado'
                  ? o.totalAmount
                  : 0;
            const derived =
              deliveryStatus === 'cancelado'
                ? 'anulada'
                : paid <= 0
                  ? 'pendiente'
                  : paid + 0.5 >= o.totalAmount
                    ? 'pagado'
                    : 'abono';
            return {
              ...o,
              deliveryStatus,
              paymentStatus: derived,
              updatedAt: new Date().toISOString(),
            };
          })
        );
      })
      .catch((error) => reportApiError(error, 'No se pudo actualizar la entrega'));
  };

  const assignOrder = (orderId: string, consultantId: string, consultantName: string) => {
    const matchedPhone = users.find((u) => u.id === consultantId)?.phone;
    if (!apiMode) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, consultantId, consultantName, consultantPhone: matchedPhone || o.consultantPhone, updatedAt: new Date().toISOString() }
            : o
        )
      );
      return;
    }

    void api
      .assignOrder(orderId, consultantId, consultantName)
      .then((res) => {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  consultantId,
                  consultantName,
                  consultantPhone: res.consultantPhone || matchedPhone || o.consultantPhone,
                  updatedAt: new Date().toISOString(),
                }
              : o
          )
        );
      })
      .catch((error) => reportApiError(error, 'No se pudo reasignar el pedido'));
  };

  // CRUD Catálogo
  const saveProduct = (prod: Product) => {
    if (!apiMode) {
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === prod.id);
        return exists ? prev.map((p) => (p.id === prod.id ? prod : p)) : [prod, ...prev];
      });
      return;
    }

    void api
      .saveProduct(toApiProduct(prod))
      .then((saved) => {
        const mapped = mapApiProduct(saved);
        setProducts((prev) => [mapped, ...prev.filter((p) => p.id !== mapped.id)]);
      })
      .catch((error) => reportApiError(error, 'No se pudo guardar el producto'));
  };

  const toggleProductActive = (id: string) => {
    if (!apiMode) {
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
      return;
    }
    void api
      .toggleProduct(id)
      .then(() =>
        setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)))
      )
      .catch((error) => reportApiError(error, 'No se pudo cambiar el estado del producto'));
  };

  const deleteProduct = (id: string) => {
    if (!apiMode) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    void api
      .deleteProduct(id)
      .then(() => setProducts((prev) => prev.filter((p) => p.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar el producto'));
  };

  // CRUD Usuarios
  const saveUser = (u: AppUser) => {
    if (!apiMode) {
      setUsers((prev) => {
        const exists = prev.some((item) => item.id === u.id);
        return exists ? prev.map((item) => (item.id === u.id ? u : item)) : [u, ...prev];
      });
      return;
    }

    void api
      .saveUser(toApiUser(u))
      .then(async (saved) => {
        const mapped = mapApiUser(saved);
        setUsers((prev) => [mapped, ...prev.filter((item) => item.id !== mapped.id)]);
        const refreshedZones = await api.getZones(false);
        if (refreshedZones) setZones(refreshedZones);
      })
      .catch((error) => reportApiError(error, 'No se pudo guardar el integrante'));
  };

  const toggleUserActive = (id: string) => {
    if (!apiMode) {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)));
      return;
    }
    void api
      .toggleUser(id)
      .then(() =>
        setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)))
      )
      .catch((error) => reportApiError(error, 'No se pudo cambiar el estado del integrante'));
  };

  const deleteUser = (id: string) => {
    if (!apiMode) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
      return;
    }
    void api
      .deleteUser(id)
      .then(() => setUsers((prev) => prev.filter((u) => u.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar el integrante'));
  };

  // CRUD Clientas CRM
  const addClient = (c: Omit<ConsultantClient, 'id'>) => {
    const newClient: ConsultantClient = { ...c, id: `cli-${Date.now()}` };
    if (!apiMode) {
      setClients((prev) => [newClient, ...prev]);
      return;
    }
    void api
      .saveClient(toApiClient(newClient))
      .then((saved) => setClients((prev) => [mapApiClient(saved), ...prev]))
      .catch((error) => reportApiError(error, 'No se pudo guardar la clienta'));
  };

  const updateClient = (c: ConsultantClient) => {
    if (!apiMode) {
      setClients((prev) => prev.map((item) => (item.id === c.id ? c : item)));
      return;
    }
    void api
      .saveClient(toApiClient(c))
      .then((saved) => {
        const mapped = mapApiClient(saved);
        setClients((prev) => prev.map((item) => (item.id === mapped.id ? mapped : item)));
      })
      .catch((error) => reportApiError(error, 'No se pudo actualizar la clienta'));
  };

  const deleteClient = (id: string) => {
    if (!apiMode) {
      setClients((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    const client = clients.find((item) => item.id === id);
    if (!client?.consultantId) {
      notify('No se pudo identificar la consultora dueña de la ficha.', 'error');
      return;
    }
    void api
      .deleteClient(id, client.consultantId)
      .then(() => setClients((prev) => prev.filter((item) => item.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar la clienta'));
  };

  // CRUD Eventos
  const saveEvent = (ev: EventItem) => {
    const upsertLocal = (item: EventItem) =>
      setEvents((prev) => {
        const exists = prev.some((e) => e.id === item.id);
        return exists ? prev.map((e) => (e.id === item.id ? item : e)) : [item, ...prev];
      });

    if (!apiMode) {
      upsertLocal(ev);
      return;
    }

    void api
      .saveEvent(toApiEventItem(ev))
      .then((saved) => upsertLocal(mapApiEventItem(saved)))
      .catch((error) => reportApiError(error, 'No se pudo guardar el evento'));
  };

  const deleteEvent = (id: string) => {
    if (!apiMode) {
      setEvents((prev) => prev.filter((e) => e.id !== id));
      return;
    }
    void api
      .deleteEvent(id)
      .then(() => setEvents((prev) => prev.filter((e) => e.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar el evento'));
  };

  // CRUD Hero Slides
  const saveHeroSlide = (s: HeroSlide) => {
    const upsertLocal = (item: HeroSlide) =>
      setHeroSlides((prev) => {
        const exists = prev.some((slide) => slide.id === item.id);
        return exists ? prev.map((slide) => (slide.id === item.id ? item : slide)) : [...prev, item];
      });

    if (!apiMode) {
      upsertLocal(s);
      return;
    }

    const order = Math.max(0, heroSlides.findIndex((item) => item.id === s.id));
    void api
      .saveHeroSlide(toApiHeroSlide(s, order))
      .then((saved) => upsertLocal(mapApiHeroSlide(saved)))
      .catch((error) => reportApiError(error, 'No se pudo guardar el slide'));
  };

  const toggleHeroSlide = (id: string) => {
    const target = heroSlides.find((s) => s.id === id);
    if (!target) return;
    const updated = { ...target, active: !target.active };
    if (!apiMode) {
      setHeroSlides((prev) => prev.map((s) => (s.id === id ? updated : s)));
      return;
    }
    const order = Math.max(0, heroSlides.findIndex((s) => s.id === id));
    void api
      .saveHeroSlide(toApiHeroSlide(updated, order))
      .then((saved) => {
        const mapped = mapApiHeroSlide(saved);
        setHeroSlides((prev) => prev.map((s) => (s.id === id ? mapped : s)));
      })
      .catch((error) => reportApiError(error, 'No se pudo cambiar el estado del slide'));
  };

  const deleteHeroSlide = (id: string) => {
    if (!apiMode) {
      setHeroSlides((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    void api
      .deleteHeroSlide(id)
      .then(() => setHeroSlides((prev) => prev.filter((s) => s.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar el slide'));
  };

  // CRUD Líneas
  const saveLineAccordion = (line: LineAccordionItem) => {
    setLinesAccordion((prev) => {
      const exists = prev.some((l) => l.id === line.id);
      return exists ? prev.map((l) => (l.id === line.id ? line : l)) : [...prev, line];
    });
  };
  const deleteLineAccordion = (id: string) => {
    setLinesAccordion((prev) => prev.filter((l) => l.id !== id));
  };

  // CRUD Videos
  const saveVideoTip = (vid: VideoTipItem) => {
    const upsertLocal = (item: VideoTipItem) =>
      setVideoTips((prev) => {
        const exists = prev.some((v) => v.id === item.id);
        return exists ? prev.map((v) => (v.id === item.id ? item : v)) : [...prev, item];
      });

    if (!apiMode) {
      upsertLocal(vid);
      return;
    }

    const order = Math.max(0, videoTips.findIndex((v) => v.id === vid.id));
    void api
      .saveVideoTip(toApiVideoTip(vid, order))
      .then((saved) => upsertLocal(mapApiVideoTip(saved)))
      .catch((error) => reportApiError(error, 'No se pudo guardar el video tip'));
  };

  const toggleVideoTip = (id: string) => {
    const target = videoTips.find((v) => v.id === id);
    if (!target) return;
    const updated = { ...target, active: !target.active };
    if (!apiMode) {
      setVideoTips((prev) => prev.map((v) => (v.id === id ? updated : v)));
      return;
    }
    const order = Math.max(0, videoTips.findIndex((v) => v.id === id));
    void api
      .saveVideoTip(toApiVideoTip(updated, order))
      .then((saved) => {
        const mapped = mapApiVideoTip(saved);
        setVideoTips((prev) => prev.map((v) => (v.id === id ? mapped : v)));
      })
      .catch((error) => reportApiError(error, 'No se pudo cambiar el estado del video tip'));
  };

  const deleteVideoTip = (id: string) => {
    if (!apiMode) {
      setVideoTips((prev) => prev.filter((v) => v.id !== id));
      return;
    }
    void api
      .deleteVideoTip(id)
      .then(() => setVideoTips((prev) => prev.filter((v) => v.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar el video tip'));
  };

  // CRUD Tips & Consejos
  const saveLegalDoc = (kind: LegalKind, doc: LegalDocument) => {
    setLegalDocs((prev) => ({ ...prev, [kind]: doc }));
  };

  const saveTip = (tip: TipItem) => {
    const upsertLocal = (item: TipItem) =>
      setTips((prev) => {
        const exists = prev.some((t) => t.id === item.id);
        const next = exists ? prev.map((t) => (t.id === item.id ? item : t)) : [item, ...prev];
        return next.sort((a, b) => a.order - b.order);
      });

    if (!apiMode) {
      upsertLocal(tip);
      return;
    }

    void api
      .saveTip(toApiTip(tip))
      .then((saved) => upsertLocal(mapApiTip(saved)))
      .catch((error) => reportApiError(error, 'No se pudo guardar el consejo'));
  };

  const toggleTip = (id: string) => {
    const target = tips.find((t) => t.id === id);
    if (!target) return;
    const updated = { ...target, active: !target.active, updatedAt: new Date().toISOString() };
    if (!apiMode) {
      setTips((prev) => prev.map((t) => (t.id === id ? updated : t)));
      return;
    }
    void api
      .saveTip(toApiTip(updated))
      .then((saved) => {
        const mapped = mapApiTip(saved);
        setTips((prev) => prev.map((t) => (t.id === id ? mapped : t)));
      })
      .catch((error) => reportApiError(error, 'No se pudo cambiar el estado del consejo'));
  };

  const deleteTip = (id: string) => {
    if (!apiMode) {
      setTips((prev) => prev.filter((t) => t.id !== id));
      return;
    }
    void api
      .deleteTip(id)
      .then(() => setTips((prev) => prev.filter((t) => t.id !== id)))
      .catch((error) => reportApiError(error, 'No se pudo eliminar el consejo'));
  };

  // Recuperación OTP
  const createResetRequest = (email: string, docId: string): PasswordResetRequest => {
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    const randomPin = Math.floor(100000 + Math.random() * 900000).toString();
    const newReq: PasswordResetRequest = {
      id: `req-${Date.now()}`,
      userEmail: email,
      userName: user ? user.name : 'Consultora Yanbal',
      pinCode: randomPin,
      documentId: docId,
      status: user && user.documentId === docId ? 'approved' : 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };
    setResetRequests((prev) => [newReq, ...prev]);
    return newReq;
  };
  const approveResetRequest = (reqId: string) => {
    setResetRequests((prev) => prev.map((r) => (r.id === reqId ? { ...r, status: 'approved' } : r)));
  };
  const completeResetPassword = (reqId: string) => {
    setResetRequests((prev) => prev.map((r) => (r.id === reqId ? { ...r, status: 'completed' } : r)));
  };

  const refreshNotifications = async () => {
    if (!apiMode || !isAuthenticated) return;
    try {
      const res = await api.getNotifications();
      setNotifications(res.items);
      setUnreadNotifications(res.unread);
    } catch {
      // ignore transient errors
    }
  };

  const markNotificationRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadNotifications((prev) => Math.max(0, prev - 1));
    if (apiMode) {
      await api.markNotificationRead(id).catch(() => undefined);
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
    if (apiMode) {
      await api.markAllNotificationsRead().catch(() => undefined);
    }
  };

  const saveCampaign = async (campaign: Partial<CampaignItem>): Promise<CampaignItem | null> => {
    if (!apiMode) return null;
    try {
      const saved = await api.saveCampaign(campaign);
      setCampaigns((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);

      const canManageAll =
        isAuthenticated && (role === 'DIRECTORA' || role === 'ASISTENTE' || role === 'SUPER_ADMIN');
      const isStaff = isAuthenticated && role !== 'CLIENTE';
      const remoteProducts = await (
        isStaff ? api.getStaffProducts(!canManageAll) : api.getProducts(true)
      ).catch(() => null);
      if (remoteProducts) {
        setProducts(remoteProducts.map(mapApiProduct));
      }

      if (saved.isActive && saved.endDate) {
        setAnnouncements((prev) => {
          const isStale =
            !prev.campaignEndDate || Date.parse(prev.campaignEndDate) <= Date.now();
          const matchesCampaign = prev.campaignName
            .toLowerCase()
            .includes(saved.code.toLowerCase());
          if (!isStale && !matchesCampaign) return prev;
          return {
            ...prev,
            campaignName: saved.name,
            campaignEndDate: saved.endDate,
            updatedAt: new Date().toISOString(),
          };
        });
      }

      await refreshNotifications();
      return saved;
    } catch (error) {
      reportApiError(error, 'No se pudo guardar la campaña');
      return null;
    }
  };

  const expireDueCampaigns = async () => {
    if (!apiMode) return;
    try {
      const res = await api.expireDueCampaigns();
      const canManageAll =
        isAuthenticated && (role === 'DIRECTORA' || role === 'ASISTENTE' || role === 'SUPER_ADMIN');
      const isStaff = isAuthenticated && role !== 'CLIENTE';
      const [remoteCampaigns, remoteProducts] = await Promise.all([
        api.getCampaigns(false),
        isStaff ? api.getStaffProducts(!canManageAll) : api.getProducts(true),
      ]);
      if (remoteCampaigns) setCampaigns(remoteCampaigns);
      if (remoteProducts) setProducts(remoteProducts.map(mapApiProduct));
      await refreshNotifications();
      notify(
        res.expiredCampaigns > 0
          ? `${res.expiredCampaigns} campaña(s) cerrada(s) y ${res.deactivatedProducts} producto(s) pausados.`
          : 'No hay campañas vencidas pendientes.',
        'info'
      );
    } catch (error) {
      reportApiError(error, 'Error revisando vencimiento de campañas');
    }
  };

  const saveZone = async (zone: Partial<CoverageZoneItem>): Promise<CoverageZoneItem | null> => {
    const upsertLocalZone = (item: CoverageZoneItem) => {
      setZones((prev) =>
        [...prev.filter((z) => z.id !== item.id), item].sort(
          (a, b) => a.city.localeCompare(b.city, 'es') || a.order - b.order
        )
      );
    };

    if (!apiMode) {
      const localItem: CoverageZoneItem = {
        id: zone.id || `zona-${Date.now()}`,
        name: zone.name || 'Sector',
        city: zone.city || 'Neiva',
        department: zone.department || 'Huila',
        zoneType: zone.zoneType || 'urbana',
        responsibleLeaderId: zone.responsibleLeaderId || null,
        fallbackWhatsapp: zone.fallbackWhatsapp || null,
        activeConsultantCount: zone.activeConsultantCount ?? 0,
        isActive: zone.isActive ?? true,
        order: zone.order ?? 10,
      };
      upsertLocalZone(localItem);
      return localItem;
    }

    try {
      const saved = await api.saveZone(zone);
      const refreshed = await api.getZones(false);
      if (refreshed) setZones(refreshed);
      else upsertLocalZone(saved);
      return saved;
    } catch (error) {
      // Respaldo si el backend local está detenido para permitir demostración interactiva
      if (error instanceof TypeError) {
        const fallbackItem: CoverageZoneItem = {
          id: zone.id || `zona-${Date.now()}`,
          name: zone.name || 'Sector',
          city: zone.city || 'Neiva',
          department: zone.department || 'Huila',
          zoneType: zone.zoneType || 'urbana',
          responsibleLeaderId: zone.responsibleLeaderId || null,
          fallbackWhatsapp: zone.fallbackWhatsapp || null,
          activeConsultantCount: zone.activeConsultantCount ?? 0,
          isActive: zone.isActive ?? true,
          order: zone.order ?? 10,
        };
        upsertLocalZone(fallbackItem);
        return fallbackItem;
      }
      reportApiError(error, 'No se pudo guardar el sector');
      return null;
    }
  };

  const toggleZone = async (id: string) => {
    setZones((prev) => prev.map((z) => (z.id === id ? { ...z, isActive: !z.isActive } : z)));
    if (!apiMode) return;
    try {
      await api.toggleZone(id);
    } catch (error) {
      if (!(error instanceof TypeError)) reportApiError(error, 'No se pudo cambiar el estado del sector');
    }
  };

  const setAboutContent = (next: AboutContentConfig) => {
    setAboutContentState(next);
    if (!apiMode) return;
    void api
      .saveAboutSection(JSON.stringify(next))
      .catch((error) => reportApiError(error, 'No se pudo guardar Quiénes Somos'));
  };

  const deleteZone = async (id: string) => {
    setZones((prev) => prev.filter((z) => z.id !== id));
    if (!apiMode) return;
    try {
      await api.deleteZone(id);
    } catch (error) {
      if (!(error instanceof TypeError)) reportApiError(error, 'No se pudo eliminar el sector');
    }
  };

  return (
    <ConfigContext.Provider
      value={{
        announcements, setAnnouncements,
        aboutContent, setAboutContent,
        joinContent, setJoinContent,
        products, saveProduct, toggleProductActive, deleteProduct,
        users, saveUser, toggleUserActive, deleteUser,
        clients, addClient, updateClient, deleteClient,
        events, saveEvent, deleteEvent,
        heroSlides, saveHeroSlide, toggleHeroSlide, deleteHeroSlide,
        linesAccordion, saveLineAccordion, deleteLineAccordion,
        digitalCatalog, setDigitalCatalog,
        videoTips, saveVideoTip, toggleVideoTip, deleteVideoTip,
        tips, saveTip, toggleTip, deleteTip,
        resetRequests, createResetRequest, approveResetRequest, completeResetPassword,
        orders, saveOrder, updateOrderStatus, assignOrder, bulkAddProducts, saveProductsBatchSilent, bulkAddUsers,
        legalDocs, saveLegalDoc, footerConfig, setFooterConfig,
        apiMode, apiLoading, apiError,
        campaigns, saveCampaign, expireDueCampaigns,
        zones, saveZone, toggleZone, deleteZone,
        notifications, unreadNotifications, markNotificationRead, markAllNotificationsRead, refreshNotifications,
      }}
    >
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => {
  const context = useContext(ConfigContext);
  if (!context) throw new Error('useConfig debe usarse dentro de ConfigProvider');
  return context;
};
