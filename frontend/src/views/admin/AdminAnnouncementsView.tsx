import React, { useState } from 'react';
import { Megaphone, Save, CheckCircle, Bell, MessageCircle, Clock, AlertTriangle } from 'lucide-react';
import { AdminNav } from '../../components/admin/AdminNav';
import { useConfig } from '../../context/ConfigContext';
import { CampaignCountdown } from '../../components/common/CampaignCountdown';
import { AdminCampaignsZonesPanel } from '../../components/admin/campaigns/AdminCampaignsZonesPanel';
import { BRAND_CONFIG } from '../../data/brandConfig';
import { getMinLocalDateTime, isPastDateTime } from '../../utils/dateValidation';

export const AdminAnnouncementsView: React.FC = () => {
  const { announcements, setAnnouncements } = useConfig();
  const initialDate =
    announcements.campaignEndDate && !isPastDateTime(announcements.campaignEndDate)
      ? announcements.campaignEndDate
      : BRAND_CONFIG.defaultCampaign.endDate;
  const [formData, setFormData] = useState({
    ...announcements,
    campaignEndDate: initialDate,
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [dateError, setDateError] = useState('');

  const minDateTime = getMinLocalDateTime();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDateError('');
    if (!formData.topBannerText.trim() || formData.topBannerText.trim().length < 5) {
      setDateError('El texto de la barra superior de anuncios es obligatorio (mínimo 5 caracteres).');
      return;
    }
    if (!formData.campaignName.trim()) {
      setDateError('El nombre de la campaña vigente es obligatorio.');
      return;
    }
    if ((formData.campaignCountdownActive ?? true) && formData.campaignEndDate) {
      if (isPastDateTime(formData.campaignEndDate)) {
        setDateError('No se puede guardar una fecha de cierre anterior a la fecha y hora actual.');
        return;
      }
    }
    setAnnouncements({
      ...formData,
      updatedAt: new Date().toISOString(),
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="bg-brand-cream min-h-[85vh] animate-fadeIn">
      <AdminNav />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest uppercase text-orange-600 block">
              Personalización de la Tienda
            </span>
            <h2 className="font-editorial text-2xl font-bold text-stone-900">
              Gestión de Anuncios del Inicio & Banners
            </h2>
            <p className="text-xs text-stone-500">
              Modifica en tiempo real la barra superior de campaña, promociones vigentes y mensajes de WhatsApp.
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Los anuncios han sido actualizados en la tienda pública sin recargar el servidor.</span>
          </div>
        )}

        {dateError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{dateError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-stone-200/80 shadow-xs space-y-6">
          {/* Anuncio Superior MAYA */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-orange-600" />
              <span>Texto de la Barra Superior de Anuncios (Header)</span>
            </label>
            <textarea
              rows={2}
              value={formData.topBannerText}
              onChange={(e) => setFormData({ ...formData, topBannerText: e.target.value })}
              className="w-full p-3 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 bg-stone-50/50"
              placeholder="Ej: Campaña 05 Yanbal: Envíos gratis por compras superiores a $150.000 COP..."
            />
            <p className="text-[11px] text-stone-400">
              Este texto se muestra en la franja superior oscura de todas las páginas del portal.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-800">Nombre de Campaña Vigente</label>
              <input
                type="text"
                value={formData.campaignName}
                onChange={(e) => setFormData({ ...formData, campaignName: e.target.value })}
                className="w-full p-2.5 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 bg-stone-50/50"
                placeholder="Ej: Campaña 05 - Esencia & Cuidado"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-stone-800">Texto Promocional Destacado</label>
              <input
                type="text"
                value={formData.campaignDiscountText}
                onChange={(e) => setFormData({ ...formData, campaignDiscountText: e.target.value })}
                className="w-full p-2.5 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 bg-stone-50/50"
                placeholder="Ej: Hasta 35% OFF en Línea Sentiva..."
              />
            </div>
          </div>

          {/* Reloj y Fecha de Cierre de Campaña */}
          <div className="p-4 rounded-2xl border border-orange-200/70 bg-orange-50/40 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-600" />
                <span className="text-xs font-bold text-stone-800">
                  Reloj de Cuenta Regresiva de Campaña
                </span>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.campaignCountdownActive ?? true}
                  onChange={(e) =>
                    setFormData({ ...formData, campaignCountdownActive: e.target.checked })
                  }
                  className="rounded text-orange-600 focus:ring-orange-500"
                />
                <span>Mostrar reloj en tienda y catálogo</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="text-[11px] font-semibold text-stone-600 block mb-1">
                  Fecha y Hora Exacta de Cierre (Hora Colombia)
                </label>
                <input
                  type="datetime-local"
                  min={minDateTime}
                  value={(formData.campaignEndDate || BRAND_CONFIG.defaultCampaign.endDate).slice(0, 16)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDateError('');
                    setFormData({
                      ...formData,
                      campaignEndDate: val ? `${val}:59-05:00` : '',
                    });
                  }}
                  className="w-full p-2.5 text-xs rounded-xl border border-stone-200 bg-white focus:outline-none focus:border-orange-500"
                />
              </div>
              <p className="text-[11px] text-stone-500">
                Por defecto configurado al <strong>04 de diciembre de 2026</strong> según cartilla oficial C12.
              </p>
            </div>
          </div>

          {/* Mensaje de WhatsApp por Defecto */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>Mensaje Predeterminado al Iniciar Chat de WhatsApp</span>
            </label>
            <input
              type="text"
              value={formData.whatsAppWelcomeMsg}
              onChange={(e) => setFormData({ ...formData, whatsAppWelcomeMsg: e.target.value })}
              className="w-full p-2.5 text-xs rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 bg-stone-50/50"
            />
          </div>

          {/* Vista previa en vivo */}
          <div className="p-4 rounded-2xl bg-stone-900 text-white space-y-2">
            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest block">
              Vista Previa en Vivo (Header)
            </span>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-stone-200">
              <div className="flex items-center gap-2">
                <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{formData.topBannerText}</span>
              </div>
              {(formData.campaignCountdownActive ?? true) && (
                <CampaignCountdown
                  endDateIso={formData.campaignEndDate}
                  campaignName={formData.campaignName}
                  variant="compact"
                />
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Guardar y Publicar Anuncios</span>
          </button>
        </form>

        <AdminCampaignsZonesPanel />

      </div>
    </div>
  );
};
