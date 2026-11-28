import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, PackageCheck, AlertTriangle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useConfig } from '../../context/ConfigContext';

export const NotificationBell: React.FC = () => {
  const { notifications, unreadNotifications, markNotificationRead, markAllNotificationsRead } = useConfig();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onOutside = (ev: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(ev.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const iconFor = (type: string) => {
    if (type === 'producto_agotado' || type === 'stock_bajo') {
      return <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />;
    }
    if (type === 'campana_vencida') {
      return <Clock className="h-4 w-4 text-orange-600 shrink-0" />;
    }
    return <PackageCheck className="h-4 w-4 text-emerald-600 shrink-0" />;
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex items-center justify-center rounded-xl border border-stone-200 bg-white p-2 text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
        aria-label="Ver notificaciones y alertas"
        title="Notificaciones y alertas operativas"
      >
        <Bell className="h-4 w-4" />
        {unreadNotifications > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white flex items-center justify-center shadow-xs">
            {unreadNotifications > 99 ? '99+' : unreadNotifications}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-stone-200 bg-white shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-900">
              Alertas y Pedidos ({unreadNotifications} sin leer)
            </span>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => void markAllNotificationsRead()}
                className="text-[11px] font-semibold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Leer todas</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
            {notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-stone-400">
                No tienes notificaciones nuevas por ahora.
              </p>
            ) : (
              notifications.slice(0, 20).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.isRead) void markNotificationRead(item.id);
                    setOpen(false);
                    if (item.targetRoute) navigate(item.targetRoute);
                  }}
                  className={`w-full text-left p-3.5 flex gap-2.5 items-start hover:bg-stone-50 transition-colors cursor-pointer ${
                    !item.isRead ? 'bg-orange-50/40' : ''
                  }`}
                >
                  {iconFor(item.type)}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-stone-900 line-clamp-1">{item.title}</p>
                    <p className="text-[11px] text-stone-600 leading-snug mt-0.5">{item.message}</p>
                    <span className="text-[10px] text-stone-400 mt-1 block">
                      {new Date(item.createdAt).toLocaleString('es-CO')}
                    </span>
                  </div>
                  {!item.isRead && <span className="w-2 h-2 rounded-full bg-orange-600 mt-1.5 shrink-0" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
