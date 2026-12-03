import { BRAND_CONFIG } from '../data/brandConfig';

const REFERRAL_STORAGE_KEY = 'zorvela_referred_consultant';

export function captureReferredConsultantFromUrl(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = (params.get('asesora') || params.get('ref') || '').trim();
    if (raw && /^[a-zA-Z0-9_-]{3,50}$/.test(raw)) {
      sessionStorage.setItem(REFERRAL_STORAGE_KEY, raw);
      return raw;
    }
    return sessionStorage.getItem(REFERRAL_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getReferredConsultantId(): string | null {
  try {
    return sessionStorage.getItem(REFERRAL_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function normalizeWhatsappNumber(raw?: string | null): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('3')) return `57${digits}`;
  if (digits.length >= 11) return digits;
  return BRAND_CONFIG.whatsappFallback;
}

export function hasValidColombianWhatsapp(raw?: string | null): boolean {
  const digits = (raw || '').replace(/\D/g, '');
  return digits.length >= 10;
}
