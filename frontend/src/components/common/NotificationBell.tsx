import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, CheckCheck, PackageCheck, AlertTriangle, Clock, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useConfig } from '../../context/ConfigContext';

/**
 * Campana operativa de alertas con modal responsivo centrado en portal,
 * legible en celulares, tabletas y escritorio sin recortes laterales.
 */
export const NotificationBell: React.FC = () => {
  const { notifications, unreadNotifications, markNotificationRead, markAllNotificationsRead } =
    useConfig();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const iconFor = (type: string) => {
    if (type === 'producto_agotado' || type === 'stock_bajo') {
      return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />;
    }
    if (type === 'campana_vencida' || type === 'campana_reactivada') {
      return <Clock className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />;
    }
    return <PackageCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />;
  };

  const modalNode =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-stone-950/60 backdrop-blur-xs p-0 sm:p-4 animate-fadeIn"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="notifications-modal-title"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-stone-200 bg-white text-stone-900 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3
                    id="notifications-modal-title"
                    className="font-editorial text-base sm:text-lg font-bold text-stone-900"
                  >
                    Alertas y Pedidos
                  </h3>
                  <span className="text-[11px] font-medium text-stone-500">
                    {unreadNotifications > 0
                      ? `${unreadNotifications} sin leer`
                      : 'Todas al día'}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {unreadNotifications > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllNotificationsRead()}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-[11px] font-semibold text-orange-700 hover:bg-orange-100 cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Leer todas</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Cerrar notificaciones"
                    className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-stone-100 scrollbar-slim">
                {notifications.length === 0 ? (
                  <p className="p-10 text-center text-xs text-stone-400">
                    No tienes notificaciones nuevas por ahora.
                  </p>
                ) : (
                  notifications.slice(0, 30).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!item.isRead) void markNotificationRead(item.id);
                        setOpen(false);
                        if (item.targetRoute) navigate(item.targetRoute);
                      }}
                      className={`w-full min-h-[56px] text-left px-5 py-4 flex gap-3 items-start hover:bg-stone-50 transition-colors cursor-pointer ${
                        !item.isRead ? 'bg-orange-50/45' : ''
                      }`}
                    >
                      {iconFor(item.type)}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-bold text-stone-900 leading-snug">
                          {item.title}
                        </p>
                        <p className="text-xs text-stone-600 leading-relaxed mt-1 break-words">
                          {item.message}
                        </p>
                        <span className="text-[10px] text-stone-400 mt-1.5 block">
                          {new Date(item.createdAt).toLocaleString('es-CO')}
                        </span>
                      </div>
                      {!item.isRead && (
                        <span className="w-2.5 h-2.5 rounded-full bg-orange-600 mt-1.5 shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-stone-200 bg-white p-2 text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
        aria-label="Ver notificaciones y alertas"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Notificaciones y alertas operativas"
      >
        <Bell className="h-4 w-4" />
        {unreadNotifications > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white flex items-center justify-center shadow-xs">
            {unreadNotifications > 99 ? '99+' : unreadNotifications}
          </span>
        )}
      </button>

      {modalNode}
    </div>
  );
};
