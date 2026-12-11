import type { LeadProspect } from '../types';
import type {
  ApiClient,
  ApiUser,
  ApiProduct,
  ApiOrder,
  ApiHeroSlide,
  ApiVideoTip,
  ApiTip,
  ApiEventItem,
} from './apiMappers';
import type { CampaignItem, CoverageZoneItem, SystemNotificationItem } from '../types';
import {
  dispatchBackendStatusSignal,
  dispatchMaintenanceSignal,
  trackActivity,
} from '../utils/telemetryTracker';
import { beginLoading, endLoading } from '../utils/loadingBus';

import {
  buildApiUrl,
  getApiBaseUrl,
  isApiConfigured as hasConfiguredApi,
} from '../utils/apiBase';

export const BACKEND_OFFLINE_MESSAGE =
  'El servidor (backend) está apagado o no responde en este momento. Verifica que el backend esté encendido e intenta de nuevo.';

export class MaintenanceModeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MaintenanceModeError';
  }
}

export const isApiConfigured = hasConfiguredApi;

export type { ApiUser } from './apiMappers';

export interface ApiLoginResponse {
  success: boolean;
  message: string;
  token: string;
  user?: ApiUser;
}

/** Cabecera Authorization unificada. Antes se leía `auth_token` y el login
 * guardaba `yanbal_auth_token`, por lo que el JWT nunca se enviaba. */
const authHeaders = (): Record<string, string> => {
  const token =
    localStorage.getItem('yanbal_auth_token') || localStorage.getItem('auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const inspectResponseAvailability = async (
  res: Response
): Promise<'ok' | 'offline' | 'db_unavailable' | 'maintenance'> => {
  if (res.status === 502 || res.status === 504) {
    dispatchBackendStatusSignal({
      online: false,
      reason: 'offline',
      message: BACKEND_OFFLINE_MESSAGE,
    });
    return 'offline';
  }

  if (res.status === 503) {
    const payload = (await res.clone().json().catch(() => null)) as {
      maintenance?: boolean;
      databaseUnavailable?: boolean;
      message?: string;
      estimatedReturnAt?: string | null;
    } | null;

    if (payload?.maintenance) {
      dispatchMaintenanceSignal({
        active: true,
        message: payload.message,
        estimatedReturnAt: payload.estimatedReturnAt,
      });
      return 'maintenance';
    }

    if (payload?.databaseUnavailable) {
      dispatchBackendStatusSignal({
        online: false,
        reason: 'db_unavailable',
        message: payload.message || 'La base de datos no está disponible temporalmente.',
      });
      return 'db_unavailable';
    }
  }

  if (res.ok) {
    dispatchBackendStatusSignal({ online: true });
  }
  return 'ok';
};

const notifyBackendOffline = (err: unknown): string => {
  console.warn('[API] Servidor inaccesible o apagado:', err);
  dispatchBackendStatusSignal({
    online: false,
    reason: 'offline',
    message: BACKEND_OFFLINE_MESSAGE,
  });
  return BACKEND_OFFLINE_MESSAGE;
};

const isSilentEndpoint = (endpoint: string): boolean =>
  endpoint.startsWith('/api/Telemetry') || endpoint === '/api/Maintenance/status';

const labelForMutation = (endpoint: string): string => {
  if (endpoint.startsWith('/api/Orders')) return 'Procesando pedido...';
  if (endpoint.startsWith('/api/Auth/login')) return 'Verificando sesión...';
  if (endpoint.startsWith('/api/Auth')) return 'Actualizando cuenta...';
  if (endpoint.startsWith('/api/Catalog')) return 'Actualizando catálogo...';
  if (endpoint.startsWith('/api/Crm')) return 'Guardando clienta...';
  if (endpoint.startsWith('/api/Leads')) return 'Enviando postulación...';
  return 'Guardando cambios...';
};

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
  if (!isApiConfigured()) return null;
  const lid = isSilentEndpoint(endpoint) ? 0 : beginLoading('read');
  try {
    const res = await fetch(buildApiUrl(endpoint), {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
        ...((options?.headers as Record<string, string>) || {}),
      },
    });

    const availability = await inspectResponseAvailability(res);

    if (!res.ok) {
      console.warn(`[API] ${endpoint} responded with status ${res.status}`);
      if (
        !endpoint.startsWith('/api/Telemetry') &&
        availability !== 'maintenance' &&
        res.status !== 502 &&
        res.status !== 504
      ) {
        trackActivity({
          category: 'api_error',
          severity: res.status >= 500 ? 'critical' : 'warning',
          action: `API_GET_${res.status}`,
          detail: `${endpoint} -> HTTP ${res.status}`,
        });
      }
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    notifyBackendOffline(err);
    return null;
  } finally {
    endLoading(lid);
  }
}

const readErrorMessage = async (res: Response): Promise<string> => {
  if (res.status === 502 || res.status === 504) {
    return BACKEND_OFFLINE_MESSAGE;
  }
  try {
    const body = (await res.json()) as {
      message?: string;
      title?: string;
      errors?: Record<string, string[]>;
    };
    if (body.message) return body.message;
    if (body.errors && typeof body.errors === 'object') {
      const firstList = Object.values(body.errors).find((arr) => Array.isArray(arr) && arr.length > 0);
      if (firstList?.[0]) return firstList[0];
    }
    return body.title || `Error HTTP ${res.status}`;
  } catch {
    return `Error HTTP ${res.status}`;
  }
};

/**
 * Petición autenticada que lanza error con el mensaje del backend.
 * Las lecturas tolerantes usan `fetchJson`; las mutaciones usan esta para
 * no simular éxito cuando la API rechaza (401/403/400/500/offline).
 */
async function requestJson<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  if (!isApiConfigured()) throw new Error('La API no está configurada.');
  const method = (options.method || 'GET').toUpperCase();
  const isMutation = method !== 'GET';
  const lid = isSilentEndpoint(endpoint)
    ? 0
    : beginLoading(isMutation ? 'mutation' : 'read', isMutation ? labelForMutation(endpoint) : '');

  try {
    let res: Response;
    try {
      res = await fetch(buildApiUrl(endpoint), {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
          ...((options.headers as Record<string, string>) || {}),
        },
      });
    } catch (err) {
      throw new Error(notifyBackendOffline(err));
    }

    const availability = await inspectResponseAvailability(res);

    if (!res.ok) {
      const errMessage = await readErrorMessage(res);
      if (availability === 'maintenance') {
        throw new MaintenanceModeError(errMessage);
      }
      if (!endpoint.startsWith('/api/Telemetry') && res.status !== 502 && res.status !== 504) {
        trackActivity({
          category: 'api_error',
          severity: res.status >= 500 ? 'critical' : 'error',
          action: `API_${method}_${res.status}`,
          detail: `${endpoint}: ${errMessage}`,
        });
      }
      throw new Error(errMessage);
    }
    if (isMutation && !endpoint.startsWith('/api/Telemetry')) {
      const isOrder = endpoint.startsWith('/api/Orders');
      const isPublish =
        endpoint.startsWith('/api/Catalog') ||
        endpoint.startsWith('/api/Cms') ||
        endpoint.startsWith('/api/Campaigns') ||
        endpoint.startsWith('/api/tips') ||
        endpoint.startsWith('/api/Zones');
      if (isOrder || isPublish) {
        trackActivity({
          category: isOrder ? 'invoice' : 'publish',
          severity: 'info',
          action: `${method}_${endpoint.split('/').slice(2, 4).join('_').toUpperCase()}`,
          detail: endpoint,
        });
      }
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } finally {
    endLoading(lid);
  }
}

export const api = {
  checkHealth: async (): Promise<{ status: string; timestamp: string } | null> => {
    return fetchJson<{ status: string; timestamp: string }>('/health');
  },

  login: async (email: string, password: string): Promise<ApiLoginResponse> => {
    if (!isApiConfigured()) {
      return { success: false, token: '', message: 'La API no está configurada en este entorno.' };
    }
    const lid = beginLoading('mutation', 'Verificando credenciales...');
    try {
      const res = await fetch(buildApiUrl('/api/Auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      await inspectResponseAvailability(res);
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        return { success: false, token: '', message: await readErrorMessage(res) };
      }

      // 401 también trae un cuerpo útil con el mensaje genérico.
      return (await res.json()) as ApiLoginResponse;
    } catch (err) {
      return { success: false, token: '', message: notifyBackendOffline(err) };
    } finally {
      endLoading(lid);
    }
  },

  requestPin: async (email: string, turnstileToken = ''): Promise<{ success: boolean; message?: string; pin?: string | null }> => {
    if (!isApiConfigured()) return { success: true, pin: null };
    const lid = beginLoading('mutation', 'Generando PIN de respaldo...');
    try {
      const res = await fetch(buildApiUrl('/api/Auth/request-pin'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, turnstileToken }),
      });
      await inspectResponseAvailability(res);
      const body = await res.json();
      return res.ok ? body : { success: false, message: await readErrorMessage(res) };
    } catch (err) {
      return { success: false, message: notifyBackendOffline(err) };
    } finally {
      endLoading(lid);
    }
  },

  resetPassword: async (
    email: string,
    pinCode: string,
    newPassword: string,
    turnstileToken = ''
  ): Promise<{ success: boolean; message?: string }> => {
    if (!isApiConfigured()) return { success: true };
    const lid = beginLoading('mutation', 'Actualizando contraseña...');
    try {
      const res = await fetch(buildApiUrl('/api/Auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, pinCode, newPassword, turnstileToken }),
      });
      await inspectResponseAvailability(res);
      return res.ok ? { success: true } : { success: false, message: await readErrorMessage(res) };
    } catch (err) {
      return { success: false, message: notifyBackendOffline(err) };
    } finally {
      endLoading(lid);
    }
  },

  verifyMe: async (): Promise<ApiUser | null> => {
    return fetchJson<ApiUser>('/api/Auth/me');
  },

  getProducts: async (onlyActive = true): Promise<ApiProduct[] | null> => {
    return fetchJson<ApiProduct[]>(`/api/Catalog/products?onlyActive=${onlyActive}`);
  },

  getStaffProducts: async (onlyActive = false): Promise<ApiProduct[] | null> => {
    return fetchJson<ApiProduct[]>(`/api/Catalog/products/staff?onlyActive=${onlyActive}`);
  },

  getCampaigns: async (onlyActive = false): Promise<CampaignItem[] | null> => {
    return fetchJson<CampaignItem[]>(`/api/Campaigns?onlyActive=${onlyActive}`);
  },

  saveCampaign: async (payload: Partial<CampaignItem>): Promise<CampaignItem> =>
    requestJson<CampaignItem>('/api/Campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  expireDueCampaigns: async (): Promise<{ expiredCampaigns: number; deactivatedProducts: number }> =>
    requestJson<{ expiredCampaigns: number; deactivatedProducts: number }>('/api/Campaigns/expire-due', {
      method: 'POST',
    }),

  getPdfAiStatus: async (): Promise<{
    enabled: boolean;
    provider: string;
    model: string;
    message: string;
  } | null> => fetchJson('/api/Catalog/pdf-ai-status'),

  extractPdfPageWithAi: async (payload: {
    pageNumber: number;
    pageText: string;
    imageDataUrl?: string;
    campaignCode?: string;
  }): Promise<{
    usedAi: boolean;
    fromCache: boolean;
    pageKind: string;
    providerModel: string;
    warning?: string | null;
    products: Array<{
      code: string;
      name: string;
      category: string;
      brandLine?: string | null;
      price: number;
      originalPrice?: number | null;
      netContentValue?: number | null;
      netContentUnit?: string | null;
      promoType: string;
      badge?: string | null;
      giftName?: string | null;
      description?: string | null;
      verifiedInText: boolean;
      warning?: string | null;
    }>;
  }> =>
    requestJson('/api/Catalog/pdf-ai-extract', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getZones: async (onlyActive = true): Promise<CoverageZoneItem[] | null> => {
    return fetchJson<CoverageZoneItem[]>(`/api/Zones?onlyActive=${onlyActive}`);
  },

  saveZone: async (payload: Partial<CoverageZoneItem>): Promise<CoverageZoneItem> =>
    requestJson<CoverageZoneItem>('/api/Zones', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleZone: async (id: string): Promise<{ success: boolean; id: string; isActive: boolean }> =>
    requestJson<{ success: boolean; id: string; isActive: boolean }>(`/api/Zones/${id}/toggle`, {
      method: 'PATCH',
    }),

  deleteZone: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Zones/${id}`, {
      method: 'DELETE',
    }),

  getNotifications: async (): Promise<{ unread: number; items: SystemNotificationItem[] }> =>
    requestJson<{ unread: number; items: SystemNotificationItem[] }>('/api/Notifications'),

  markNotificationRead: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Notifications/${id}/read`, { method: 'PATCH' }),

  markAllNotificationsRead: async (): Promise<{ updated: number }> =>
    requestJson<{ updated: number }>('/api/Notifications/read-all', { method: 'PATCH' }),

  getAuditLogs: async (
    page = 1,
    pageSize = 50,
    q = ''
  ): Promise<{ total: number; data: unknown[] }> => {
    const qs = q.trim() ? `&q=${encodeURIComponent(q.trim())}` : '';
    return requestJson<{ total: number; data: unknown[] }>(`/api/Audit?page=${page}&pageSize=${pageSize}${qs}`);
  },

  getMaintenanceStatus: async (): Promise<{
    active: boolean;
    message: string;
    estimatedReturnAt?: string | null;
    updatedByName?: string | null;
    updatedByEmail?: string | null;
    updatedAt?: string;
  } | null> => fetchJson('/api/Maintenance/status'),

  toggleMaintenance: async (payload: {
    active: boolean;
    message: string;
    estimatedReturnAt?: string | null;
  }): Promise<{
    active: boolean;
    message: string;
    estimatedReturnAt?: string | null;
    updatedByName?: string | null;
    updatedByEmail?: string | null;
    updatedAt?: string;
  }> =>
    requestJson('/api/Maintenance/toggle', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getTelemetryLogs: async (params?: {
    page?: number;
    pageSize?: number;
    category?: string;
    severity?: string;
    q?: string;
  }): Promise<{
    total: number;
    summary: {
      total24h: number;
      errors24h: number;
      uniqueSessions24h: number;
      downloads24h: number;
      invoices24h: number;
      publications24h: number;
    };
    data: unknown[];
  }> => {
    const qs = new URLSearchParams({
      page: String(params?.page ?? 1),
      pageSize: String(params?.pageSize ?? 60),
    });
    if (params?.category) qs.set('category', params.category);
    if (params?.severity) qs.set('severity', params.severity);
    if (params?.q?.trim()) qs.set('q', params.q.trim());
    return requestJson(`/api/Telemetry/logs?${qs.toString()}`);
  },

  purgeTelemetryLogs: async (daysOlderThan = 30): Promise<{ deleted: number; daysOlderThan: number }> =>
    requestJson(`/api/Telemetry/purge?daysOlderThan=${daysOlderThan}`, { method: 'DELETE' }),

  purgeTelemetryErrors: async (): Promise<{ deleted: number }> =>
    requestJson('/api/Telemetry/errors', { method: 'DELETE' }),

  getMaintenanceSummary: async (): Promise<{
    status: string;
    environment: string;
    serverTimeUtc: string;
    colombiaTime: string;
    databaseConnected: boolean;
    metrics: Record<string, number>;
    backups: Array<{ name: string; sizeKb: number; updatedAt: string }>;
  }> => requestJson('/api/Maintenance/health-summary'),

  runCampaignCheck: async (): Promise<{ expiredCampaigns: number; deactivatedProducts: number }> =>
    requestJson('/api/Maintenance/run-campaign-check', { method: 'POST' }),

  getTips: async (): Promise<ApiTip[] | null> => {
    return fetchJson<ApiTip[]>('/api/tips');
  },

  getAllTips: async (): Promise<ApiTip[]> => requestJson<ApiTip[]>('/api/tips/admin'),

  saveTip: async (payload: ApiTip): Promise<ApiTip> =>
    requestJson<ApiTip>('/api/tips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteTip: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/tips/${id}`, { method: 'DELETE' }),

  getEvents: async (): Promise<ApiEventItem[] | null> => {
    return fetchJson<ApiEventItem[]>('/api/Cms/events');
  },

  saveEvent: async (payload: ApiEventItem): Promise<ApiEventItem> =>
    requestJson<ApiEventItem>('/api/Cms/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteEvent: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Cms/events/${id}`, { method: 'DELETE' }),

  getHeroSlides: async (): Promise<ApiHeroSlide[] | null> => {
    return fetchJson<ApiHeroSlide[]>('/api/Cms/slides');
  },

  saveHeroSlide: async (payload: ApiHeroSlide): Promise<ApiHeroSlide> =>
    requestJson<ApiHeroSlide>('/api/Cms/slides', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteHeroSlide: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Cms/slides/${id}`, { method: 'DELETE' }),

  getVideoTips: async (): Promise<ApiVideoTip[] | null> => {
    return fetchJson<ApiVideoTip[]>('/api/Cms/videos');
  },

  saveVideoTip: async (payload: ApiVideoTip): Promise<ApiVideoTip> =>
    requestJson<ApiVideoTip>('/api/Cms/videos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteVideoTip: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Cms/videos/${id}`, { method: 'DELETE' }),

  getAboutSection: async (): Promise<{ key: string; jsonPayload?: string | null; updatedAt?: string | null } | null> =>
    fetchJson<{ key: string; jsonPayload?: string | null; updatedAt?: string | null }>('/api/Cms/about'),

  saveAboutSection: async (jsonPayload: string): Promise<{ key: string; jsonPayload: string; updatedAt: string }> =>
    requestJson<{ key: string; jsonPayload: string; updatedAt: string }>('/api/Cms/about', {
      method: 'POST',
      body: JSON.stringify({ jsonPayload }),
    }),

  createLead: async (
    lead: LeadProspect
  ): Promise<{ success: boolean; message?: string }> => {
    // Modo demostración sin API: se conserva el comportamiento visual.
    if (!isApiConfigured()) return { success: true };
    try {
      const res = await fetch(buildApiUrl('/api/Leads/join'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: lead.fullName,
          phone: lead.phone,
          city: lead.city,
          email: lead.email || '',
          department: lead.department || '',
          address: lead.address || '',
          experience: lead.experience || '',
          roleInterest: lead.roleInterest,
          acceptedHabeasData: lead.acceptedHabeasData,
          companyWebsite: lead.trapField || '',
          turnstileToken: lead.turnstileToken || '',
        }),
      });

      await inspectResponseAvailability(res);
      if (!res.ok) {
        return { success: false, message: await readErrorMessage(res) };
      }
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: notifyBackendOffline(err),
      };
    }
  },

  /* ---------------------------------------------------------------------
   * Datos de la red: todo pasa por el backend y el backend valida el rol.
   * ------------------------------------------------------------------- */
  getMe: async (): Promise<ApiUser> => requestJson<ApiUser>('/api/Auth/me'),

  getLeads: async (): Promise<LeadProspect[]> => requestJson<LeadProspect[]>('/api/Leads'),

  getUsers: async (): Promise<ApiUser[]> => requestJson<ApiUser[]>('/api/Auth/users'),

  saveUser: async (payload: unknown): Promise<ApiUser> =>
    requestJson<ApiUser>('/api/Auth/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleUser: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Auth/users/${id}/toggle`, { method: 'PATCH' }),

  deleteUser: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Auth/users/${id}`, { method: 'DELETE' }),

  getClients: async (consultantId?: string): Promise<ApiClient[]> =>
    requestJson<ApiClient[]>(
      `/api/Crm/clients${consultantId ? `?consultantId=${encodeURIComponent(consultantId)}` : ''}`
    ),

  getAllClients: async (): Promise<ApiClient[]> =>
    requestJson<ApiClient[]>('/api/Crm/clients/all'),

  saveClient: async (payload: unknown): Promise<ApiClient> =>
    requestJson<ApiClient>('/api/Crm/clients', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteClient: async (id: string, consultantId: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(
      `/api/Crm/clients/${id}?consultantId=${encodeURIComponent(consultantId)}`,
      { method: 'DELETE' }
    ),

  getOrders: async (): Promise<ApiOrder[]> => {
    const response = await requestJson<{ data: ApiOrder[] }>('/api/Orders?pageSize=200');
    return response.data || [];
  },

  createOrder: async (payload: unknown): Promise<ApiOrder> =>
    requestJson<ApiOrder>('/api/Orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOrderStatus: async (
    id: string,
    payload: { deliveryStatus?: string; notes?: string }
  ): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  assignOrder: async (
    id: string,
    consultantId: string,
    consultantName: string
  ): Promise<{ success: boolean; consultantPhone?: string | null }> =>
    requestJson<{ success: boolean; consultantPhone?: string | null }>(`/api/Orders/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ consultantId, consultantName }),
    }),

  updateOrderPayments: async (id: string, payments: unknown[]): Promise<ApiOrder> =>
    requestJson<ApiOrder>(`/api/Orders/${id}/payments`, {
      method: 'PUT',
      body: JSON.stringify(payments),
    }),

  saveProduct: async (payload: unknown): Promise<ApiProduct> =>
    requestJson<ApiProduct>('/api/Catalog/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveProductBatch: async (
    products: unknown[]
  ): Promise<{ success: boolean; count: number; products: ApiProduct[] }> =>
    requestJson<{ success: boolean; count: number; products: ApiProduct[] }>(
      '/api/Catalog/products/batch',
      {
        method: 'POST',
        body: JSON.stringify(products),
      }
    ),

  toggleProduct: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Catalog/products/${id}/toggle`, {
      method: 'PATCH',
    }),

  deleteProduct: async (id: string): Promise<{ success: boolean }> =>
    requestJson<{ success: boolean }>(`/api/Catalog/products/${id}`, { method: 'DELETE' }),

  /**
   * Sube un archivo al backend, que lo comprime (WebP ≤1920 px o MP4
   * H.264 ≤1280 px) y devuelve la URL absoluta lista para guardar.
   */
  uploadMedia: async (
    file: File,
    subFolder = 'general'
  ): Promise<{ url: string; absoluteUrl: string; sizeBytes: number; fileName: string }> => {
    if (!isApiConfigured()) throw new Error('La API no está configurada.');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('subFolder', subFolder);

    let res: Response;
    try {
      res = await fetch(buildApiUrl('/api/Media/upload'), {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
    } catch (err) {
      throw new Error(notifyBackendOffline(err));
    }

    await inspectResponseAvailability(res);
    if (!res.ok) throw new Error(await readErrorMessage(res));

    const data = (await res.json()) as {
      url: string;
      sizeBytes?: number;
      size?: number;
      fileName?: string;
    };

    return {
      url: data.url,
      absoluteUrl: `${getApiBaseUrl()}${data.url}`,
      sizeBytes: data.sizeBytes ?? data.size ?? file.size,
      fileName: data.fileName ?? file.name,
    };
  },
};
