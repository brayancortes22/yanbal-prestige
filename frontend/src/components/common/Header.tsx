import React, { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ShoppingBag, Search, Menu, X, ShieldAlert } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useConfig } from '../../context/ConfigContext';
import { BrandLogo } from './BrandLogo';
import { CampaignCountdown } from './CampaignCountdown';
import { ThemeToggleButton } from './ThemeToggleButton';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ searchQuery, onSearchChange }) => {
  const { totalItems, openCart } = useCart();
  const { announcements } = useConfig();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const stickyBarRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useLayoutEffect(() => {
    const node = stickyBarRef.current;
    if (!node) return;
    const syncOffset = () => {
      document.documentElement.style.setProperty('--site-sticky-offset', `${node.offsetHeight}px`);
    };
    syncOffset();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncOffset) : null;
    observer?.observe(node);
    window.addEventListener('resize', syncOffset);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncOffset);
    };
  }, []);

  const navItems = [
    { label: 'Inicio', path: '/' },
    { label: 'Catálogo', path: '/catalogo' },
    { label: 'Quiénes Somos', path: '/quienes-somos' },
    { label: 'Eventos', path: '/eventos' },
    { label: 'Tips', path: '/tips' },
    { label: 'Trabaja con nosotros', path: '/unete' },
  ];

  const handleSearchInput = (value: string) => {
    onSearchChange(value);
    if (location.pathname !== '/catalogo') navigate('/catalogo');
  };

  return (
    <div ref={stickyBarRef} className="sticky top-0 z-40">
      <aside className="border-b border-white/10 bg-[#1E1113] px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs text-stone-300">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-block h-2 w-2 shrink-0 animate-pulse rounded-full bg-orange-500" />
            <span className="truncate text-[11px] sm:text-xs" title={announcements.topBannerText}>
              {announcements.topBannerText}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {(announcements.campaignCountdownActive ?? true) && (
              <CampaignCountdown
                endDateIso={announcements.campaignEndDate}
                campaignName={announcements.campaignName}
                variant="compact"
              />
            )}
            <Link
              to="/unete"
              className="hidden sm:inline whitespace-nowrap text-[10px] font-semibold text-orange-400 underline underline-offset-2 transition-colors hover:text-orange-300 sm:text-[11px]"
            >
              Trabaja con nosotros
            </Link>
            <Link
              to="/admin"
              className="hidden items-center gap-1 border-l border-stone-700 pl-3 text-[10px] text-stone-400 transition-colors hover:text-white sm:flex"
              title="Acceso CMS Directora"
            >
              <ShieldAlert className="h-3 w-3 shrink-0 text-orange-500" />
              <span className="hidden md:inline">Acceso CMS</span>
            </Link>
          </div>
        </div>
      </aside>

      <header className="glass-surface transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-2 sm:gap-4">
          <Link to="/" className="flex items-center min-w-0">
            <BrandLogo variant="auto" size="md" showTagline />
          </Link>

          <div className="hidden xl:flex items-center relative w-48 2xl:w-60">
            <Search className="w-4 h-4 text-stone-400 absolute left-3" />
            <input
              type="text"
              placeholder="Buscar producto..."
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-full border border-[#E6DACD] text-xs focus:outline-none focus:border-brand-apricot bg-white/80 text-stone-900 dark:border-white/15 dark:bg-[#231417] dark:text-[#FAF8F5] dark:placeholder:text-stone-400 transition-colors"
            />
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium whitespace-nowrap">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`py-1 relative transition-colors ${
                    isActive
                      ? 'text-orange-600 dark:text-brand-gold-soft font-semibold'
                      : 'text-stone-700 hover:text-orange-600 dark:text-stone-200 dark:hover:text-brand-gold-soft'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-orange-600 dark:bg-brand-gold-soft rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Buscador rápido en móvil/tablet (<xl) */}
            <button
              type="button"
              aria-label={mobileSearchOpen ? 'Cerrar buscador' : 'Buscar productos'}
              aria-expanded={mobileSearchOpen}
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              className="xl:hidden min-w-[44px] min-h-[44px] p-2 rounded-full border border-[#E6DACD] bg-white/85 text-stone-700 hover:border-brand-apricot dark:border-white/15 dark:bg-[#231417] dark:text-stone-200 flex items-center justify-center cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <div className="hidden sm:block">
              <ThemeToggleButton showAutoReset />
            </div>
            <div className="sm:hidden">
              <ThemeToggleButton compact />
            </div>

            <button
              type="button"
              aria-label="Abrir carrito de compras"
              onClick={openCart}
              className="relative min-w-[44px] min-h-[44px] px-3 sm:px-3.5 py-2.5 rounded-full border border-[#E6DACD] bg-white/85 hover:bg-brand-apricot-soft text-stone-800 hover:text-brand-apricot-dark dark:border-brand-gold/25 dark:bg-[#231417] dark:text-[#FAF8F5] dark:hover:bg-white/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="text-xs font-bold hidden sm:inline">Carrito</span>
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-w-[44px] min-h-[44px] p-2 rounded-lg text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="xl:hidden border-t border-[#E6DACD] bg-brand-cream/95 px-4 py-3 backdrop-blur-md dark:border-white/10 dark:bg-[#1A0F11]/95">
            <div className="relative max-w-xl mx-auto">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
              <input
                type="text"
                autoFocus
                placeholder="Buscar perfume, crema, código SKU..."
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E6DACD] text-xs bg-white text-stone-900 focus:outline-none focus:border-brand-apricot dark:border-white/15 dark:bg-[#231417] dark:text-[#FAF8F5] dark:placeholder:text-stone-400"
              />
            </div>
          </div>
        )}

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E6DACD] bg-brand-cream/95 backdrop-blur-md px-4 py-4 space-y-2 dark:border-white/10 dark:bg-[#1A0F11]/95">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2.5 px-3 rounded-xl text-sm font-medium ${
                  location.pathname === item.path
                    ? 'bg-orange-50 text-orange-600 font-bold dark:bg-white/10 dark:text-brand-gold-soft'
                    : 'text-stone-700 hover:bg-stone-50 dark:text-stone-200 dark:hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            ))}

            <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#E6DACD] dark:border-white/10">
              <span className="text-xs font-semibold text-stone-500 dark:text-stone-300">
                Apariencia visual
              </span>
              <ThemeToggleButton showAutoReset />
            </div>
          </div>
        )}
      </header>
    </div>
  );
};
