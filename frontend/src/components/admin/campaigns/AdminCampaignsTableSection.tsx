import React, { useState } from 'react';
import { CalendarClock, Edit3, Plus, RefreshCw } from 'lucide-react';
import { useConfig } from '../../../context/ConfigContext';
import { useToast } from '../../ui/ToastProvider';
import { CampaignFormModal } from './CampaignFormModal';
import type { CampaignItem } from '../../../types';

export const AdminCampaignsTableSection: React.FC = () => {
  const { campaigns, saveCampaign, expireDueCampaigns, products } = useConfig();
  const { notify } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Partial<CampaignItem> | null>(null);

  const handleOpenCreate = () => {
    setEditingCampaign(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (campaign: CampaignItem) => {
    setEditingCampaign(campaign);
    setModalOpen(true);
  };

  const handleSave = async (campaign: Partial<CampaignItem>) => {
    const saved = await saveCampaign(campaign);
    if (saved) {
      const reactivated = saved.reactivatedProductsCount ?? 0;
      notify(
        reactivated > 0
          ? `Campaña ${saved.code} ampliada y ${reactivated} producto(s) de temporada reactivado(s).`
          : `Campaña ${saved.code} guardada correctamente.`
      );
    }
    return saved;
  };

  const handleExpireCheck = async () => {
    await expireDueCampaigns();
    notify('Verificación de campañas vencidas completada.', 'info');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-stone-200/80 bg-white p-6 shadow-xs">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-orange-600 block">
            Temporadas & Desactivación Automática
          </span>
          <h3 className="font-editorial text-xl font-bold text-stone-900 flex items-center gap-2 mt-0.5">
            <CalendarClock className="h-5 w-5 text-orange-600 shrink-0" />
            <span>Campañas por Temporada</span>
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Administra fechas de cierre y pausa automática de los productos temporales al terminar cada cartilla.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleExpireCheck()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 px-3.5 py-2.5 text-xs font-semibold text-stone-700 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            <span>Verificar vencidas</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Nueva campaña</span>
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-stone-200/80 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/95 backdrop-blur font-semibold text-stone-500 shadow-2xs">
              <tr>
                <th className="p-4">Código</th>
                <th className="p-4">Campaña</th>
                <th className="p-4">Fecha de Cierre</th>
                <th className="p-4">Temporales</th>
                <th className="p-4">Al Vencer</th>
                <th className="p-4">Estado</th>
                <th className="p-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {campaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-stone-400">
                    Aún no hay campañas creadas. Haz clic en &ldquo;Nueva campaña&rdquo; para comenzar.
                  </td>
                </tr>
              ) : (
                campaigns.map((camp) => {
                  const linkedCount = products.filter(
                    (p) => p.campaignId === camp.id && !p.isPermanent
                  ).length;

                  return (
                    <tr key={camp.id} className="hover:bg-stone-50/60">
                      <td className="p-4">
                        <span className="font-mono text-[11px] font-bold text-orange-700 bg-orange-100 px-2 py-1 rounded-lg">
                          {camp.code}
                        </span>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-stone-900">{camp.name}</p>
                        {camp.description && (
                          <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-1">
                            {camp.description}
                          </p>
                        )}
                      </td>
                      <td className="p-4 whitespace-nowrap text-stone-600">
                        {new Date(camp.endDate).toLocaleString('es-CO')}
                      </td>
                      <td className="p-4 whitespace-nowrap font-semibold text-stone-700">
                        {linkedCount} producto(s)
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            camp.autoDeactivateOnEnd
                              ? 'bg-sky-50 text-sky-700 border border-sky-200'
                              : 'bg-stone-100 text-stone-600 border border-stone-200'
                          }`}
                        >
                          {camp.autoDeactivateOnEnd ? 'Pausa automática' : 'Cierre manual'}
                        </span>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            camp.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-stone-100 text-stone-600 border border-stone-200'
                          }`}
                        >
                          {camp.isActive ? 'Activa' : 'Cerrada'}
                        </span>
                      </td>
                      <td className="p-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(camp)}
                          className="inline-flex items-center gap-1 rounded-xl border border-stone-200 px-3 py-1.5 text-[11px] font-semibold text-orange-600 hover:bg-orange-50 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Editar</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <CampaignFormModal
          key={editingCampaign?.id || 'new'}
          initialCampaign={editingCampaign}
          pausedSeasonalCount={
            editingCampaign?.id
              ? products.filter(
                  (p) => p.campaignId === editingCampaign.id && !p.isPermanent && !p.active
                ).length
              : 0
          }
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
};
