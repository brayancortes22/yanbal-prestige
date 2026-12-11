# 🌸 ZORVELA (Yanbal Prestige) — Monorepo Enterprise

Portal web de alta cosmética, catálogo interactivo y plataforma de gestión comercial para la Red de Consultoras, Líderes y Directoras Independientes de productos Yanbal bajo la identidad **ZORVELA**.

Desarrollado bajo la metodología **Ciclo Completo bscl**, estándar estético **Refero AAA**, modularidad **Ponytail** (<150–200 líneas por archivo) y arquitectura desacoplada de alto rendimiento.

---

## 📑 Tabla de Contenidos
1. [Visión y Propósito del Proyecto](#-visión-y-propósito-del-proyecto)
2. [Arquitectura del Monorepo](#-arquitectura-del-monorepo)
3. [Frontend: Stack, Decisiones y Componentes](#-frontend-stack-decisiones-y-componentes)
4. [Backend: Stack, Rendimiento y Escalabilidad](#-backend-stack-rendimiento-y-escalabilidad)
5. [Base de Datos: Motor, Esquema e Índices](#-base-de-datos-motor-esquema-e-índices)
6. [Seguridad Defensiva, Anti-Bots y Cumplimiento Legal](#-seguridad-defensiva-anti-bots-y-cumplimiento-legal)
7. [Integración con Figma Desktop](#-integración-con-figma-desktop)
8. [Guía de Instalación y Despliegue](#-guía-de-instalación-y-despliegue)

---

## Novedades de la iteración actual

- **Jerarquía de roles**: administradora, **asistente administrativa**
  (catálogo, CMS, anuncios, prospectos y ventas), líder de zona (vende y tiene
  trabajadoras a cargo) y consultora. Asignación de equipo desde
  **Equipo & Roles**, con búsqueda por nombre o zona. El rol se puede cambiar
  **desde la misma tabla** tocando la etiqueta del rol.
- **Cuenta de soporte del desarrollador**: rol `Developer` con control total,
  creada desde variables de entorno (`SUPPORT_EMAIL` / `SUPPORT_PASSWORD`), sin
  contraseña en el repositorio y protegida contra edición o borrado desde la
  interfaz.
- **Abonos editables**: cada pago guarda monto, método, nota y fecha; se puede
  corregir o eliminar, registrar devoluciones y el estado del pedido se
  recalcula solo. Las facturas canceladas quedan marcadas como **anuladas**.
- **Búsqueda inteligente** de clientas, productos y líderes.
- **Ficha de clienta completa**: correo, cédula, ciudad, barrio, dirección y
  código postal; al vender se autocompletan y la factura puede enviarse por
  correo.
- **Plantilla Excel .xlsx** con dos hojas, imagen por **URL o pegada** (detecta
  automáticamente) y vista previa con validación por fila.
- **Registro de venta como página completa** con catálogo en tabla y fotos.
- **Galería de producto estilo marketplace**: miniaturas laterales para cambiar
  entre fotos y videos, con zoom y visor.
- **Factura A4 limpia** para imprimir, guardar como PDF o enviar por correo.
- **CMS con vista de ubicación**: cada pestaña indica en qué página y bloque se
  verá, permite subir imágenes/videos y elegir el producto destacado de cada
  línea (automático por más vendido o fijado por la administradora).
- **Prospectos conectados al alta**: las postulaciones reales de “Trabaja con
  nosotros” se pueden revisar y convertir en integrantes con los datos
  precargados.
- **Legal y pie de página editables**: términos, privacidad, cookies,
  devoluciones y redes sociales se administran desde el CMS.
- **Eventos con calendario**: fecha y rango de hora, sin permitir publicar en
  fechas pasadas.
- **Confirmaciones y notificaciones** en las acciones sensibles.
- **Páginas legales**: Términos, Privacidad/Habeas Data, Cookies y
  Devoluciones, enlazadas desde el pie de página.
- **Datos desde MySQL por la API**: usuarios/roles, catálogo, clientas,
  pedidos y abonos se leen y escriben en el backend; el JWT define el alcance.
  El frontend pinta al instante desde `localStorage` y revalida en silencio
  (al recuperar foco y cada 120 s), sin recargar la página.
- **Medios optimizados en el VPS**: fotos a WebP ≤1920 px y videos a MP4
  H.264 ≤1280 px; los archivos retirados o huérfanos se purgan.

- **Identidad ZORVELA, Campañas Temporales y Control de Stock**:
  - Catálogo oficial con 8 categorías, promociones (`combo`, `2x1`, `con_obsequio`, `descuento`), variantes dinámicas, preguntas de asesoría, relaciones entre productos (`productos_relacionados`), reloj de campaña vigente y desactivación automática de referencias temporales al vencer su campaña (`CampaignLifecycleWorker`).
  - Vitrina pública limpia para el comprador final (sin botones ni modales de `"Pedir desde el Catálogo"`, rechazando `pedido_catalogo` en API) y bloqueo estricto de fechas pasadas en eventos, campañas y anuncios.
- **Zonas de Cobertura con Aislamiento Geográfico Estricto, Link Propio (`?asesora=`) y WhatsApp Verificado**: cada sector se clasifica (`urbana`, `periferica`, `rural`, `municipio`) y se vincula en 3FN (`usuario_zonas_cobertura`) con las trabajadoras que realmente lo cubren (evitando cruces entre sectores urbanos y corregimientos como *Neiva - Sur* vs *El Caguán*). Por defecto inicia habilitado únicamente **Neiva y Corregimiento El Caguán (Huila)**, con gestión independiente en `/admin/anuncios` (`?tab=anuncios | campanas | municipios`) en **formato de tabla** (`AdminCampaignsTableSection.tsx`, `AdminZonesTableSection.tsx`) para habilitar nuevos municipios en 1 clic, pausar/activar sectores (`PATCH /api/Zones/{id}/toggle`) y eliminar registros (`DELETE /api/Zones/{id}`). Si un sector no tiene asesora disponible, escala únicamente a su Líder responsable o a Coordinación Central; además, cada consultora cuenta con enlace propio (`/catalogo?asesora=`) para atender directo a sus clientas.
- **Carga Progresiva en Catálogo Público (`/catalogo`)**: paginación reemplazada por botón **"Cargar más productos"** en tandas de `12` (`CatalogLoadMoreBar.tsx`), preservando la posición del scroll al explorar los `423` SKUs activos y manteniendo la semilla `C12CatalogSeed` segura cuando ya existen productos importados en MySQL.
- **CRM de Campo, Venta Guiada (`/consultora/ventas/nueva`) y Simulador Ganamás**: ficha de clientas con alergias/sensibilidades, subtono de piel (`C`/`N`/`F`), tipo de cabello, talla de anillo y preferencias; panel inteligente `SaleAdvisorPanel` con alertas médicas y recomendaciones en 1 clic, más simulador privado de escalas C12 (`25%–35%` y niveles `Ganamás`).
- **Páginas Dedicadas de Importación Masiva (`/admin/catalogo/importar` y `/admin/usuarios/importar`)**:
  - **Plantilla Excel / CSV de Catálogo (27 columnas C12, retrocompatible con 18)**: soporta línea interna, contenido neto, unidad legal (`ml`/`g`), página de cartilla, precio privado de capitalización, matriz de variantes con SKU propio (`Label:SKU`), condición de combo, advertencias clínicas e imágenes por URL o pegadas.
  - **Escáner Inteligente de Cartilla PDF en 2 Pasadas + IA Opcional**: extrae páginas multi-producto (`423` SKUs únicos en `COL_2026_C12.pdf`), detecta marcadores numéricos `#1..#20` sobre las fotos para pre-encuadrar el recortador visual (`PdfPageCropperModal`), resuelve precios compartidos (`c/u`) en pliegos dobles enfrentados, soporta SKUs reales de 1 dígito (`3, 7, 8`), cruza `P. Capitalización` desde `Entrenos`, persiste borradores en `IndexedDB` v2 (`BackgroundTasksDock`) y admite extracción multimodal opcional (`Gemini` / `Claude` / `OpenAI`) con caché `SHA-256` en MySQL (`pdf_ai_extraccion_cache`).
  - **Protección Anti-Duplicados y Anti-Sobrescritura**: bloqueo explícito `HTTP 409 Conflict` en formulario manual (`ProductForm.tsx` + `POST /api/Catalog/products`) si el SKU ya pertenece a otro producto, e indicadores por fila **`Nuevo`** vs **`Actualizará existente`** (con control para omitir existentes en 1 clic) en las vistas previas de Excel/CSV y Escáner PDF.
- **Blindaje Normativo, Anti-Bots, Transacciones y Mantenimiento (`SUPER_ADMIN` / `DIRECTORA`)**:
  - Validación atómica obligatoria en frontend (`formValidators.ts`) y backend (`ProductValidationHelper.cs`, rechazando precios `< $100 COP`, nombres basura o URLs inseguras), `BotFilterMiddleware` contra escáneres (`sqlmap`, `nikto`) y peticiones mutantes sin `User-Agent`, bloqueo de correos desechables en `/unete`, compresión `Brotli/Gzip` y comprobantes internos de venta alineados con normativa DIAN (`fiscalDisclaimer.ts`).
  - `/admin/mantenimiento` expone interruptor global de ventana de mantenimiento (`HTTP 503` con bypass exclusivo `Developer`), salud de MySQL tolerante a desconexiones, inventario en riesgo, cierre de campañas vencidas, bitácora `auditoria_eventos` enriquecida con actor en scope aislado (`AuditService`), telemetría sanitizada (`registro_actividad_usuarios`) libre de ruido HMR en desarrollo y botón de depuración selectiva de errores (`DELETE /api/Telemetry/errors`).
  - **Resiliencia Transaccional y Detección de Backend Apagado**: `GlobalExceptionMiddleware` devuelve contratos JSON uniformes (`503` estructurado ante caídas de MySQL, `409` ante colisiones o concurrencia), `OrdersController` (`Create`/`UpdatePayments`) y `CatalogService.SaveProductBatchAsync` operan bajo transacciones SQL atómicas (`BeginTransactionAsync`), y el frontend (`api.ts` + `BackendStatusBanner.tsx` limitado por `routeScope.ts`) muestra el aviso técnico únicamente en rutas internas (`/admin/*`, `/consultora/*`, `/recuperar-clave`) para proteger la experiencia y privacidad frente al usuario final.
  - **Estética Editorial Unificada Silk Champagne / Espresso Nocturno, Logo SVG, Barra Fija y Carrito Boutique**: Emblema vectorial transparente (`BrandLogo.tsx`, `zorvela-logo.svg`, `BrandLoaderOverlay.tsx` sin fondo blanco en claro u oscuro), barra superior unificada (`Header.tsx`) que fija simultáneamente el cintillo de campaña (`<aside>`) y la navegación (`<header>`) sincronizando `--site-sticky-offset` con `AdminNav.tsx`, `ConsultantNav.tsx` y `ToastProvider.tsx`, `CartDrawer.tsx` + `CartItemRow.tsx` con medidor dinámico de envío gratis (`BRAND_CONFIG.freeShippingThreshold`), tarjetas con SKU y soporte Light/Dark, `NotificationBell.tsx` en modal portal responsivo para móvil, `PageAtmosphericHeader.tsx`, `AtmosphericChapterSection.tsx`, `FloralAmbientLayer.tsx`, `ScrollContextStage.tsx`, `ThemeContext.tsx` + `ThemeToggleButton.tsx`, catálogo (`/catalogo`), PDP (`/producto/:id`), `Quiénes Somos` (con `AboutWorkShowcase.tsx` de 3 escenas reales editables en CMS y persistidas en MySQL vía `GET/POST /api/Cms/about`), `Eventos`, `Tips`, `Únete`, páginas legales y `404` comparten el sistema de capítulos alternados (`#FAF8F5` Silk Champagne y `#140C0E` / `#1E1113` Espresso Nocturno) con detección automática (`prefers-color-scheme`), cambio manual en barra superior, `<meta name="color-scheme" content="light dark">` anti inversión forzada móvil, detalles botánicos florales visibles también en móvil/tablet y coreografía responsive del frasco en Home (`TABLET_POSES`/`MOBILE_POSES`) junto al proxy LAN (`vite.config.ts` + `utils/apiBase.ts`), conservando intactos todos los campos técnicos del PDP desde backend, `OrderCheckoutModal`, la edición dinámica del CMS, Honeypot/Turnstile, portales operativos y la reactivación automática de productos temporales (`CampaignLifecycleHelper.cs` + `CampaignsController.cs`) al ampliar una campaña vencida. Compatibilidad CSP `blob:` habilitada en `frontend/vercel.json` para previsualización local de medios en producción.

Detalle completo de la iteración ZORVELA C12, extracción multi-producto y verificación E2E en
[`docs/REBRANDING_ZORVELA_Y_PEDIDO_CARTILLA_C12.md`](docs/REBRANDING_ZORVELA_Y_PEDIDO_CARTILLA_C12.md).
Guía técnica del cargue masivo Excel (27 columnas), escáner PDF e IA en
[`docs/GUIA_CARGUE_MASIVO_EXCEL_Y_BACKEND.md`](docs/GUIA_CARGUE_MASIVO_EXCEL_Y_BACKEND.md).
Reporte de pruebas de carga (`k6`), seguridad y cierre QA en
[`docs/REPORTE_QA_RENDIMIENTO_Y_USABILIDAD_20261127.md`](docs/REPORTE_QA_RENDIMIENTO_Y_USABILIDAD_20261127.md).
Ajuste legal y fiscal de comprobantes internos (DIAN Colombia) en
[`docs/AJUSTE_FISCAL_COMPROBANTES_2026-11-14.md`](docs/AJUSTE_FISCAL_COMPROBANTES_2026-11-14.md).
Detalle completo de roles, pagos y búsqueda en
[`docs/ROLES_PAGOS_BUSQUEDA_E_IMPORTACION.md`](docs/ROLES_PAGOS_BUSQUEDA_E_IMPORTACION.md).
Especificación de Requerimientos (SRS v3.0) y Casos de Uso en
[`docs/SRS_REQUERIMIENTOS_CASOS_DE_USO_YANBAL_PRESTIGE.md`](docs/SRS_REQUERIMIENTOS_CASOS_DE_USO_YANBAL_PRESTIGE.md).
Modelo Entidad-Relación 3NF canónico y migraciones en
[`docs/MER_MODELO_DATOS_3NF.md`](docs/MER_MODELO_DATOS_3NF.md).
Estado de la conexión local en
[`docs/CONEXION_BASE_DE_DATOS.md`](docs/CONEXION_BASE_DE_DATOS.md).
Medios y limpieza del VPS en
[`docs/MEDIOS_FOTOS_Y_VIDEOS.md`](docs/MEDIOS_FOTOS_Y_VIDEOS.md).
Mejoras de CMS, clientes y devoluciones en
[`docs/MEJORAS_UX_CMS_CLIENTES.md`](docs/MEJORAS_UX_CMS_CLIENTES.md).
Resultados de las pruebas de interfaz en
[`docs/PRUEBAS_UI_2026-11-07.md`](docs/PRUEBAS_UI_2026-11-07.md).

---

## 🎯 Visión y Propósito del Proyecto

El proyecto surge de la necesidad comercial de una Red de Consultoras y Directoras Independientes de Yanbal (liderado por la socia Yuli y su equipo) para:
* **Digitalizar su catálogo de ventas:** Permitir a los clientes armar rutinas personalizadas con instrucciones de aplicación (*Modo de Uso*).
* **Consolidar pedidos directamente en WhatsApp:** Un carrito de compras sin fricción que genera el pedido con totales y referencias exactas para la consultora.
* **Captar nuevas emprendedoras (Plan de Carrera):** Reclutar consultoras mediante un formulario blindado contra bots y conforme a la normativa colombiana.
* **Autonomía Operativa (CMS):** Permitir a la líder actualizar precios, subir ofertas de campaña y registrar eventos sin depender de soporte técnico constante.

---

## 🏛️ Arquitectura del Monorepo

El repositorio está unificado en una sola raíz para facilitar el control de versiones, el despliegue continuo y la coherencia en los contratos de datos:

```
yanbal-prestige/
├── frontend/                     # Aplicación SPA en React 19 + TypeScript + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/            # AdminNav.tsx, tables & modals de campañas/zonas y anuncios
│   │   │   ├── consultant/       # ConsultantNav.tsx (Navegación del portal de consultora)
│   │   │   ├── auth/             # ProtectedRoute.tsx (Guarda de seguridad en rutas privadas)
│   │   │   ├── about/            # AboutTimelineChapter y AboutWorkShowcase (escenas reales editables en CMS)
│   │   │   ├── common/           # BrandLogo (SVG transparente), Header (<aside>+<header> fijos y --site-sticky-offset), Footer, BrandLoaderOverlay, NotificationBell (modal móvil), BackendStatusBanner, ThemeToggleButton, FloralAmbientLayer, ScrollContextStage, PageAtmosphericHeader, AtmosphericChapterSection, ThreeErrorBoundary
│   │   │   ├── cart/             # CartDrawer, CartItemRow, CheckoutZoneSelector, OrderCheckoutModal
│   │   │   ├── home/             # HeroSlider, LineAccordion, BotanicalChapterCard, ZorvelaStageOverlay (metamorfosis WebP RGBA sin reflows) y Videos
│   │   │   ├── catalog/          # CatalogFilters, CatalogConciergeBand, ProductCard, CatalogLoadMoreBar, ProductModal
│   │   │   ├── events/           # EventListCard, eventUtils (capacidad, agenda y formato)
│   │   │   ├── join/             # JoinFlipCards, JoinRoleCard, JoinForm.tsx (Honeypot + Ley 1581 Habeas Data)
│   │   │   └── tips/             # TipCard, TipContent, tipUtils
│   │   ├── views/                # Vistas SPA independientes (Anti-Modales Centralizadas)
│   │   │   ├── HomeView.tsx      # Vista Inicio 2.5D/3D (Three.js GoldDustScene)
│   │   │   ├── CatalogView.tsx   # Vista Catálogo con capítulos Silk/Nocturno, filtros especulares y CatalogConciergeBand
│   │   │   ├── ProductDetailView.tsx # Ficha PDP con zoom óptico/táctil, tarjetas .specular-glass-warm y campos backend intactos
│   │   │   ├── AboutView.tsx     # Vista Quiénes Somos (Silk/Nocturno + AboutWorkShowcase + AboutTimelineChapter)
│   │   │   ├── EventsView.tsx    # Vista Agenda VIP Nocturna, EventListCard y galería CMS dinámica
│   │   │   ├── TipsView.tsx      # Vista Tips & Consejos (capítulos Silk/Nocturno) + TipDetailView editorial
│   │   │   ├── JoinView.tsx      # Vista Sé Consultora con cabecera nocturna y tarjetas 3D
│   │   │   ├── LegalView.tsx     # Documentos dinámicos Términos, Privacidad, Cookies y Reembolsos
│   │   │   ├── NotFoundView.tsx  # Vista de Error 404 Espresso Nocturno & Oro Champán
│   │   │   ├── admin/            # Páginas Centralizadas de Administración
│   │   │   │   ├── AdminLoginView.tsx         # Login por correo con redirección por rol
│   │   │   │   ├── AdminDashboardView.tsx     # Métricas y KPIs de ventas de campaña
│   │   │   │   ├── AdminCatalogView.tsx       # Catálogo con Códigos SKU y Paginación
│   │   │   │   ├── AdminAnnouncementsView.tsx # 3 apartados (?tab=anuncios|campanas|municipios) + tablas CRUD
│   │   │   │   ├── AdminUsersView.tsx         # Equipo, roles y desbloqueo de PINs OTP
│   │   │   │   └── AdminLeadsView.tsx         # Bandeja de aspirantes de Únete
│   │   │   ├── consultant/       # Páginas Centralizadas de Consultora
│   │   │   │   ├── ConsultantPortalView.tsx   # Resumen de metas y enlace de asesora
│   │   │   │   ├── ConsultantClientsView.tsx  # CRM de clientas (tipo de piel y WhatsApp)
│   │   │   │   └── ConsultantCatalogView.tsx  # Buscador rápido de códigos SKU
│   │   │   └── auth/
│   │   │       └── ResetPasswordView.tsx      # Cambio de clave por PIN OTP (Cero SMTP)
│   │   ├── hooks/                # useCacheSync.ts, useIdleTimer.ts, useMaintenanceGate.ts, useTheme.ts, useScrollChoreography.ts (rAF batched) y usePointerParallax.ts
│   │   ├── scenes/               # GoldDustScene.ts (Three.js lazy GPU particles con tope móvil 30 FPS / dpr=1 & dispose)
│   │   ├── shaders/              # goldDustShader.ts (GLSL)
│   │   ├── context/              # CartContext.tsx, AuthContext.tsx, ConfigContext.tsx y ThemeContext.tsx (Claro/Oscuro auto + manual)
│   │   ├── data/                 # catalogData.ts, aboutScenes.ts, homeMotionKeyframes.ts y homeStageSubjects.ts (siluetas por categoría CMS)
│   │   ├── utils/                # apiBase.ts (proxy LAN same-origin), routeScope.ts (rutas operativas) y telemetryTracker.ts
│   │   ├── types/                # index.ts (Contratos TypeScript estrictos)
│   │   └── App.tsx               # Enrutador principal BrowserRouter con rutas protegidas
├── backend/                      # API REST en ASP.NET Core 10 Web API (Clean Architecture)
│   └── YanbalPrestige.Api/
│       ├── Controllers/          # Auth, Catalog, Crm, Cms, Leads, Media (<80 líneas c/u)
│       ├── Services/             # Service Layer desacoplado (Interfaces e Implementaciones)
│       │   ├── Background/       # DatabaseBackupWorker.cs (Backups diarios & purga 30 días)
│       │   ├── Implementations/  # Catalog, Cms, MediaStorage (WebP 82%), Turnstile
│       │   └── Interfaces/       # IAuthService, ICatalogService, ICmsService, etc.
│       ├── Entities/             # Product, User, ConsultantClient, HeroSlide, VideoTip, SiteSectionConfig, etc.
│       ├── DTOs/                 # AuthDtos, CatalogDtos, CrmDtos, CmsDtos, MediaDtos
│       ├── Common/               # Enums & Security (TurnstileSettings)
│       ├── Data/                 # AppDbContext (Fluent API B-Trees) & DbInitializer (Seed Yuli)
│       ├── Directory.Build.targets # Bypass local de SixLabors para Release/CI
│       └── Program.cs            # OpenAPI 3.1.1 nativo, OutputCache, CORS, StaticFiles, OWASP
├── database/
│   └── yanbal_prestige.sql       # Script SQL DDL y semillas iniciales para MySQL 8.0+
└── figma/
    ├── guia_figma_desktop.md     # Guía de importación en 1 clic a Figma Desktop
    └── figma_design_tokens.json  # Tokens de diseño para Tokens Studio
```

---

## 💻 Frontend: Stack, Decisiones y Componentes

### 1. ¿Por qué React 19 + TypeScript + Vite?
* **React 19:** Renderizado concurrente óptimo, gestión declarativa de estados y ecosistema maduro para componentes de interfaz de usuario.
* **TypeScript Estricto:** Cero errores de `undefined` o tipos ambiguos en tiempo de ejecución. Cada producto, paso de modo de uso y prospecto cuenta con una interfaz tipada en `src/types/index.ts`.
* **Vite 8:** Compilación ultra-rápida (1.88s en producción) impulsada por Rollup y HMR instantáneo para agilidad máxima de desarrollo.

### 2. Estilo Visual Refero AAA y Tailwind CSS v4
* Se utilizó la extensión oficial `@tailwindcss/vite` de Tailwind v4, reduciendo el bundle CSS a solo 46 KB gzippeado.
* **Paleta Warm Apricot & Champagne Silk:**
  * Primario de Acento: `#E85D36` (Terracota / Albaricoque suave, evitando el naranja chillón corporativo en fondos masivos).
  * Fondo Principal: `#FAF8F5` (Champagne Silk, descansado para la vista).
  * Tipografía: `Playfair Display` (editorial de lujo para titulares) + `Plus Jakarta Sans` (geométrica limpia para precios y datos).
* **Superficies Glassmorphism:** Bordes ultra-delgados `1px solid rgba(28, 25, 23, 0.06)` y desenfoque de fondo `backdrop-blur-md` a 60 FPS estables.

### 3. React Router DOM y Rutas Protegidas (`ProtectedRoute`)
En lugar de forzar al usuario a scrollear una página kilométrica, se implementó un enrutamiento por vistas independientes:
* `/` ➔ Inicio (Hero Slider, Acordeón de Líneas Ultraprotección, Revista Digital, Videos).
* `/catalogo` ➔ Catálogo dedicado con buscador y filtros facetados.
* `/quienes-somos` ➔ Historia del equipo de consultoras y Bento Grid.
* `/eventos` ➔ Talleres presenciales y virtuales con reserva por WhatsApp.
* `/tips` ➔ **Tips & Consejos:** artículos de las consultoras con filtro por categoría (`Rutina`, `Cuidado`, `Maquillaje`, `Negocio`).
* `/tips/:id` ➔ Artículo completo (página indexable, compartible por WhatsApp, con imagen o video).
* `/unete` ➔ Formulario blindado de captación de consultoras.
* `/admin/login` ➔ Acceso administrativo para directoras.
* `/admin` ➔ **Ruta Protegida por `ProtectedRoute`:** Si un usuario no autenticado intenta entrar directamente en `/admin`, es interceptado y redirigido al login.
* `*` ➔ **Página de Error 404 (`NotFoundView.tsx`):** Vista de lujo Refero AAA con registro de auditoría en consola, aviso empático y enlaces directos de navegación y contacto a WhatsApp.

### 4. Carrito de Compras Dinámico con WhatsApp Bridge
* Implementado con `CartContext` y sincronizado en `localStorage`.
* Slide-over lateral que calcula subtotales, permite sumar/restar unidades y exporta el pedido formateado en un solo clic hacia el WhatsApp de la consultora con el detalle consolidado.

### 5. Hero Botánico 2.5D + Capítulos Scroll-Driven (`ZorvelaStageOverlay` + `GoldDustScene`)
* Inspirado en el flujo cinematográfico de *MotionSites Honey Bee* y el estándar [`cinematic-3d-web`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/.agents/skills/cinematic-3d-web/SKILL.md), adaptado al catálogo y marca **ZORVELA**:
  * **Capas Botánicas RGBA (`public/images/home/`):** Fondos bokeh (`hero-bokeh-silk.webp`, `chapter-nocturnal-bokeh.webp`), protagonista flotante (`zorvela-serum-cutout.png`) y pétalos de orquídea/caléndula con recorte alfa limpio y parallax GPU (`[data-parallax-speed]`).
  * **Partículas Doradas WebGL (`GoldDustScene.ts` + `goldDustShader.ts`):** Cargadas de forma diferida (`React.lazy` + `ThreeErrorBoundary`) con pausa fuera de pantalla (`IntersectionObserver`), límite de DPR (`<= 1.75`), recuperación ante pérdida de contexto y liberación completa (`.dispose()`).
  * **100 % Dinámico desde CMS:** `HeroSlider.tsx` mantiene los slides configurables (`heroSlides`) sin widgets flotantes; `LineAccordion.tsx` + `BotanicalChapterCard.tsx` (capítulos `01..04`), `DigitalCatalogBanner.tsx` (capítulo `05` oscuro nocturno) y `VideoSection.tsx` (capítulo `06` con tarjetas especulares y modal por portal) comparten una sola línea visual continua.
  * **Sistema de Carga Global (`loadingBus.ts` + `useGlobalLoading.ts` + `BrandLoaderOverlay.tsx`):** Cortina inicial breve, barra superior animada en cambios de ruta/lecturas e indicador flotante en mutaciones con tope automático de seguridad (12 s).
  * **Arranque Local Unificado:** [`scripts/start-zorvela-local.ps1`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/scripts/start-zorvela-local.ps1) y acceso en escritorio (`Iniciar_ZORVELA.bat`) para iniciar API `.NET 10` (`:5075`), Vite (`:5173`) y comprobar `MySQL80`.

### 6. Iconografía Vectorial Oficial (SVGL)
* Erradicación de enlaces en texto plano. Uso de vectores SVG oficiales de [SVGL](https://svgl.app/) para WhatsApp, Instagram y TikTok, con efectos hover suaves.

### 7. Multimedia en Productos y Eventos (fotos + videos)
* Componentes reutilizables en `src/components/media/` (`MediaUploader`, `MediaDropzone`, `MediaThumb`, `MediaFrame`, `MediaViewer`, `MediaGallery`).
* `MediaViewer` se monta mediante `createPortal(..., document.body)` para aislarse de transformaciones CSS en tarjetas (`.card-luxury:hover`) y emplea `fit="contain"` para mostrar fotos verticales, cuadradas y videos sin recorte.
* La galería del producto reemplaza la imagen única: principal + miniaturas + zoom óptico solo en fotos + visor a pantalla completa con teclado.
* Eventos usan la variante compacta con contador y visor.
* Formatos: JPG, PNG, WebP, AVIF, BMP (8 MB) · MP4, MOV, WebM, M4V (150 MB) · hasta 10 archivos por elemento · también acepta enlaces de YouTube y Vimeo.
* **Modo demostración:** los archivos elegidos desde el disco son *blob URLs* de sesión (etiqueta ámbar «Sesión») y desaparecen al recargar; los enlaces sí persisten. El punto único de cambio hacia la API real es `useMediaLibrary.addFiles`. Ver `docs/PLAN_MULTIMEDIA_Y_TIPS.md`.

### 8. Módulo Tips & Consejos
* Artículo completo: título, resumen, categoría, cuerpo largo, portada, video opcional, autora, destacado, orden y visibilidad.
* Render sin librerías externas (`TipContent.tsx`): párrafos separados por línea en blanco y listas con `- `.
* Administración en `AdminContentCMSView` ➔ pestaña «Tips & Consejos» (`CmsTipsSection` + `TipForm`).

---

## ⚡ Backend: Stack, Rendimiento y Escalabilidad

### 1. ¿Por qué ASP.NET Core 10 Web API?
* **Rendimiento Extremo:** El servidor Kestrel en .NET 10 es líder mundial en los benchmarks de TechEmpower, consumiendo una fracción mínima de RAM frente a alternativas tradicionales.
* **Tipado Fuerte y Seguridad de Tipos:** Arquitectura en capas desacopladas con Entity Framework Core.
* **Separación de Responsabilidades:** Controladores delgados (*Skinny Controllers*) con métodos de menos de 30 líneas dedicados a un único caso de uso.

### 2. Capa de Servicios y Procesamiento Asíncrono
* **Conversión WebP Automática (SixLabors.ImageSharp):** Al subir cualquier imagen (JPG, PNG), el servicio MediaStorageService la redimensiona a un ancho máximo de 1920px y la codifica a WebP al 82% de calidad, reduciendo el peso en más de un 75% sin pérdida perceptual.
* **Streaming Progresivo de Videos:** Control de carga con límite de 150 MB y persistencia optimizada para reproducción por fragmentos (*Byte-Range Requests*).
* **Autolimpieza en Cascada (Garbage Collection Físico):** Al actualizar o eliminar productos, sliders o videos, el backend purga automáticamente del disco físico los archivos huérfanos anteriores (File.Delete), evitando el consumo desmedido del disco NVMe del VPS.
* **Copias de Seguridad Automáticas en Background (DatabaseBackupWorker):** Servicio continuo (BackgroundService) que genera respaldos SQL automáticos cada 24 horas y depura respaldos con más de 30 días de antigüedad.

### 3. Estrategia para Soportar 1.000+ Usuarios/Minuto (Escalabilidad Departamental)
Para garantizar que el portal soporte picos de tráfico concurrentes desde múltiples municipios de Colombia sin colapsar el servidor:
1. **Caché en Memoria de Respuesta (`OutputCache`):**
   * Configurado en `Program.cs` con una política de 30 segundos sobre `/api/catalog/products`.
   * Cuando 1.000 usuarios consultan el catálogo en el mismo minuto, la respuesta se entrega en **<5 milisegundos directamente desde memoria RAM**, sin ejecutar 1.000 consultas repetitivas hacia MySQL.
2. **Consultas sin Rastreo (`.AsNoTracking()`):**
   * Todas las consultas de lectura en `CatalogController` y `EventsController` usan `AsNoTracking()`, desactivando el Change Tracker de Entity Framework y ahorrando un 50% de CPU y memoria.
3. **CORS y Compresión:**
   * Política CORS estricta (`AllowFrontend`) restringida al origen autorizado.

---

## 🗄️ Base de Datos: Motor, Esquema e Índices

### 1. ¿Por qué MySQL 8.0+ en lugar de SQL Server para esta etapa?
* **Costo Operativo y Viabilidad para el Negocio:** Alojar una base de datos SQL Server licenciada en Azure genera costos fijos de **$30 a $60 USD mensuales**, inviables para una red local de consultoras. Con MySQL en Linux (o contenedores Docker), el costo de hosting se reduce a **$0 - $5 USD mensuales**.
* **Migración Transparente a SQL Server:** Gracias a Entity Framework Core, si la socia Yuli o la directora desean migrar a SQL Server en el futuro, solo se requiere cambiar el provider en `Program.cs` (`options.UseSqlServer(...)`) sin modificar una sola línea de lógica de negocio en los controladores.

### 2. Modelo de Tablas y Optimización de Índices
Entidades de EF Core en `backend/YanbalPrestige.Api/Entities`:
* `productos`: Catálogo con identificador único, código de referencia, nombre, categoría, precios, URL de imagen, modo de uso en JSON y tip de la consultora.
  * **Índices:** B-Tree en `categoria` y `activo` para búsquedas en tiempo logarítmico O(log N).
* `eventos`: Agenda de capacitaciones con modalidad, cupos, fecha y flyer.
* `cms_tips`: Artículos de Tips & Consejos (título, resumen, contenido largo, categoría, portada, video, autora, destacado, orden y visibilidad).
  * **Índice:** `(activo, orden)` para el listado público.
* `prospectos_unete`: Registro de aspirantes a consultoras con nombre, WhatsApp, ciudad y auditoría de aceptación de datos.
* **Collation:** `utf8mb4_unicode_ci` con soporte para tildes en español y caracteres especiales.

### 3. Migraciones Manuales
`Program.cs` usa `Database.EnsureCreated()`, que **no modifica** una base de datos existente. Cada tabla nueva requiere su script:

| Script | Contenido |
|---|---|
| `database/002_cms_tips.sql` | Crea `cms_tips` e índice `(activo, orden)` (idempotente) |
| `database/006_support_developer_role.sql` | Habilita rol `6` (`Developer` / soporte técnico) en `chk_usuarios_rol` |
| `database/007_campaigns_zones_promos_alerts.sql` | Crea `campanas`, `zonas_cobertura`, `productos_relacionados` y `notificaciones_sistema` (también aplicado automáticamente al arrancar por `SchemaMigrator.cs`) |
| `database/008_strict_zone_whatsapp_routing.sql` | Crea tabla puente 3FN `usuario_zonas_cobertura` y columnas de aislamiento geográfico (`tipo_zona`, `lider_responsable_id`, `whatsapp_respaldo`, `pedidos.zona_id`) |

En una base vacía no hace falta: EF crea todo desde las entidades. Para una base con datos, ejecutar el script antes de desplegar la versión que incluye `TipsController`.

---

## 🛡️ Seguridad Defensiva, Anti-Bots y Cumplimiento Legal (Inspirado en Patrones Enterprise de `autogestion-sena`)

1. **Gestión y Auditoría de Rutas Huérfanas (Error 404):**
   * En `NotFoundView.tsx`, se detecta cualquier intento de navegación hacia rutas no existentes o escaneos maliciosos, registrando la traza con timestamp en telemetría para mitigar ataques de reconocimiento de directorios.
2. **Defensa contra Abandono de Puesto (`useIdleTimer.ts`):**
   * Inspirado en `userIdleTimer.ts` de `autogestion-sena`, monitorea la actividad física del usuario en el navegador (`mousemove`, `keydown`, `click`, `scroll`). Si transcurren 15 minutos sin interacción en el panel administrativo (`/admin`), la sesión se cierra automáticamente (`auto-logout`), protegiendo el CMS en computadores compartidos.
3. **Cabeceras de Seguridad Bancaria / OWASP en ASP.NET Core 10:**
   * Inyectadas en middleware de Kestrel (`Program.cs`):
     * `X-Frame-Options: SAMEORIGIN` (mitigación total de Clickjacking).
     * `X-Content-Type-Options: nosniff` (prevención de ataques MIME sniffing).
     * `Referrer-Policy: strict-origin-when-cross-origin`.
     * `X-XSS-Protection: 1; mode=block`.
4. **Rate Limiting por IP (`Microsoft.AspNetCore.RateLimiting`):**
   * Límite global de 120 peticiones/minuto por cliente para prevenir saturación de Kestrel.
   * Límite estricto `StrictLeadsLimiter` de 5 peticiones/minuto en `/api/leads/join` para prevenir ataques de *Denial of Inventory* o bombardeo de prospectos ficticios.
   * Límite `StrictUploadLimiter` de 10 subidas/minuto en `/api/media/upload` y cuerpo máximo de 160 MB en Kestrel (video de 150 MB + formulario), para que nadie llene el disco del VPS.
5. **Trampa Invisible Honeypot (Regla 8 Protocolo bscl):**
   * En `JoinForm.tsx` y `LeadsController.cs`, existe el campo oculto `company_website` posicionado fuera del viewport (`position: absolute; left: -9999px`).
   * Los usuarios humanos nunca lo ven ni lo llenan. Si un bot o scraper automático inyecta cualquier valor en este campo, el backend lo rechaza instantáneamente con `400 Bad Request` antes de procesar el registro.
5b. **Cloudflare Turnstile (estado actual):**
   * El widget se monta solo si existe `VITE_TURNSTILE_SITEKEY` (ver `frontend/src/config/turnstile.ts` y `.env.example`). Sin esa variable no se renderiza nada, así que el sitio no muestra el aviso *"Solo para pruebas"* de Cloudflare.
   * Las claves de prueba (`1x0000...`) ya no están en el código del cliente. Al publicar la API hay que definir la Site Key real en Vercel y la Secret Key en `CloudflareTurnstile__SecretKey`; el backend rechaza tokens vacíos, por eso ambas se activan juntas.
   * El callback del widget se guarda en un `ref`: antes el efecto se reiniciaba en cada render y el reto quedaba atascado en "Verificando...".
6. **Blindaje Legal Anti-Demandas (Ley 1581 de 2012 / SIC Colombia):**
   * Todo formulario incluye casilla de consentimiento informado explícito obligatorio conforme al régimen de Habeas Data colombiano.
   * Se almacena el timestamp ISO de aceptación para trazabilidad ante requerimientos de la Superintendencia de Industria y Comercio (SIC).
7. **Protección de Marca Yanbal International:**
   * Disclaimer notorio en Header y Footer indicando que es un portal gestionado por Consultoras Independientes, blindando a la líder contra sanciones de propiedad intelectual.
8. **Prevención de Inyecciones SQL (SQLi):**
   * Entity Framework Core parametriza automáticamente todas las consultas LINQ, neutralizando cualquier intento de inyección mediante payloads en los campos de búsqueda o filtros.
9. **Cero Emojis de IA - Iconografía Vectorial Oficial:**
   * Erradicación completa de caracteres emoji genéricos de IA. Toda la interfaz utiliza exclusivamente componentes SVG estructurados de `lucide-react` y vectores oficiales de [SVGL](https://svgl.app/).
10. **Autenticación JWT Real (HMAC-SHA256):**
    * `ITokenService` firma tokens con `sub`, `email`, `name` y `role`; `Program.cs` valida emisor, audiencia, firma y vigencia (margen de reloj de 2 minutos).
    * La clave **nunca** vive en `appsettings.json`: se inyecta con la variable de entorno `JWT_KEY` (mínimo 32 caracteres). En `Development`, si falta, se genera una temporal por proceso y se avisa en consola; en producción la API se niega a arrancar.
    * `[Authorize]` por defecto en `Auth`, `Catalog`, `Cms`, `Crm`, `Media` y `Tips`; `[AllowAnonymous]` explícito solo en las lecturas públicas (catálogo, eventos, tips, slides y formulario de captación).
    * Los roles válidos son los del enum `UserRole`: `Director` (`1`), `Consultant` (`2`), `Client` (`3`), `Leader` (`4`), `Assistant` (`5`) y `Developer` (`6`). Las políticas compuestas en `AuthRoles` (`Owners`, `ContentManagers`, `SalesTeam`) gobiernan cada controlador.
    * `AuthController` y `MediaController` llevan `[OutputCache(NoStore = true)]` para que la caché de salida no sirva respuestas personalizadas a otro usuario.
11. **Filtrado Perimetral Anti-Bots y Anti-Correo Desechable (`BotFilterMiddleware.cs`):**
    * Bloquea con `HTTP 403 Forbidden` herramientas automatizadas de escaneo/explotación (`sqlmap`, `nikto`, `masscan`, `wpscan`, `acunetix`, `nuclei`, etc.) y exige cabecera `User-Agent` legítima en cualquier operación de mutación (`POST`, `PUT`, `PATCH`, `DELETE`).
    * En `/api/Leads/join`, bloquea dominios de correo desechables (`yopmail`, `mailinator`, `tempmail`, `guerrillamail`, etc.).
12. **Blindaje Estructural de Modo Mantenimiento (`useMaintenanceGate.ts` + `MaintenanceModeMiddleware.cs`):**
    * **Frontend sin DOM oculto:** Cuando el cortacircuitos de mantenimiento está activo, `App.tsx` desmonta por completo `<Header />`, `<Routes />`, `<Footer />` y `<CartDrawer />`, dejando únicamente `MaintenanceScreen` (o las rutas de recuperación `/admin/login` y `/recuperar-clave`). Eliminar el nodo en DevTools no expone vistas ni datos.
    * **Verificación en Servidor:** Los permisos de `SUPER_ADMIN` (`Developer`) se confirman contra `/api/Auth/me` (no por manipulación de `localStorage`) y `MaintenanceModeMiddleware.cs` restringe la exención de Auth estrictamente a `login`, `me`, `request-pin` y `reset-password` (bloqueando `/api/Auth/users` con `HTTP 503`).
13. **Nueva Venta Responsiva (`NewSaleView.tsx`, `SaleCartTable.tsx`, `SaleProductTable.tsx`):**
    * Controles de cantidad (`-` / `+`), botón explícito `Quitar` (`Trash2`) y decremento a `0` adaptados sin recorte horizontal en el panel lateral (`Paso 3 Pedido`), junto con indicador en vivo `En pedido: N` en la tabla de catálogo (`Paso 2`).

---

## ☁️ Despliegue del Frontend en Vercel

El sitio público corre en **Vercel** conectado al repositorio de GitHub. Un push a `main` construye y publica automáticamente.

| Ajuste | Valor |
|---|---|
| Proyecto | `yanbal-prestige-9g5o` |
| URL pública | https://yanbal-prestige-9g5o.vercel.app |
| Repositorio | `brayancortes22/yanbal-prestige` |
| Production Branch | `main` |
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` (por defecto del preset) |
| Install Command | `npm install` (por defecto del preset) |
| Output Directory | `dist` |
| Node.js | 24.x |

Notas operativas:

- `frontend/vercel.json` reescribe todas las rutas a `index.html`, por eso `/tips`, `/tips/:id` y `/admin` funcionan con enlace directo.
- Conectar Git **no** reconstruye lo que ya estaba: hay que empujar un commit nuevo o usar *Redeploy* en el panel.
- La API (.NET + MySQL) **no** está desplegada todavía. La versión pública funciona con los datos semilla del bundle y guarda las ediciones en `localStorage`, así que el contenido no se comparte entre dispositivos.
- El **Root Directory debe ser `frontend`**. Con la raíz del repo, el build muere en 2 s con `sh: line 1: vite: command not found` porque no existe `package.json` arriba.
- Los proyectos `yanbal-prestige-web` y `yanbal-prestige` (raíz del repo) quedaron obsoletos; solo `yanbal-prestige-9g5o` publica el sitio.

---

## 🎨 Integración con Figma Desktop

El proyecto está diseñado para conectarse directamente con **Figma Desktop** con Auto-Layout nativo:
1. Con el servidor local corriendo en `http://localhost:5173/`, abre **Figma Desktop**.
2. Ejecuta el plugin **html.to.design** (`Ctrl + P` ➔ html.to.design).
3. Ingresa la URL `http://localhost:5173/` e importa en breakpoints **1440px (Desktop)** y **390px (Mobile)**.
4. Para tokens de diseño, carga `figma/figma_design_tokens.json` en el plugin **Tokens Studio**.

---

## 🚀 Guía de Instalación y Despliegue

### Requisitos Previos
* Node.js v20+ y npm v10+ (instalado v26.5.0).
* .NET SDK 10.0 (instalado v10.0.400).
* MySQL 8.0+ en ejecución local o remota.

### 1. Iniciar el Frontend
```bash
cd frontend
npm install
npm run dev
# Acceso en: http://localhost:5173/
```

### 2. Iniciar el Backend (.NET API)
```bash
cd backend/YanbalPrestige.Api
# Clave de firma JWT (mínimo 32 caracteres). Sin esto, en Development se
# genera una temporal y los tokens se invalidan al reiniciar.
$env:JWT_KEY = "cambiar-por-una-clave-larga-y-secreta-de-produccion"
dotnet run
# Swagger UI en: http://localhost:5000/swagger
```

#### Cuenta de soporte del equipo desarrollador

La API crea o actualiza al arrancar una cuenta con rol **Developer** (control
total) cuando existen estas variables de entorno:

```powershell
$env:SUPPORT_EMAIL = "correo-del-equipo@dominio.com"
$env:SUPPORT_PASSWORD = "contraseña-larga-y-única"
```

* No hay valores por defecto en el código: si las variables faltan, la cuenta
  no se crea.
* En local se leen de `~/.secrets/integraciones.env` mediante
  `scripts/start-api-local.ps1`; en producción se configuran en el panel del
  proveedor (Render).
* Rotar la contraseña es cambiar `SUPPORT_PASSWORD` y reiniciar la API.
* La cuenta aparece en **Equipo & Roles** como “Desarrollador”, pero no se
  puede editar, desactivar ni eliminar desde la interfaz: se administra por
  entorno. El backend rechaza esas operaciones con `400`.
* Al iniciar sesión recibe además el rol `Director` en el JWT, por lo que
  conserva todas las capacidades administrativas para diagnosticar fallos.

### 3. Base de Datos
* Base nueva: el arranque crea el esquema desde las entidades EF Core.
* Base existente: ejecutar `database/002_cms_tips.sql` (idempotente) antes de desplegar.
