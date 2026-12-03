import React from 'react';
import { CalendarClock, MapPin, Megaphone } from 'lucide-react';
import { AdminNav } from '../../components/admin/AdminNav';
import { AdminAnnouncementsFormSection } from '../../components/admin/announcements/AdminAnnouncementsFormSection';
import { AdminCampaignsTableSection } from '../../components/admin/campaigns/AdminCampaignsTableSection';
import { AdminZonesTableSection } from '../../components/admin/campaigns/AdminZonesTableSection';
import { useConfig } from '../../context/ConfigContext';
import { useQueryParamState } from '../../hooks/usePersistedState';

type AnnouncementsSectionTab = 'anuncios' | 'campanas' | 'municipios';

export const AdminAnnouncementsView: React.FC = () => {
  const { campaigns, zones } = useConfig();
  const [activeTab, setActiveTab] = useQueryParamState<AnnouncementsSectionTab>('tab', 'anuncios');

  const safeTab: AnnouncementsSectionTab =
    activeTab === 'campanas' || activeTab === 'municipios' ? activeTab : 'anuncios';

  const activeZonesCount = zones.filter((z) => z.isActive).length;
  const activeCampaignsCount = campaigns.filter((c) => c.isActive).length;

  const tabs: Array<{
    id: AnnouncementsSectionTab;
    label: string;
    badge?: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'anuncios', label: 'Anuncios & Banners', Icon: Megaphone },
    {
      id: 'campanas',
      label: 'Campañas por Temporada',
      badge: `${activeCampaignsCount}/${campaigns.length}`,
      Icon: CalendarClock,
    },
    {
      id: 'municipios',
      label: 'Municipios & Zonas',
      badge: `${activeZonesCount}/${zones.length}`,
      Icon: MapPin,
    },
  ];

  return (
    <div className="bg-brand-cream min-h-[85vh] animate-fadeIn">
      <AdminNav />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-bold tracking-widest uppercase text-orange-600 block">
              Comunicación, Temporadas & Cobertura Geográfica
            </span>
            <h2 className="font-editorial text-2xl font-bold text-stone-900">
              Anuncios, Campañas & Municipios
            </h2>
            <p className="text-xs text-stone-500">
              Cada apartado opera de forma independiente para gestionar banners, campañas o sectores en tabla sin mezclar vistas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-1.5 shrink-0">
            {tabs.map(({ id, label, badge, Icon }) => {
              const isSelected = safeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-white hover:text-stone-900'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${isSelected ? 'text-amber-400' : 'text-stone-500'}`} />
                  <span>{label}</span>
                  {badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isSelected ? 'bg-white/15 text-amber-200' : 'bg-stone-200/80 text-stone-700'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {safeTab === 'anuncios' && <AdminAnnouncementsFormSection />}
        {safeTab === 'campanas' && <AdminCampaignsTableSection />}
        {safeTab === 'municipios' && <AdminZonesTableSection />}
      </div>
    </div>
  );
};
