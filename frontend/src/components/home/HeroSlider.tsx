import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShoppingBag, Sparkles } from 'lucide-react';
import { useConfig } from '../../context/ConfigContext';

/**
 * Hero editorial ZORVELA estilo MotionSites Honey Bee adaptado al catálogo dinámico:
 * - Mitad izquierda reservada a tipografía con alto contraste y acciones claras.
 * - Mitad derecha abierta exclusivamente para el sérum flotante y partículas doradas.
 * - Cero cajas intrusivas sobre los controles.
 */
export const HeroSlider: React.FC = () => {
  const navigate = useNavigate();
  const { heroSlides } = useConfig();
  const activeSlides = heroSlides.filter((s) => s.active);
  const slides = activeSlides.length > 0 ? activeSlides : heroSlides;

  const [current, setCurrent] = useState(0);

  const nextSlide = useCallback(
    () => setCurrent((prev) => (prev + 1) % Math.max(slides.length, 1)),
    [slides.length]
  );
  const prevSlide = useCallback(
    () => setCurrent((prev) => (prev - 1 + Math.max(slides.length, 1)) % Math.max(slides.length, 1)),
    [slides.length]
  );

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(nextSlide, 7500);
    return () => window.clearInterval(timer);
  }, [slides.length, nextSlide]);

  const slide = slides[current] || slides[0];
  if (!slide) return null;

  return (
    <section
      data-stage-section="hero"
      data-stage-category="hero"
      data-stage-theme="light"
      className="relative flex min-h-[82vh] items-center overflow-hidden border-b border-stone-200/70 bg-brand-cream dark:border-white/10 dark:bg-[#140C0E] sm:min-h-[88vh]"
    >
      {/* Layer 0: Bokeh Silk Champagne (Claro) / Nocturnal Bokeh (Oscuro) */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src="/images/home/hero-bokeh-silk.webp"
          alt=""
          className="h-full w-full object-cover dark:hidden"
        />
        <img
          src="/images/home/chapter-nocturnal-bokeh.webp"
          alt=""
          className="hidden h-full w-full object-cover opacity-80 dark:block"
        />
        <div
          className="absolute inset-0 dark:hidden"
          style={{
            background:
              'linear-gradient(90deg, rgba(250,248,245,0.92) 0%, rgba(250,248,245,0.78) 48%, rgba(250,248,245,0.18) 100%)',
          }}
        />
        <div
          className="absolute inset-0 dark:hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(250,248,245,0.2) 0%, transparent 65%, #FAF8F5 100%)',
          }}
        />
        <div
          className="hidden dark:block absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(20,12,14,0.92) 0%, rgba(20,12,14,0.76) 52%, rgba(20,12,14,0.34) 100%)',
          }}
        />
      </div>

      {/* Layer 2: Flores y pétalos botánicos visibles en móvil, tablet y desktop */}
      <img
        src="/images/home/petal-orchid-cutout.png"
        alt=""
        aria-hidden="true"
        data-parallax-speed="-0.16"
        data-parallax-rotate="7"
        className="pointer-events-none absolute -bottom-6 -left-6 z-[6] w-24 select-none opacity-65 drop-shadow-[0_18px_28px_rgba(59,36,29,0.14)] sm:w-32 xl:-bottom-10 xl:-left-10 xl:w-44 xl:opacity-75"
      />
      <img
        src="/images/home/floral-camellia-cutout.png"
        alt=""
        aria-hidden="true"
        data-parallax-speed="0.14"
        data-parallax-rotate="-6"
        className="pointer-events-none absolute right-2 top-3 z-[6] w-24 select-none opacity-75 drop-shadow-[0_14px_24px_rgba(59,36,29,0.18)] sm:w-32 lg:right-6 lg:w-40 xl:right-8 xl:w-48"
      />

      {/* Contenido en z-30 siempre legible sobre el fondo y el escenario 3D */}
      <div className="relative z-30 mx-auto w-full max-w-7xl px-5 py-12 sm:px-10 lg:px-14 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
          <div className="max-w-xl space-y-5 md:col-span-7 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-apricot px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                {slide.badge}
              </span>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-stone-700 dark:text-brand-gold-soft">
                {slide.title}
              </span>
            </div>

            <h1
              key={slide.id || current}
              className="hero-line-mask font-editorial text-4xl font-bold leading-[1.06] tracking-[-0.02em] text-stone-950 dark:text-[#FAF8F5] sm:text-5xl lg:text-[3.5rem] min-w-0 break-words"
            >
              <span className="hero-line-span">{slide.subtitle}</span>
            </h1>

            <p className="max-w-lg text-sm font-medium leading-relaxed text-stone-700 dark:text-stone-300 sm:text-base">
              {slide.desc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/catalogo')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-brand-apricot px-6 py-3 text-xs font-semibold text-white shadow-lg transition-transform duration-200 hover:-translate-y-0.5 hover:bg-brand-apricot-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-apricot"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Explorar Catálogo</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/unete')}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-stone-300 bg-white/90 px-5 py-3 text-xs font-semibold text-stone-900 shadow-xs transition-transform duration-200 hover:-translate-y-0.5 hover:border-brand-apricot dark:border-brand-gold/30 dark:bg-white/10 dark:text-[#FAF8F5] dark:hover:border-brand-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
              >
                Trabaja con nosotros
              </button>
            </div>

            {/* Selector discreto de campaña/slide (sin cajas blancas ni texto extra encima) */}
            {slides.length > 1 && (
              <div className="flex items-center gap-2 pt-3">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Slide anterior"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-stone-300/90 bg-white/85 text-stone-800 shadow-xs transition-transform duration-200 hover:-translate-y-0.5 hover:border-brand-apricot dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Slide siguiente"
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-stone-300/90 bg-white/85 text-stone-800 shadow-xs transition-transform duration-200 hover:-translate-y-0.5 hover:border-brand-apricot dark:border-white/15 dark:bg-white/10 dark:text-[#FAF8F5]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="ml-2 flex items-center">
                  {slides.map((s, i) => (
                    <button
                      key={s.id || i}
                      type="button"
                      onClick={() => setCurrent(i)}
                      aria-label={`Ir al slide ${i + 1}: ${s.title}`}
                      aria-current={i === current ? 'true' : undefined}
                      className="flex min-h-[44px] min-w-[24px] cursor-pointer items-center justify-center"
                    >
                      <span
                        className={`block h-2 rounded-full transition-[width,background-color] duration-300 ${
                          i === current ? 'w-6 bg-brand-apricot' : 'w-2 bg-stone-400/60 hover:bg-stone-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="ml-1 font-mono text-[11px] font-semibold text-stone-500">
                  {String(current + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
              </div>
            )}
          </div>

          {/* Vitrina abierta reservada en móvil (<768px) para que ZorvelaStageOverlay anime la botella */}
          <div className="relative flex min-h-[245px] items-center justify-center pt-4 md:hidden" aria-hidden="true">
            <div
              className="pointer-events-none h-44 w-44 rounded-full opacity-55 blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(232, 212, 139, 0.55) 0%, rgba(232, 93, 54, 0.16) 60%, transparent 78%)',
              }}
            />
            <img
              src="/images/home/petal-orchid-cutout.png"
              alt=""
              className="pointer-events-none absolute -left-2 bottom-2 w-28 opacity-85 drop-shadow-xl"
            />
          </div>

          {/* Carril derecho despejado en tablet/desktop para ZorvelaStageOverlay */}
          <div className="hidden min-h-[300px] md:col-span-5 md:block lg:min-h-[380px] lg:col-span-6" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
};
