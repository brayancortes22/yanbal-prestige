# MER y modelo de datos atómico en 3FN — Yanbal Prestige

> Documento de referencia del esquema `database/005_atomic_3nf_canonical.sql`.
> Motor: MySQL 8.0+ / InnoDB / `utf8mb4_unicode_ci`.

## 1. Diagrama entidad-relación

```mermaid
erDiagram
    CATEGORIAS_PRODUCTO ||--o{ PRODUCTOS : clasifica
    CAMPANAS ||--o{ PRODUCTOS : agrupa_temporada
    PRODUCTOS ||--o{ PRODUCTOS_RELACIONADOS : sugiere
    ZONAS_COBERTURA ||--o{ USUARIO_ZONAS_COBERTURA : delimita
    USUARIOS ||--o{ USUARIO_ZONAS_COBERTURA : cubre_sector
    ZONAS_COBERTURA ||--o{ PEDIDOS : ubica_entrega
    USUARIOS ||--o{ USUARIOS : "lidera equipo"
    USUARIOS ||--o{ CLIENTES_CONSULTORA : atiende
    USUARIOS ||--o{ PEDIDOS : vende
    USUARIOS ||--o{ PINES_RESTABLECIMIENTO : solicita
    USUARIOS ||--o{ NOTIFICACIONES_SISTEMA : recibe
    USUARIOS ||--o{ AUDITORIA_EVENTOS : ejecuta
    CLIENTES_CONSULTORA ||--o{ PEDIDOS : compra
    PEDIDOS ||--|{ PEDIDO_ITEMS : contiene
    PRODUCTOS ||--o{ PEDIDO_ITEMS : aparece_en
    PEDIDOS ||--o{ PAGOS_PEDIDO : recibe

    CATEGORIAS_PRODUCTO {
        varchar codigo PK
        varchar etiqueta UK
        int orden
        bool activa
    }
    CAMPANAS {
        varchar id PK
        varchar codigo UK
        varchar nombre
        datetime fecha_inicio
        datetime fecha_fin
        bool activa
        bool desactivar_al_vencer
    }
    PRODUCTOS {
        varchar id PK
        varchar codigo UK
        varchar nombre
        varchar categoria FK
        varchar campana_id FK
        decimal precio
        decimal precio_capitalizacion
        int stock
        bool es_permanente
        bool activo
    }
    PRODUCTOS_RELACIONADOS {
        varchar id PK
        varchar producto_id FK
        varchar relacionado_id FK
        varchar motivo
    }
    ZONAS_COBERTURA {
        varchar id PK
        varchar nombre UK
        varchar ciudad
        varchar departamento
        varchar tipo_zona "urbana, periferica, rural, municipio"
        varchar lider_responsable_id FK
        varchar whatsapp_respaldo
        varchar ultima_consultora_id
        bool activa
    }
    USUARIO_ZONAS_COBERTURA {
        varchar usuario_id PK_FK
        varchar zona_id PK_FK
        datetime creado_en
    }
    USUARIOS {
        varchar id PK
        varchar correo UK
        varchar telefono "WhatsApp >=10 dig en ventas"
        tinyint rol "1 Dir, 2 Cons, 3 Cli, 4 Lid, 5 Asis, 6 Dev"
        varchar lider_id FK
        bool activo
    }
    CLIENTES_CONSULTORA {
        varchar id PK
        varchar consultora_id FK
        varchar nombre_completo
        varchar telefono
        varchar tipo_piel
        text alergias
    }
    PEDIDOS {
        varchar id PK
        varchar numero_factura UK
        varchar cliente_id FK
        varchar consultora_id FK
        varchar zona_id FK
        varchar zona_cobertura
        decimal total
        varchar estado_pago
        varchar estado_entrega
        varchar idempotency_key UK
    }
    PEDIDO_ITEMS {
        varchar id PK
        varchar pedido_id FK
        varchar producto_id FK
        decimal precio_unitario
        int cantidad
        decimal subtotal
    }
    PAGOS_PEDIDO {
        varchar id PK
        varchar pedido_id FK
        decimal monto
        varchar metodo
        datetime fecha_pago
    }
    PINES_RESTABLECIMIENTO {
        varchar id PK
        varchar usuario_id FK
        varchar pin_codigo "hash PBKDF2"
        datetime expira_en
        bool usado
    }
    NOTIFICACIONES_SISTEMA {
        varchar id PK
        varchar usuario_id FK
        varchar rol_destino
        varchar tipo
        bool leida
    }
    AUDITORIA_EVENTOS {
        bigint id PK
        varchar actor_id
        varchar accion
        varchar entidad
        datetime creado_en
    }
    PDF_AI_EXTRACCION_CACHE {
        varchar page_hash PK
        varchar provider_model
        longtext response_json
    }
    CONFIGURACION_MANTENIMIENTO {
        int id PK
        bool activo
        varchar mensaje
    }
```

## 2. Por qué este modelo está en 3FN

### 2.1 Primera forma normal (1FN)

- Todas las columnas son atómicas: no hay listas separadas por comas ni
  arreglos empaquetados en celdas.
- `productos.modo_uso_json` guarda un documento JSON, pero **no se consulta
  por partes**: se usa como un atributo opaco de presentación. Si en el futuro
  se necesita filtrar por paso, se normaliza a `producto_pasos_uso`.
- Cada tabla tiene clave primaria declarada.

### 2.2 Segunda forma normal (2FN)

- Las claves primarias son simples (`VARCHAR(50)`), por lo que no existen
  dependencias parciales posibles en `pedido_items` ni en ninguna otra tabla.
- `pedido_items` identifica la línea con `id`, y protege la combinación
  natural con `UNIQUE (pedido_id, producto_id)` para impedir duplicados.

### 2.3 Tercera forma normal (3FN)

La corrección principal está en el catálogo:

| Antes (004) | Problema | Ahora (005) |
| :--- | :--- | :--- |
| `productos.categoria_label` repetido en cada producto | `categoria → categoria_label` es una dependencia transitiva (viola 3FN) | `categorias_producto(etiqueta)` + `productos.categoria` como FK |
| Roles como texto libre en `trabajadores.rol` | Valores inconsistentes (`DIRECTORA`, `directora`, `Admin`) | `usuarios.rol TINYINT` con `CHECK (rol IN (1,2,3))` |
| Estados sin restricción | Cualquier cadena entraba en `estado_pago` | `CHECK` con vocabulario cerrado |
| PIN en claro | Filtración = toma de cuenta | `pin_codigo` almacena hash PBKDF2 |

Dependencias funcionales resultantes:

```
codigo            → etiqueta, orden, activa        (categorias_producto)
id                → codigo, nombre, categoria, …    (productos)
correo            → id, password_hash, rol, …       (usuarios)
id                → pedido_id, producto_id, …       (pedido_items)
(pedido_id, producto_id) → id                       (clave candidata de pedido_items)
```

No queda ningún atributo no clave que dependa de otro atributo no clave.

### 2.4 Jerarquía de roles de la red

| Rol | Valor | Alcance | Vende | Equipo a cargo |
| :--- | :---: | :--- | :---: | :---: |
| Administradora / Directora | 1 | Toda la red, catálogo, CMS, usuarios y prospectos | Sí | Toda la red |
| Consultora / Vendedora | 2 | Su cartera y sus pedidos | Sí | No |
| Cliente | 3 | Catálogo y sus propios datos | Compra | No |
| Líder de zona | 4 | Su cartera + las consultoras de su `lider_id` | Sí | Sí |
| Asistente administrativa | 5 | Catálogo, CMS, anuncios, prospectos y ventas | No | No |
| Desarrollador (`Developer` / `SUPER_ADMIN`) | 6 | Control técnico total: auditoría, mantenimiento, respaldos, CRM, prospectos y catálogo (`SUPPORT_EMAIL` / `SUPPORT_PASSWORD`) | No | Toda la red |

Regla de negocio: el líder de zona **vende igual que una consultora** y lo único
adicional es que tiene trabajadoras a cargo. Por eso su `lider_id` es `NULL`
(no reporta a otro líder) y las consultoras sí pueden tener `lider_id`.
La restricción `chk_usuarios_lider_rol` impide asignar líder a un rol que no
sea consultora.

## 3. Excepciones documentadas (desnormalización intencional)

Una factura es un documento histórico. Si la clienta cambia de teléfono o la
consultora cambia de nombre, la factura **no debe cambiar**. Por eso se
conservan instantáneas:

| Campo | Motivo |
| :--- | :--- |
| `pedidos.cliente_nombre`, `cliente_telefono`, `cliente_ciudad`, `cliente_direccion` | Datos de contacto al momento de la venta |
| `pedidos.consultora_nombre` | Nombre de quien vendió en ese momento |
| `pedido_items.producto_sku`, `producto_nombre`, `precio_unitario` | Precio y nombre congelados (integridad tributaria) |

Estas columnas no son dependencias transitivas: son **atributos históricos**
del hecho "pedido", no del producto ni de la clienta actual.

## 4. Integridad que la base de datos garantiza

1. **Llaves foráneas** en todas las relaciones:
   - `productos.categoria → categorias_producto.codigo` (RESTRICT).
   - `clientes_consultora.consultora_id → usuarios.id` (RESTRICT).
   - `pedidos.cliente_id → clientes_consultora.id` (SET NULL, la factura sobrevive).
   - `pedidos.consultora_id → usuarios.id` (RESTRICT).
   - `pedido_items.pedido_id → pedidos.id` (CASCADE).
   - `pedido_items.producto_id → productos.id` (RESTRICT).
   - `pagos_pedido.pedido_id → pedidos.id` (CASCADE).
   - `pines_restablecimiento.usuario_id → usuarios.id` (CASCADE).
2. **Unicidad**: correo, código de producto, número de factura, clave de
   idempotencia y combinación pedido/producto.
3. **Dominios cerrados** con `CHECK`: rol, estados, origen, modalidad,
   cantidades (1–99) y montos positivos.
4. **Atomicidad de totales** con triggers:
   - `trg_items_subtotal_bi/bu` recalcula `subtotal = precio × cantidad`.
   - `trg_items_total_ai/au/ad` recalcula `pedidos.total` tras cada cambio.
   Así el total nunca puede diferir de la suma de sus líneas, incluso si un
   script externo intenta escribirlo a mano.

## 5. Correspondencia con el backend (EF Core)

| Entidad C# | Tabla | Nota |
| :--- | :--- | :--- |
| `Product` | `productos` | `CategoryLabel` es `[NotMapped]`, se resuelve con `Include(CategoryRef)` |
| `ProductCategory` | `categorias_producto` | Nueva entidad de la normalización |
| `User` | `usuarios` | `rol` entero (enum `UserRole`) |
| `ConsultantClient` | `clientes_consultora` | Cartera por consultora |
| `PasswordResetPin` | `pines_restablecimiento` | `pin_codigo` = hash PBKDF2 |
| `Order` | `pedidos` | Totales derivados por trigger y por el servicio |
| `OrderItem` | `pedido_items` | Snapshots históricos de SKU/nombre/precio |
| `LeadProspect` | `prospectos_unete` | Honeypot y Habeas Data |
| `Tip` | `cms_tips` | — |
| `HeroSlide` | `cms_hero_slides` | — |
| `DigitalCatalog` | `cms_catalogo_digital` | — |
| `VideoTip` | `cms_video_tips` | — |
| `EventItem` | `eventos` | `modalidad` 1/2 |

`pagos_pedido` y `auditoria_eventos` son extensiones preparadas para la
siguiente fase; el backend puede adoptarlas sin romper el esquema actual.

## 6. Cómo aplicar el esquema

```powershell
# Requiere el cliente mysql y credenciales con permiso de creación
mysql -u root -p < database/005_atomic_3nf_canonical.sql
```

Si la base ya existe creada por `EnsureCreated()` (con `categoria_label`),
hay dos rutas:

1. **Recomendada (entorno nuevo):** crear la base vacía y ejecutar 005 antes
   de arrancar la API; `DbInitializer` siembra usuarios, categorías y productos.
2. **Base existente:** migrar con un script `ALTER` controlado:
   ```sql
   INSERT INTO categorias_producto (codigo, etiqueta)
   SELECT DISTINCT categoria, categoria_label FROM productos;

   ALTER TABLE productos
     ADD CONSTRAINT fk_productos_categoria
     FOREIGN KEY (categoria) REFERENCES categorias_producto(codigo);

   ALTER TABLE productos DROP COLUMN categoria_label;
   ```
   (Hacer respaldo antes; `EnsureCreated` no aplica migraciones automáticas.)

## 7. Checklist de validación del modelo

- [x] Cada tabla tiene PK.
- [x] No hay grupos repetidos (1FN).
- [x] No hay dependencias parciales (2FN).
- [x] No hay dependencias transitivas (3FN), salvo snapshots históricos documentados.
- [x] Toda relación N:M está resuelta con tabla intermedia (`pedido_items`).
- [x] Llaves foráneas con política de borrado explícita.
- [x] Dominios cerrados con `CHECK`.
- [x] Totales derivados y protegidos por trigger.
- [x] PIN y contraseñas almacenados con hash.
- [x] Índices en columnas de búsqueda y filtro (correo, fecha, estado, consultora).

## 8. Extensiones 006 y 007 (Rol Developer, Campañas, Zonas, Promociones y Alertas)

Migraciones acumulativas aplicadas en `database/006_support_developer_role.sql`, `database/007_campaigns_zones_promos_alerts.sql` y automatizadas en arranque por `backend/YanbalPrestige.Api/Data/SchemaMigrator.cs`:

- **Rol 6 (`Developer` / `SUPER_ADMIN`):** ampliación de `chk_usuarios_rol CHECK (rol IN (1, 2, 3, 4, 5, 6))`. Solo se aprovisiona desde `SUPPORT_EMAIL` / `SUPPORT_PASSWORD` (`DbInitializer.SeedSupportAccountAsync`), bloqueando su creación o edición vía API.
- **Nuevas tablas 3NF (`007`):**
  - `campanas`: `id`, `codigo` (`uk_campanas_codigo`), `nombre`, `descripcion`, `fecha_inicio`, `fecha_fin`, `activa`, `desactivar_al_vencer`, `creado_en`, `actualizado_en`.
  - `zonas_cobertura`: `id`, `nombre` (`uk_zonas_nombre`), `ciudad`, `departamento`, `activa`, `ultima_consultora_id`, `orden`.
  - `productos_relacionados`: `id`, `producto_id` (`FK -> productos.id ON DELETE CASCADE`), `relacionado_id` (`FK -> productos.id ON DELETE CASCADE`), `motivo`, `orden`, `UNIQUE (producto_id, relacionado_id)`.
  - `notificaciones_sistema`: `id`, `usuario_id`, `rol_destino`, `tipo`, `titulo`, `mensaje`, `referencia_id`, `ruta_destino`, `leida`, `creado_en`.
- **Columnas aditivas aplicadas por `SchemaMigrator`:**
  - `productos`: `campana_id`, `es_permanente`, `stock`, `stock_minimo`, `tipo_promocion`, `regalo_nombre`, `regalo_sku`, `variantes_json`, `preguntas_asesoria_json`, además de las 8 columnas de ficha técnica C12: `linea_marca`, `contenido_neto`, `unidad_medida`, `pagina_cartilla`, `precio_capitalizacion`, `condicion_compra_json`, `variantes_sku_json`, `ficha_categoria_json`.
  - `clientes_consultora`: `alergias`, `preferencia_maquillaje`, `subtono_piel`, `tipo_cabello`, `talla_anillo` (además de preferencias de fragancia y joyería en la entidad EF).
  - `pedidos`: `zona_cobertura`, `constancia_promos_json` (y notas ampliadas a `3000` caracteres; auditoría `CONSTANCIA_PROMO_ORDEN` en `auditoria_eventos`).

### 8.1 Privacidad Comercial (Capitalización y Escalas C12)

- `productos.precio_capitalizacion` almacena el valor base privado para cálculo interno de ganancia de consultoras/líderes (`25% / 30% / 35%`, `Ganamás`, `Vende y Gana`).
- `CatalogService.ToDto(..., includePrivateMargins)` anula explícitamente `CapitalizationPrice` en todos los endpoints públicos o de rol `Client`, exponiéndolo únicamente mediante `GET /api/Catalog/products/staff` (protegido con `AuthRoles.SalesTeam`) y en `GET /api/Catalog/products/{id}` para usuarios autenticados del equipo de ventas.

### 8.2 Ventana de Mantenimiento, Auditoría Enriquecida y Telemetría de Usuarios

- `configuracion_mantenimiento` (fila única `id = 1`): almacena estado global de cierre (`activo`, `mensaje`, `retorno_estimado`, `actualizado_por_*`, `actualizado_en`). Solo el rol `Developer` (`SUPER_ADMIN`) puede activar/desactivar mediante `PUT /api/Maintenance/toggle`; `MaintenanceModeMiddleware` bloquea con `HTTP 503` el resto de usuarios mientras el desarrollador conserva acceso completo.
- `auditoria_eventos` + `AuditService`: resuelve `actor_id` contra `usuarios` entregando `actorName`, `actorEmail` y `actorRole` ("Quién").
- `registro_actividad_usuarios`: almacena navegación, descargas Excel/CSV, comprobantes/facturas, publicaciones y errores JS/API bajo minimización de datos (Ley 1581, sin contraseñas ni tokens JWT), con rate limiting (`TelemetryLimiter`) y purga automática de registros mayores a `30` días en `DatabaseBackupWorker`.

### 8.3 Caché de Extracción PDF con IA y Garantía de Unicidad SKU (`pdf_ai_extraccion_cache` / `uk_productos_codigo`)

- `pdf_ai_extraccion_cache`: almacena el resultado estructurado por página (`hash_pagina` `VARCHAR(64) PK`, `proveedor`, `modelo`, `numero_pagina`, `respuesta_json`, `creado_en`) para no volver a consumir cuota de proveedores LLM (`Gemini`, `Anthropic`, `OpenAI`) al re-escanear páginas idénticas.
- `productos.codigo` (`uk_productos_codigo`): clave candidata única para códigos SKU desde `1` hasta `50` caracteres (soportando SKUs Yanbal de 1 dígito como `3, 7, 8`). En escritura manual (`POST /api/Catalog/products`), `CatalogController` protege contra sobrescrituras accidentales devolviendo `HTTP 409 Conflict` si el SKU pertenece a otro `id`; en cargues masivos (`POST /api/Catalog/products/batch`), `CatalogService.SaveProductAsync` ejecuta upsert idempotente por `Code`.

### 8.4 Aislamiento Geográfico Estricto de Sectores y WhatsApp (`usuario_zonas_cobertura` · Migración `008`)

- **Problema eliminado:** Comparar `usuarios.zona` por texto libre (`Contains("Neiva")`) o caer al listado global de consultoras podía cruzar pedidos urbanos (ej. `Neiva - Sur`) con corregimientos periféricos/rurales del mismo municipio (`Corregimiento El Caguán`).
- **Solución relacional 3NF (`database/008_strict_zone_whatsapp_routing.sql` + `SchemaMigrator.cs`):**
  - `usuario_zonas_cobertura (usuario_id PK/FK, zona_id PK/FK, creado_en)`: vincula cada consultora o líder únicamente a los sectores exactos que realmente atiende.
  - `zonas_cobertura` incorpora `tipo_zona` (`urbana | periferica | rural | municipio`), `lider_responsable_id` y `whatsapp_respaldo`; `pedidos` incorpora `zona_id`.
  - `ZoneOrderAssignmentHelper` exige número de WhatsApp válido (`>= 10` dígitos), respeta enlaces personales `?asesora=`, rota *Round-Robin* exclusivamente dentro del `zona_id` exacto y, si el sector tiene `0` asesoras activas, escala a la Líder responsable del sector o a la Directora Central (nunca a trabajadoras de otras zonas).
