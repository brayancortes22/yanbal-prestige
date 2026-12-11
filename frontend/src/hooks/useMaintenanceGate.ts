import { useCallback, useEffect, useState } from 'react';
import { api, isApiConfigured } from '../services/api';
import { normalizeRole, useAuth } from '../context/AuthContext';
import { MAINTENANCE_CHANNEL_NAME, MAINTENANCE_SYNC_KEY } from '../utils/telemetryTracker';
import type { MaintenanceStatusData } from '../components/admin/maintenance/MaintenanceSwitchCard';

const RECOVERY_PATHS = ['/admin/login', '/recuperar-clave'];

const isRecoveryPath = (pathname: string): boolean =>
  RECOVERY_PATHS.some((prefix) => pathname.startsWith(prefix));

/**
 * Supervisa el modo mantenimiento contra el backend y bloquea el montaje del
 * árbol de rutas cuando está activo para cualquier rol distinto al Desarrollador
 * verificado en servidor (/api/Auth/me).
 */
export function useMaintenanceGate(pathname: string) {
  const { role, token } = useAuth();
  const apiConfigured = isApiConfigured();
  const [status, setStatus] = useState<MaintenanceStatusData | null>(null);
  const [checkingInitial, setCheckingInitial] = useState<boolean>(apiConfigured);
  const [retrying, setRetrying] = useState<boolean>(false);
  const [verifiedAuth, setVerifiedAuth] = useState<{
    token: string;
    isDeveloper: boolean;
  } | null>(null);

  const checkStatus = useCallback(async () => {
    if (!apiConfigured) {
      setCheckingInitial(false);
      return;
    }
    try {
      const data = await api.getMaintenanceStatus();
      if (data) setStatus(data);
    } finally {
      setCheckingInitial(false);
    }
  }, [apiConfigured]);

  useEffect(() => {
    const boot = window.setTimeout(() => {
      void checkStatus();
    }, 0);
    const interval = window.setInterval(() => {
      void checkStatus();
    }, 20000);

    const onVisibility = () => {
      if (!document.hidden) void checkStatus();
    };
    const onSignal = (ev: Event) => {
      const detail = (ev as CustomEvent<MaintenanceStatusData>).detail;
      if (detail) setStatus(detail);
    };
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === MAINTENANCE_SYNC_KEY) void checkStatus();
    };

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(MAINTENANCE_CHANNEL_NAME);
        channel.onmessage = () => {
          void checkStatus();
        };
      }
    } catch {
      channel = null;
    }

    window.addEventListener('zorvela:maintenance', onSignal);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onVisibility);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(boot);
      window.clearInterval(interval);
      window.removeEventListener('zorvela:maintenance', onSignal);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onVisibility);
      document.removeEventListener('visibilitychange', onVisibility);
      channel?.close();
    };
  }, [checkStatus]);

  const hasDeveloperClaim = role === 'SUPER_ADMIN' && Boolean(token);
  const isMaintenanceActive = Boolean(status?.active);
  const needsServerCheck =
    apiConfigured && hasDeveloperClaim && token !== null && verifiedAuth?.token !== token;

  useEffect(() => {
    if (!needsServerCheck || !token) return;
    let cancelled = false;
    void api
      .verifyMe()
      .then((me) => {
        if (cancelled) return;
        setVerifiedAuth({
          token,
          isDeveloper: Boolean(me && normalizeRole(me.role) === 'SUPER_ADMIN'),
        });
      })
      .catch(() => {
        if (!cancelled) setVerifiedAuth({ token, isDeveloper: false });
      });
    return () => {
      cancelled = true;
    };
  }, [needsServerCheck, token]);

  const recheck = useCallback(() => {
    setRetrying(true);
    void checkStatus().finally(() => setRetrying(false));
  }, [checkStatus]);

  const developerVerified =
    hasDeveloperClaim &&
    (!apiConfigured || (verifiedAuth?.token === token && verifiedAuth.isDeveloper));
  const recovery = isRecoveryPath(pathname);
  const isPendingGate =
    checkingInitial || (isMaintenanceActive && hasDeveloperClaim && needsServerCheck);

  return {
    status,
    retrying,
    recheck,
    isPendingGate,
    isMaintenanceActive,
    isDeveloper: developerVerified,
    isRecoveryRoute: recovery,
    isBlocked: isMaintenanceActive && !developerVerified && !recovery,
    isRecoveryOnlyMode: isMaintenanceActive && !developerVerified && recovery,
  };
}
