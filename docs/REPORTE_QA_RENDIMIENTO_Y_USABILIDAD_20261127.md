# Reporte Integral de QA, Usabilidad, Seguridad y Rendimiento — ZORVELA (27/11/2026)

- **Respaldo previo a limpieza:** `docs/backups/pre_qa_backup_20261127_153702.sql` (`3.54 MB`).
- **Alcance ejecutado:** Limpieza controlada de BD, cargas reales por Excel/CSV/PDF/Manual y Usuarios con datos mixtos (válidos + inválidos), batería adversarial de 32 pruebas backend, auditoría en vivo con **Swarm QA Browser** en Microsoft Edge (19 rutas Desktop y Móvil `390px`, `355` tickets DOM) y prueba de estrés **`k6` de `10,850` sesiones virtuales (`25,189` peticiones HTTP) + `60` pedidos concurrentes reales**.
- **Base de datos tras pruebas:** Conservada intacta para inspección (`59` productos, `10` usuarios, `60` pedidos, `16` prospectos, `83` auditorías, `32` logs de actividad).

## Defectos Confirmados (Priorizados)
1. **P0 (`CatalogService.SaveProductAsync`):** `HTTP 500` al publicar lote masivo PDF (`POST /api/Catalog/products/batch`) por intento de EF Core de re-insertar `camp-c12-2026` (`Duplicate entry 'camp-c12-2026' for key 'campanas.PRIMARY'`).
2. **P1 (`Rendimiento / MySQL`):** `17` errores `500` (`MySqlException: Too many connections`) en `GET /api/Catalog/products/{id}` bajo `250` VUs concurrentes por falta de `[OutputCache]` en detalle y `Max Pool Size=200` > `max_connections=151` de MySQL.
3. **P1 (`Seguridad / Honeypot`):** Desajuste `companyWebsite` (`api.ts`) vs `[JsonPropertyName("company_website")]` (`LeadProspect.cs`) dejaba pasar bots que llenan `companyWebsite`.
4. **P1 (`Seguridad / BotFilter`):** Ausencia de middleware de rechazo para `User-Agent` malicioso (`sqlmap`) o vacío en `Program.cs`.
5. **P1 (`Seguridad / RateLimiting`):** `GlobalPermitLimit: 200000` en `appsettings.json` (valor de pruebas).
6. **P1 (`Usuarios / Validación`):** `userCsv.ts` no bloquea correos duplicados contra usuarios existentes y `POST /api/Auth/users` responde `HTTP 500` en lugar de `409 Conflict`.
7. **P1 (`UI Móvil /unete`):** Desborde horizontal (`scrollWidth=421px` en `clientWidth=357px`, `+64px`) y `40` colisiones en `390px`.
8. **P2 (`UI Modales / Dock`):** `BackgroundTasksDock` (`z-[115]`) tapa parcialmente el botón `Descartar` dentro de `CatalogImportModal` y `UserImportModal` (`z-50`).
9. **P2 (`Validación Catálogo`):** `POST /api/Catalog/products` permite `price = 0` (`[Range(0, ...)]`).
10. **P2 (`Anti-Spam`):** `LeadsController` acepta dominios desechables (`@yopmail.com`).
11. **P2 (`UI /admin/mantenimiento`):** Input de mensaje público se recorta (`578px` > `552px`/`283px`); requiere `<textarea>`.
12. **P2 (`Rendimiento / Red`):** `1.1 GB` transferidos sin `ResponseCompression` (Brotli/Gzip).
13. **P2 (`Accesibilidad y Móvil`):** `19` selects/inputs sin `<label>`/`aria-label`, `15` botones solo-icono sin nombre accesible y `199` áreas táctiles `< 44px` (`33–34px`) en `390px`.
14. **P3 (`Estética Catálogo`):** Imágenes de stock externas (`Act+ Acre`, `Curology`) en semillas C12 y bandas blancas en recortes verticales.

## Métricas Clave de `k6`
- **Escenario 10k+ (`10,850` sesiones · `290` VUs · `27.9 s`):** `25,189` reqs (`903.88 req/s`), `25,007` `2xx` (`99.28%`), `17` `5xx` (`Too many connections`), `61` `connectex` (arranque TCP Windows), `p50=224.3ms`, `p95=696.9ms`, `max=1.28s`, `1.1 GB` recibidos.
- **Escritura concurrente de pedidos (`20` VUs · `60` pedidos reales):** `60/60` (`100%`) en `0.8s` (`73.32 pedidos/s`), `p50=176.4ms`, `p95=401.7ms`, `0` errores.

---

## Estado de Remediación y Cierre QA (28/11/2026)

Todos los defectos `P0`–`P3` y los hallazgos posteriores de la prueba integral E2E en navegador integrado (`/browser`) quedaron remediados y verificados empíricamente:

- **P0 (`CatalogService.SaveProductAsync`):** Resuelto con `_context.Campaigns.FindAsync(product.CampaignId)` evitando inserción duplicada de `camp-c12-2026` en lotes masivos.
- **P1 (`Rendimiento / MySQL & Red`):** Añadido `[OutputCache(PolicyName = "PublicCatalog")]` en `GET /api/Catalog/products/{id}` para lecturas públicas, compresión `Brotli/Gzip` en `Program.cs` y ajuste de `Max Pool Size=100` / `GlobalPermitLimit=600` en `appsettings.json`.
- **P1/P2 (`Seguridad Anti-Bots y Anti-Spam`):** Implementado `BotFilterMiddleware.cs` (`403 Forbidden` a escáneres y mutaciones sin `User-Agent`), unificación de `company_website` en `JoinForm` / `api.ts` / `LeadProspect.cs` y bloqueo de dominios desechables en `LeadsController.cs`.
- **P1/P2 (`Validaciones Obligatorias y Anti-Duplicados`):** Implementados `ProductValidationHelper.cs` y `formValidators.ts` (`Price >= 100`, nombres válidos, URLs seguras, soporte para SKUs reales de 1 dígito `3, 7, 8`), respuesta `HTTP 409 Conflict` en duplicados de usuarios (`POST /api/Auth/users`) y de SKU manual (`POST /api/Catalog/products`), más indicadores `Nuevo` vs `Actualizará existente` en las vistas previas de Excel/CSV y Escáner PDF.
- **P1/P2/P3 (`UX Móvil, Páginas Dedicadas y Extracción Multi-Producto C12`):** Reemplazados modales de importación por vistas dedicadas (`/admin/catalogo/importar` y `/admin/usuarios/importar`), `BackgroundTasksDock` auto-colapsable sin colisiones, `ToastProvider` en esquina superior derecha, checkout WhatsApp dirigido al teléfono real de la consultora asignada (`ConsultantPhone`) y nuevo motor PDF de 2 pasadas (`pdfPageLayoutParser.ts` + `pdfSharedPriceResolver.ts`) que extrae **423 SKUs únicos** de las 148 páginas de `COL_2026_C12.pdf` con **`0` productos en `$0`**.
