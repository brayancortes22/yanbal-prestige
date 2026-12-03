# 📑 Especificación de Requerimientos de Software (SRS) & Casos de Uso
## Estándar IEEE 830 / ISO/IEC/IEEE 29148 — ZORVELA (Yanbal Prestige v3.0.0)

> **Proyecto:** ZORVELA (`yanbal-prestige`) — Tienda E-Commerce Dermocosmética, CRM de Campo, CMS e Importador Inteligente C12  
> **Versión del Documento:** 3.0.0 (Sincronizada con código fuente en producción `main` / `development`)  
> **Autores:** Brayan Stid Cortés Lombana (`bscl`) & Directora Yulieth Ospina  
> **Fecha de Actualización:** Diciembre de 2026  

---

## 1. 🎯 Introducción y Alcance Real del Sistema

### 1.1 Propósito
Definir de manera verificable los requerimientos funcionales, no funcionales, reglas de aislamiento geográfico, diagramas de casos de uso y exclusiones explícitas de la plataforma **ZORVELA**, evitando discrepancias entre la documentación y el código ejecutable.

### 1.2 Alcance Implementado vs. Exclusiones Actuales
- **Implementado y Operativo (100%):**
  1. **Vitrina Pública ZORVELA (8 Categorías Oficiales):** Catálogo de alta velocidad (`423` SKUs únicos verificados en Campaña C12), PDP con galería foto/video y zoom óptico `2.2x`, variantes con SKU propio (`talla`/`tono`), precio legal por unidad (`ml`/`g`), productos relacionados, artículos de **Tips** (`/tips`) y agenda de **Eventos** (`/eventos`).
  2. **Autopedido Web con Aislamiento Geográfico Estricto y Puente WhatsApp:** Selector en cascada (`Ciudad / Municipio ➔ Sector / Corregimiento`), enlace propio por asesora (`?asesora=`), rotación *Round-Robin* exclusiva dentro del `zona_id` exacto (`usuario_zonas_cobertura`), escalamiento seguro a Coordinación Central (sin cruzar sectores urbanos con rurales como *Neiva Sur* vs *El Caguán*) y despacho del resumen al WhatsApp verificado de la asesora asignada.
  3. **Portal Comercial, CRM Dérmico y Simulador Ganamás:** Cartera privada por consultora (`alergias`, `subtono C/N/F`, `cabello`, `talla de anillo`), asistente de venta guiada (`SaleAdvisorPanel`), buscador SKU con margen privado (`25%–35%`), simulador `Ganamás` (`NE`–`N4`) y panel de seguimiento de equipo para **Líderes de Zona**.
  4. **Comprobantes Internos (DIAN Colombia) y Abonos Editables:** Emisión de comprobantes `FAC-YYYYMM-XXXX` con leyenda tributaria explícita (*documento interno no válido para declaración de renta*), pagos parciales, reembolsos, anulaciones y reasignación administrativa con reenvío a WhatsApp en 1 clic.
  5. **Importación Masiva Dedicada (`/admin/catalogo/importar` y `/admin/usuarios/importar`):** Plantilla Excel/CSV de **27 columnas C12**, **Escáner de Cartilla PDF en 2 pasadas** (páginas multi-producto, marcadores `#1..#20`, pliegos dobles `c/u`, SKUs de 1 dígito, cruce con `Entrenos`, recortador visual y borradores persistentes en `IndexedDB`), bloqueo anti-sobrescritura manual `HTTP 409 Conflict` e indicadores `Nuevo` vs `Actualizará existente`.
  6. **Seguridad Multicapa, Ventana `HTTP 503` y Gobernanza:** 6 roles JWT, `BotFilterMiddleware`, Rate Limiting por IP, Honeypot, bloqueo de correos desechables, ventana global de mantenimiento exclusiva del rol `Developer`, bitácora `auditoria_eventos` con resolución de actor y telemetría sanitizada.
- **Exclusiones Explícitas del Alcance Actual (No Implementadas):**
  - Sin pasarela de cobro en línea (Wompi, PSE, tarjetas o Nequi API).
  - Sin Facturación Electrónica DIAN con CUFE/XML ni servidor SMTP transaccional automático.
  - Sin WhatsApp Business Cloud API automatizada ni integración directa al ERP privado de Yanbal o transportadoras.
  - Sin inicio de sesión social con Google OAuth (autenticación 100% propia con JWT HMAC-SHA256 y PIN OTP hasheado con PBKDF2).

---

## 2. 👥 Catálogo de Actores del Sistema (6 Roles + Motor API)

| Código | Actor | Rol Técnico (`UserRole`) | Responsabilidades y Alcance |
| :--- | :--- | :---: | :--- |
| **ACT-01** | **Cliente Comprador** | `Client (3)` / Público | Explora catálogo, verifica combos, elige su ciudad y sector exacto y envía su pedido al WhatsApp de su asesora asignada. |
| **ACT-02** | **Consultora Independiente** | `Consultant (2)` | Comparte su link personal (`?asesora=`), gestiona su CRM dérmico, registra ventas directas, abonos y consulta su ganancia privada. |
| **ACT-03** | **Líder de Zona** | `Leader (4)` | Tiene todas las funciones de una consultora y además supervisa las ventas, saldos y clientas de las consultoras de su equipo (`leader_id`). |
| **ACT-04** | **Asistente Administrativa** | `Assistant (5)` | Gestiona catálogo, importaciones PDF/Excel, CMS, campañas, prospectos y reasignación de pedidos, sin alterar roles ni cuentas de usuario. |
| **ACT-05** | **Directora General** | `Director (1)` | Gobierno comercial completo de la red, usuarios, sectores de cobertura, campañas, precios, inventario, ventas y respaldos. |
| **ACT-06** | **Desarrollador / Soporte** | `Developer (6)` | Cuenta técnica aprovisionada por entorno (`SUPPORT_EMAIL`): interruptor global de mantenimiento `HTTP 503`, telemetría y auditoría forense. |
| **ACT-07** | **Postulante (`/unete`)** | Público | Se postula como consultora o líder aceptando política de Habeas Data (Ley 1581). |

---

## 3. 📋 Requerimientos Funcionales (RF Actualizados)

### 3.1 Catálogo, Campañas por Temporada y Ficha PDP
- **RF-01 (8 Categorías Oficiales, Carga Progresiva y Búsqueda Instantánea):** Exploración por `rostro`, `solar`, `perfumes`, `maquillaje`, `joyeria`, `cuidado`, `hombre` y `ninos`, filtro `"Ofertas & Combos"`, búsqueda instantánea por SKU (incluyendo SKUs de 1 dígito como `3, 7, 8`), nombre o línea, y carga progresiva **"Cargar más productos"** en tandas de `12` al final del scroll (`CatalogLoadMoreBar.tsx`) conservando la posición de lectura.
- **RF-02 (Campañas Temporales y Auto-Expiración):** Cada producto se marca como permanente (`es_permanente = 1`) o temporal vinculado a `campana_id`. `CampaignLifecycleWorker` desactiva automáticamente los productos temporales al cumplirse `fecha_fin` (hora Colombia).
- **RF-03 (Ficha PDP Enriquecida y Privacidad de Márgenes):** Galería multimedia con zoom `2.2x`, selector de variantes con SKU propio (`variantSkus`), cálculo legal por unidad (`ml`/`g`), advertencias clínicas, productos relacionados y ocultamiento estricto de `capitalizationPrice` ante usuarios públicos.

### 3.2 Carrito, Combos y Aislamiento Geográfico Estricto de WhatsApp
- **RF-04 (Evaluador Transparente de Condiciones de Combo):** `PromoConditionBanner` detecta productos promocionales condicionados, permite añadir el requisito en 1 clic o continuar dejando constancia auditable (`constancia_promos_json`).
- **RF-05 (Enlace Personal de Asesora `?asesora=`):** Si el comprador ingresa mediante el enlace compartido por su consultora (`/catalogo?asesora=<id>`), `ZoneOrderAssignmentHelper` asigna el pedido y el WhatsApp directamente a dicha consultora activa sin entrar a rotación.
- **RF-06 (Municipios Habilitados en Tabla y Selector en Cascada):** Inicialmente el sistema habilita únicamente **Neiva y el Corregimiento El Caguán (Huila)** (sin mostrar ciudades fuera de operación). En `/admin/anuncios`, organizado en **3 apartados independientes (`?tab=anuncios | campanas | municipios`)**, la administradora dispone de tablas administrativas dedicadas para gestionar **Campañas** (`AdminCampaignsTableSection` + modal) y **Municipios & Sectores** (`AdminZonesTableSection` + `ZonesQuickToolbar` + modal) con habilitador rápido por **Departamento ➔ Municipio** (`colombiaMunicipalities.ts`), activar/pausar y eliminación de sectores (`PATCH /api/Zones/{id}/toggle`, `DELETE /api/Zones/{id}`) a medida que crezca la fuerza de ventas.
- **RF-07 (Rotación Estricta en 3FN y Escalamiento Seguro):**
  1. Rota en *Round-Robin* **únicamente** entre consultoras/líderes activas vinculadas explícitamente a ese `zona_id` en `usuario_zonas_cobertura` que posean WhatsApp válido (`>= 10` dígitos).
  2. Si el sector tiene `0` asesoras activas disponibles, **queda prohibido** asignar consultoras de otros sectores o corregimientos; el pedido escala a la `lider_responsable_id` del sector o a la **Directora Central**, emitiendo alerta `pedido_sin_cobertura_local`.
- **RF-08 (Puente WhatsApp Verificado):** Tras persistir la orden con precios reales de MySQL y descontar stock, el navegador abre `api.whatsapp.com/send` hacia el `ConsultantPhone` real devuelto por el backend con símbolos BMP limpios.

### 3.3 Portal de Consultoras, CRM Dérmico y Comprobantes Internos
- **RF-09 (CRM Dérmico y Asistente `SaleAdvisorPanel`):** Almacena alergias, tipo y subtono de piel (`C`/`N`/`F`), cabello y talla de anillo; durante `/consultora/ventas/nueva` alerta alergias y sugiere productos complementarios en 1 clic sin duplicar líneas.
- **RF-10 (Simulador Ganamás y Escalas Privadas C12):** Calcula ganancias estimadas (`25% / 30% / 35%`) sobre `capitalizationPrice ?? price` y progreso hacia niveles `NE`–`N4`.
- **RF-11 (Comprobante Interno A4 y Gestión de Abonos):** Emite comprobantes `FAC-YYYYMM-XXXX` con descargo fiscal DIAN, registra múltiples abonos/reembolsos recalculando automáticamente `pendiente | abono | pagado | anulada`, y permite en `/admin/ventas` reasignar la asesora (`PATCH /api/Orders/{id}/assign`) y abrir su WhatsApp en 1 clic.

### 3.4 Cargue Masivo Excel (27 Columnas), Escáner PDF C12 y Anti-Duplicados
- **RF-12 (Plantilla Excel/CSV 27 Columnas y Vista Previa Anti-Duplicados):** Soporta imágenes embebidas o por URL, deduplica filas repetidas dentro del archivo y etiqueta cada fila como `Nuevo`, `Actualizará existente` u `Omitido (ya existe)`.
- **RF-13 (Escáner de Cartilla PDF en 2 Pasadas + IA Opcional):** Detecta múltiples `CÓD.` por fila, marcadores numéricos `#1..#20` sobre fotografías, listas de letras (`A..Z`), precios compartidos (`c/u`) en pliegos dobles enfrentados y cruce con `Entrenos`, con recortador visual guiado (`PdfPageCropperModal`), persistencia `IndexedDB` v2 y soporte opcional de IA multimodal con caché `SHA-256`.
- **RF-14 (Bloqueo de Sobrescritura Manual `HTTP 409` y Validación Atómica):** Crear o editar manualmente un producto con un SKU ya existente en otro registro es bloqueado en UI y con `HTTP 409 Conflict` en `POST /api/Catalog/products`. Ningún formulario ni lote admite `Price < 100 COP`, nombres basura o fechas pasadas.

### 3.5 Seguridad Perimetral, Mantenimiento y Auditoría
- **RF-15 (Defensa Multicapa Anti-Bots y Ley 1581):** `BotFilterMiddleware` (`403` ante escáneres o mutaciones sin `User-Agent`), Rate Limiting contextual, Honeypot (`company_website`), rechazo de correos desechables en `/unete` y consentimiento obligatorio Habeas Data.
- **RF-16 (Ventana de Mantenimiento `HTTP 503` y Telemetría):** Interruptor exclusivo del rol `Developer` que congela el tráfico público/operativo mostrando `MaintenanceOverlay` sin borrar el carrito local, acompañado de bitácora `auditoria_eventos` y purga automática a 30 días.

---

## 4. ⚙️ Requerimientos No Funcionales (RNF)

| Código | Atributo | Especificación Verificada |
| :--- | :--- | :--- |
| **RNF-01** | **Rendimiento & Caché** | `OutputCache` en RAM (`30s`) en catálogo público y detalle, compresión `Brotli/Gzip` y pool MySQL acotado (`Max Pool Size=100`). |
| **RNF-02** | **Integridad 3FN** | Esquema relacional en 3ra Forma Normal con llaves foráneas explícitas, triggers de subtotales/totales e índices únicos (`uk_productos_codigo`, `uk_usuarios_correo`, `uk_pedidos_factura`). |
| **RNF-03** | **Modularidad Ponytail** | Separación estricta de responsabilidades en componentes, hooks, servicios y helpers concisos (Reglas 5 y 11). |
| **RNF-04** | **Resiliencia Offline de Cargues** | Persistencia `O(1)` por página en `IndexedDB` v2 (`zorvela_background_tasks_v1`) resistente a recargas `F5` o cierres accidentales. |
| **RNF-05** | **Privacidad y Seguridad** | Hash `PBKDF2` para contraseñas y PINs OTP, JWT `HMAC-SHA256`, redacción de tokens en telemetría y cero credenciales en archivos versionados. |
| **RNF-06** | **Flujo Git 3 Ramas** | Promoción obligatoria `development` ➔ `qa` ➔ `main` mediante commits de unión `--no-ff`. |

---

## 5. 🎭 Diagramas de Casos de Uso y Flujo de Asignación (Mermaid)

### 5.1 Diagrama General de Casos de Uso por Rol

```mermaid
flowchart LR
    subgraph Actores["Actores de la Red ZORVELA"]
        Cliente["Cliente Final"]
        Aspirante["Postulante Únete"]
        Consultora["Consultora Independiente"]
        Lider["Líder de Zona"]
        Asistente["Asistente Admin"]
        Directora["Directora General"]
        Dev["Desarrollador Soporte"]
    end

    subgraph Tienda["Vitrina Pública & Checkout"]
        CU01["CU-01: Explorar Catálogo C12 y PDP Zoom"]
        CU02["CU-02: Autopedido por Ciudad y Sector Exacto"]
        CU03["CU-03: Postularse en /unete (Ley 1581)"]
    end

    subgraph VentasCRM["Portal Comercial & CRM"]
        CU04["CU-04: Compartir Link Propio (?asesora=)"]
        CU05["CU-05: Gestionar CRM Dérmico y Venta Guiada"]
        CU06["CU-06: Registrar Abonos y Emitir Comprobante A4"]
        CU07["CU-07: Supervisar Ventas y Cartera del Equipo"]
    end

    subgraph AdminERP["Gobierno, Catálogo & Mantenimiento"]
        CU08["CU-08: Escáner PDF 2 Pasadas / Excel 27 Cols"]
        CU09["CU-09: Configurar Sectores y Vincular Asesoras"]
        CU10["CU-10: Reasignar Pedido y Avisar por WhatsApp"]
        CU11["CU-11: Activar Ventana Mantenimiento HTTP 503"]
    end

    Cliente --> CU01
    Cliente --> CU02
    Aspirante --> CU03

    Consultora --> CU04
    Consultora --> CU05
    Consultora --> CU06

    Lider --> CU05
    Lider --> CU06
    Lider --> CU07

    Asistente --> CU08
    Asistente --> CU10

    Directora --> CU08
    Directora --> CU09
    Directora --> CU10

    Dev --> CU11
```

### 5.2 Flujo Determinístico de Asignación de Pedidos y WhatsApp (Aislamiento Estricto)

```mermaid
flowchart TD
    Start["Cliente confirma pedido en Checkout"] --> CheckRef{"¿Entró con link propio<br/>?asesora=ID?"}
    CheckRef -- "Sí (activa + WhatsApp >=10 díg.)" --> AssignRef["Asigna directo a su Asesora<br/>(sin mover turno de zona)"]
    CheckRef -- "No (tráfico orgánico)" --> SelectSector["Cliente elige:<br/>1. Ciudad (ej. Neiva)<br/>2. Sector exacto (ej. Neiva - Sur vs El Caguán)"]
    SelectSector --> QueryPool["Consulta tabla 3NF usuario_zonas_cobertura<br/>SOLO por zona_id exacto + WhatsApp válido"]
    QueryPool --> HasLocal{"¿Hay consultoras activas<br/>en ese sector exacto?"}
    HasLocal -- "Sí (>= 1)" --> RoundRobin["Turno Round-Robin exclusivo del sector<br/>(PROHIBIDO mezclar con otras veredas/zonas)"]
    HasLocal -- "No (0 en ese sector)" --> CheckLeader{"¿El sector tiene<br/>Líder Responsable activa?"}
    CheckLeader -- "Sí" --> AssignLeader["Escala a Líder del Sector"]
    CheckLeader -- "No" --> AssignDirector["Escala a Coordinación Central (Directora)<br/>+ Alerta pedido_sin_cobertura_local"]
    AssignRef --> OpenWA["Abre WhatsApp api.whatsapp.com/send<br/>al número real de la asesora asignada"]
    RoundRobin --> OpenWA
    AssignLeader --> OpenWA
    AssignDirector --> OpenWA
```

---

## 6. 📝 Especificación Detallada de Casos de Uso Críticos

### CU-02: Autopedido Web con Aislamiento Geográfico Estricto
- **Actor Principal:** Cliente Comprador (`ACT-01`).
- **Flujo Principal:**
  1. El cliente revisa su carrito, resuelve o confirma cualquier condición de combo (`PromoConditionBanner`) y abre `OrderCheckoutModal`.
  2. Ingresa nombre, WhatsApp, selecciona **1° Ciudad / Municipio** y **2° Sector / Corregimiento exacto** (`CheckoutZoneSelector`) y acepta Habeas Data (Ley 1581).
  3. El backend (`OrdersController.Create`) recalcula precios oficiales desde MySQL, descuenta stock y ejecuta `ZoneOrderAssignmentHelper.PickRotatingConsultantByZoneAsync`.
  4. Si existe `?asesora=`, respeta a esa asesora; de lo contrario busca exclusivamente en `usuario_zonas_cobertura` para ese `zona_id` exacto entre trabajadoras activas con WhatsApp de mínimo 10 dígitos, o escala a Coordinación Central sin cruzar sectores.
  5. Se genera el comprobante `FAC-YYYYMM-XXXX`, se notifica a la asesora (o coordinación) y se abre WhatsApp hacia `ConsultantPhone`.

### CU-08: Importación Masiva (Escáner PDF Multi-Producto / Excel 27 Columnas)
- **Actores:** Directora (`ACT-05`) o Asistente (`ACT-04`).
- **Flujo Principal:**
  1. Accede a `/admin/catalogo/importar` y carga la Cartilla PDF (y opcionalmente `Entrenos`) o la plantilla `.xlsx/.csv` de 27 columnas.
  2. El motor valida que los archivos no estén invertidos, extrae SKUs multi-columna, marcadores `#1..#20` y precios compartidos (`c/u`), y guarda progreso en `IndexedDB`.
  3. La tabla de revisión resalta filas `Nuevo` vs `Actualizará existente` (permitiendo omitir existentes en 1 clic) y bloquea publicar mientras haya alguna fila seleccionada con error obligatorio.
  4. `POST /api/Catalog/products/batch` valida atómicamente todo el lote y realiza *upsert* idempotente en MySQL.

### CU-10: Reasignación Administrativa de Pedido y Despacho por WhatsApp
- **Actores:** Directora (`ACT-05`) o Asistente (`ACT-04`).
- **Flujo Principal:**
  1. En `/admin/ventas`, selecciona una nueva consultora activa en el selector buscable de la fila del pedido.
  2. `PATCH /api/Orders/{id}/assign` verifica que la consultora tenga WhatsApp válido (`>= 10` dígitos), actualiza el pedido, crea notificación interna `pedido_reasignado` y registra `REASIGNAR_PEDIDO` en `auditoria_eventos`.
  3. La administradora pulsa **"Avisar al WhatsApp de asesora"** para enviarle inmediatamente el resumen del pedido al número actualizado.
