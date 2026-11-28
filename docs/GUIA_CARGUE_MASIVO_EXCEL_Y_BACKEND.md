# 📊 Guía de Arquitectura e Implementación: Cargue Masivo por Excel (.xlsx) y Procesamiento en Backend

**Proyecto:** Yanbal Prestige — Plataforma de Gestión de Red  
**Autor:** Brayan Stid Cortés Lombana (`bscl`)  
**Fecha:** Noviembre de 2026  
**Tecnologías:** React 19, TypeScript, ExcelJS, .NET 10 Web API, Entity Framework Core, MySQL  

---

## 🧭 Resumen del Flujo

El sistema implementa una arquitectura híbrida de **Validación en Dos Tiempos** mediante el **Patrón DTO por Lotes (Batch DTO Pattern)**. El archivo `.xlsx` no se envía como binario ciego al backend; se genera con reglas de celda, se valida en memoria en el cliente y se transmite como payload estructurado y sanitizado.

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administradora / Directora
    participant Modal as UserImportModal.tsx
    participant XlsxEngine as userXlsx.ts (ExcelJS)
    participant Validator as userCsv.ts (Reglas & Fuzzy Match)
    participant Backend as .NET 10 Web API (EF Core & Auditoría)
    participant DB as Base de Datos MySQL

    Admin->>Modal: Clic en "Descargar Plantilla Excel (.xlsx)"
    Modal->>XlsxEngine: downloadUserExcelWorkbook(existingLeaders)
    XlsxEngine-->>Admin: Descarga plantilla .xlsx con DataValidation (Dropdowns)
    
    Admin->>Modal: Sube archivo .xlsx diligenciado
    Modal->>XlsxEngine: parseUserWorkbook(file)
    XlsxEngine->>Validator: parseUserCsv(cleanData, existingUsers)
    Validator-->>Modal: { validUsers: AppUser[], errors: string[] }
    Modal-->>Admin: Previsualización con Badges (Válidos vs Filas con Error)
    
    Admin->>Modal: Clic en "Confirmar Importación"
    Modal->>Backend: POST /api/admin/users/batch (List<UserCreateDto>)
    Backend->>Backend: Validación de unicidad (Emails y Cédulas)
    Backend->>DB: AddRangeAsync(users) & SaveChangesAsync()
    Backend->>DB: Inserción en auditoria_eventos ("IMPORTAR_LOTE_USUARIOS")
    Backend-->>Modal: 200 OK (Total importados)
```

---

## 1. Generación de la Plantilla Excel con Listas Desplegables en Celdas

Para blindar la entrada de datos contra errores tipográficos, se utiliza **ExcelJS** en el navegador para construir dinámicamente un archivo `.xlsx` con validaciones de lista desplegable (`DataValidation`).

### Archivo: `frontend/src/utils/userXlsx.ts`

```typescript
import ExcelJS from 'exceljs';
import type { AppUser } from '../types';

export const downloadUserExcelWorkbook = async (availableLeaders: AppUser[] = []) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Yanbal Prestige';
  workbook.created = new Date();

  // Hoja 1: Integrantes de la Red
  const sheet = workbook.addWorksheet('Integrantes de la Red', {
    views: [{ state: 'frozen', ySplit: 1 }] // Fila de cabecera congelada
  });

  // 1. Columnas y anchos
  sheet.columns = [
    { header: 'Nombre Completo *', width: 28 },
    { header: 'Correo Electrónico *', width: 34 },
    { header: 'Cédula / Documento *', width: 20 },
    { header: 'Teléfono / WhatsApp *', width: 22 },
    { header: 'Rol en la Red', width: 18 },
    { header: 'Zona / Ciudad', width: 24 },
    { header: 'Líder Asignado (opcional)', width: 30 }
  ];

  // 2. Estilos del encabezado oficial (Naranja Corporativo)
  const headerRow = sheet.getRow(1);
  headerRow.height = 32;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE85D36' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });

  // 3. Opciones dinámicas para el Dropdown de Líderes
  const leadersList = availableLeaders.filter(
    (u) => (u.role === 'LIDER_ZONA' || u.role === 'DIRECTORA') && u.active
  );
  const leaderDropdownOptions = [
    'Sin Líder Asignado',
    ...leadersList.map((l) => `${l.name} (${l.id})`)
  ];
  
  // Regla crítica de ExcelJS: Listas literales requieren comillas dobles internas escapadas
  const leaderFormulaString = `"${leaderDropdownOptions.slice(0, 15).join(',')}"`;

  // 4. Inyección de DataValidation de la fila 2 a la 500
  for (let r = 2; r <= 500; r++) {
    // Dropdown de Roles en la Red
    sheet.getCell(`E${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"CONSULTORA,LIDER_ZONA,ASISTENTE,DIRECTORA"'],
      showErrorMessage: true,
      errorTitle: 'Rol no válido',
      error: 'Selecciona una opción de la lista desplegable.'
    };

    // Dropdown de Líderes de Zona Reales
    sheet.getCell(`G${r}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [leaderFormulaString],
      showErrorMessage: true,
      errorTitle: 'Líder no válido',
      error: 'Selecciona un líder existente o escribe "Sin Líder Asignado".'
    };
  }

  // 5. Hoja 2: Directorio de Líderes Oficiales (Para consulta rápida)
  const leadersSheet = workbook.addWorksheet('Líderes Disponibles');
  leadersSheet.columns = [
    { header: 'ID del Líder', width: 16 },
    { header: 'Nombre Completo', width: 28 },
    { header: 'Zona / Territorio', width: 26 },
    { header: 'Correo Electrónico', width: 34 }
  ];
  leadersList.forEach((l) => {
    leadersSheet.addRow([l.id, l.name, l.zone || 'Zona General', l.email]);
  });

  // 6. Descarga directa en el navegador
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'plantilla_integrantes_yanbal_prestige.xlsx';
  a.click();
  URL.revokeObjectURL(url);
};
```

---

## 2. Lectura en Memoria y Parsing del Archivo Excel

Cuando el usuario selecciona o arrastra el archivo `.xlsx`, se lee como `ArrayBuffer` sin enviarlo todavía por la red:

```typescript
export const parseUserWorkbook = async (
  file: File,
  existingUsers: AppUser[] = []
): Promise<ParsedUserRow[]> => {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  
  // Carga del archivo desde el buffer en memoria del navegador
  await workbook.xlsx.load(await file.arrayBuffer());

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('El archivo Excel no contiene hojas de cálculo.');

  const lines: string[] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values: string[] = [];
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      // Limpia saltos de línea accidentales y espacios redundantes
      values[colNumber - 1] = (cell.text ?? '').replace(/[\r\n]+/g, ' ').trim();
    });
    // Serializa a formato tabular seguro
    lines.push(values.map((v) => `"${v.replace(/"/g, '""')}"`).join(','));
  });

  const csvText = lines.join('\n');
  return parseUserCsv(csvText, existingUsers);
};
```

---

## 3. Validación, Sanitización y Mapeo Difuso de Entidades

### Archivo: `frontend/src/utils/userCsv.ts`

```typescript
export function parseUserCsv(csvText: string, existingUsers: AppUser[] = []): ParsedUserRow[] {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return [];

  // Detección tolerante de encabezados (ignora tildes, mayúsculas y variaciones)
  const headers = parseCsvLine(lines[0]).map((h) =>
    h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
  );

  const idxNombre   = headers.findIndex((h) => h.includes('nombre') || h.includes('name'));
  const idxEmail    = headers.findIndex((h) => h.includes('email') || h.includes('correo'));
  const idxCedula   = headers.findIndex((h) => h.includes('cedula') || h.includes('documento'));
  const idxTelefono = headers.findIndex((h) => h.includes('telefono') || h.includes('celular'));
  const idxRol      = headers.findIndex((h) => h.includes('rol') || h.includes('cargo'));
  const idxZona     = headers.findIndex((h) => h.includes('zona') || h.includes('ciudad'));
  const idxLider    = headers.findIndex((h) => h.includes('lider') || h.includes('leader'));

  const parsedRows: ParsedUserRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length === 0 || cols.every((c) => !c)) continue;

    const nombre   = cols[idxNombre !== -1 ? idxNombre : 0] || '';
    const email    = cols[idxEmail !== -1 ? idxEmail : 1] || '';
    const cedula   = cols[idxCedula !== -1 ? idxCedula : 2] || '';
    const telefono = cols[idxTelefono !== -1 ? idxTelefono : 3] || '';
    const rolRaw   = cols[idxRol !== -1 ? idxRol : 4] || 'CONSULTORA';
    const zona     = cols[idxZona !== -1 ? idxZona : 5] || 'Zona General';
    const rawLider = cols[idxLider !== -1 ? idxLider : 6] || '';

    // Validaciones obligatorias por fila
    if (!nombre.trim()) {
      parsedRows.push({ rowNumber: i + 1, error: 'El nombre completo es obligatorio.' });
      continue;
    }
    if (!email.trim() || !email.includes('@')) {
      parsedRows.push({ rowNumber: i + 1, error: 'Correo electrónico inválido o ausente.' });
      continue;
    }

    // Normalización de roles contra mapa tipado
    const role: UserRole = VALID_ROLES[rolRaw.toLowerCase().trim()] || 'CONSULTORA';

    // Resolución inteligente de líderes (Extrae "(usr-3)" o busca coincidencia por nombre)
    let resolvedLeaderId: string | undefined = undefined;
    const cleanLiderInput = rawLider.trim();

    if (cleanLiderInput && !cleanLiderInput.toLowerCase().includes('sin lider')) {
      const idMatch = cleanLiderInput.match(/\((usr-[^)]+)\)/i);
      if (idMatch) {
        resolvedLeaderId = idMatch[1];
      } else {
        const norm = cleanLiderInput.toLowerCase();
        const candidate = existingUsers.find(
          (u) =>
            (u.role === 'LIDER_ZONA' || u.role === 'DIRECTORA') &&
            (u.name.toLowerCase().includes(norm) || norm.includes(u.name.toLowerCase()))
        );
        if (candidate) resolvedLeaderId = candidate.id;
      }
    }

    // Construcción del objeto limpio
    const user: AppUser = {
      id: `usr-${Date.now()}-${i}`,
      name: nombre.trim(),
      email: email.trim().toLowerCase(),
      documentId: cedula.trim(),
      phone: telefono.trim(),
      role,
      zone: zona.trim(),
      active: true,
      leaderId: resolvedLeaderId
    };

    parsedRows.push({ rowNumber: i + 1, user });
  }

  return parsedRows;
}
```

---

## 4. Previsualización y Control de Errores en la Vista

### Archivo: `frontend/src/components/admin/users/UserImportModal.tsx`

El modal calcula en tiempo real:
- `validUsers`: Cantidad de usuarios listos para ser dados de alta.
- `errorCount`: Cantidad de filas con inconsistencias.

Si hay filas defectuosas, la interfaz muestra un panel amarillo de advertencias indicando exactamente el número de fila y el motivo del fallo, permitiendo al usuario corregir el archivo antes de enviar o confirmar únicamente las filas válidas.

---

## 5. Procesamiento y Persistencia por Lotes en Backend (.NET 10 Web API)

### Archivo: `backend/YanbalPrestige.Api/Controllers/UsersController.cs`

```csharp
[HttpPost("users/batch")]
[Authorize(Roles = "DIRECTORA,SUPER_ADMIN")]
public async Task<IActionResult> ImportUsersBatch([FromBody] List<UserCreateDto> dtos)
{
    if (dtos == null || dtos.Count == 0)
        return BadRequest(new { message = "El lote de usuarios no contiene registros válidos." });

    // 1. Cargar en memoria índices de unicidad para evitar N+1 queries a la base de datos
    var existingEmails = await _context.Users
        .Select(u => u.Email.ToLower())
        .ToHashSetAsync();

    var existingDocs = await _context.Users
        .Select(u => u.DocumentId)
        .ToHashSetAsync();

    var usersToInsert = new List<User>();
    var errors = new List<string>();

    foreach (var dto in dtos)
    {
        // 2. Validación de integridad de negocio
        if (existingEmails.Contains(dto.Email.ToLower()))
        {
            errors.Add($"El correo {dto.Email} ya existe en el sistema.");
            continue;
        }

        if (existingDocs.Contains(dto.DocumentId))
        {
            errors.Add($"El documento {dto.DocumentId} ya está registrado.");
            continue;
        }

        // 3. Instanciación del modelo de dominio
        var user = new User
        {
            Id = $"usr-{Guid.NewGuid():N}",
            Name = dto.Name.Trim(),
            Email = dto.Email.Trim().ToLower(),
            DocumentId = dto.DocumentId.Trim(),
            Phone = dto.Phone.Trim(),
            Role = Enum.Parse<UserRole>(dto.Role),
            Zone = dto.Zone?.Trim() ?? "Zona General",
            LeaderId = dto.LeaderId,
            Active = true,
            CreatedAt = DateTime.UtcNow
        };

        usersToInsert.Add(user);
        existingEmails.Add(user.Email);
        existingDocs.Add(user.DocumentId);
    }

    // 4. Inserción atómica en bloque
    if (usersToInsert.Count > 0)
    {
        await _context.Users.AddRangeAsync(usersToInsert);
        await _context.SaveChangesAsync();

        // 5. Registro inmutable en auditoria_eventos
        await _audit.LogAsync(
            CurrentUserId,
            "IMPORTAR_LOTE_USUARIOS",
            "usuarios",
            null,
            new { 
                totalRecibidos = dtos.Count, 
                totalImportados = usersToInsert.Count, 
                ignoradosPorError = errors.Count 
            },
            HttpContext.Connection.RemoteIpAddress?.ToString()
        );
    }

    return Ok(new {
        totalImportados = usersToInsert.Count,
        errores = errors
    });
}
```

---

## 🎯 Conclusiones y Ventajas de Este Enfoque

1. **Eficiencia en Servidor:** Al procesar el `.xlsx` en el navegador del cliente mediante WebAssembly/JS, el servidor .NET 10 queda liberado de consumir memoria parseando binarios pesados de Excel o manejando streams Multipart/Form-Data complejos.
2. **Cero Dependencia de IDs Técnicos:** Los usuarios eligen nombres legibles de líderes y el sistema resuelve automáticamente las claves foráneas relacionales.
3. **Inmunidad a Fallos en Cascada:** Una fila con correo inválido no aborta el cargue de los demás 499 usuarios; se procesa de forma tolerante y selectiva.
4. **Trazabilidad Forense Completa:** Cada inserción colectiva queda firmada en la tabla `auditoria_eventos` con la identidad de la directora, IP y métricas del lote.

---

## 6. Cargue Masivo del Catálogo Oficial (27 Columnas C12 · Retrocompatible con 18)

El cargue masivo de productos comparte la misma arquitectura cliente → DTO hacia `POST /api/Catalog/products/batch`, definida en `frontend/src/utils/catalogXlsx.ts`, `frontend/src/utils/catalogCsv.ts`, `frontend/src/utils/catalogTemplate.ts` y la vista dedicada [`AdminCatalogImportView.tsx`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/views/admin/AdminCatalogImportView.tsx) (`CatalogExcelImportPanel.tsx`, pestaña `/admin/catalogo/importar?modo=excel`):

1. **Columnas base (1–10 / `A`–`J`):** `Código SKU *`, `Nombre del producto *`, `Imagen (URL o pegada)`, `Categoría` (`rostro`, `solar`, `perfumes`, `maquillaje`, `joyeria`, `cuidado`, `hombre`, `ninos`), `Precio venta (COP) *`, `Precio anterior (COP)`, `Descripción`, `Etiqueta / badge`, `Tip para la consultora`, `Pasos de uso (separar con |)`.
2. **Columnas de campaña, inventario, promociones y asesoría (11–18 / `K`–`R`):** `Campaña / Temporada` (`Permanente` o código como `C12`), `Stock disponible`, `Alerta stock mínimo` (default `3`), `Tipo promoción` (`ninguna`, `descuento`, `combo`, `dos_por_uno`, `con_obsequio`), `Nombre obsequio`, `SKU obsequio`, `Variantes (separar con |)` y `Preguntas asesoría (separar con |)`.
3. **Columnas comerciales C12, variantes SKU, condiciones y ficha técnica (19–27 / `S`–`AA`):**
   - `Línea / Marca interna` (`S`)
   - `Contenido neto` (`T`) y `Unidad medida` (`U`: `ml`, `g`, `unid`, etc.)
   - `Página cartilla` (`V`)
   - `P. Capitalización (privado COP)` (`W` — formato moneda COP; uso exclusivo del personal autenticado)
   - `Variantes con SKU (Label:SKU | ...)` (`X` — ej. `Talla 6:43846 | Talla 7:43847` o tonos)
   - `Condición / Combo requisito` (`Y` — p. ej. `SKU:2223 | Solo por comprar Perfume Di que Sí` o `ReqSKU=2223 | MinQty=3`)
   - `Advertencia clínica / edad` (`Z` — ej. `Bebés >3 meses` o `No aplicar en piel irritada`)
   - `Especificaciones categoría (Clave:Valor)` (`AA` — pares separados por `|`, ej. `Concentración:Parfum | Familia:Floral`)
4. **Retrocompatibilidad, seguridad y control anti-duplicados:** `parseCatalogWorkbook` y `parseCatalogCsv` aceptan plantillas previas de 18 columnas y plantillas nuevas de 27 columnas (`A1:AA1`), extraen imágenes incrustadas en la fila si la celda no trae URL y deduplican SKUs repetidos dentro del mismo archivo. En el formulario manual (`ProductForm.tsx` + `POST /api/Catalog/products`), se bloquea la sobrescritura accidental de un SKU ya registrado en otro producto (`HTTP 409 Conflict`), mientras que los cargues masivos (`POST /api/Catalog/products/batch`) realizan upsert idempotente por campaña y muestran explícitamente en la previsualización qué filas son `Nuevo` y cuáles `Actualizará existente` (con opción de omitir SKUs ya existentes en 1 clic). Además, `CatalogService.SaveProductAsync` resuelve `CampaignId` aceptando el `id` técnico (`camp-c12-2026`) o el código corto (`C12`), y los listados públicos nunca exponen `CapitalizationPrice`.

---

## 7. Páginas Dedicadas de Importación, Recortador Visual PDF y Persistencia `IndexedDB`

- **Buscador de Productos Relacionados (`RelatedProductsPicker.tsx`):** Reemplaza el selector plano por búsqueda multi-criterio (`SearchableSelect` sobre código SKU, nombre, línea interna y categoría) más sugerencias rápidas en un clic en `ProductPromoFields.tsx`.
- **Páginas Completas Dedicadas (Sin Modales Accidentales):**
  - `/admin/catalogo/importar` (`AdminCatalogImportView.tsx`): reúne en pantalla completa las pestañas **Escáner Cartilla PDF** (`PdfScannerPanel.tsx`) y **Plantilla Excel / CSV** (`CatalogExcelImportPanel.tsx`). Durante un escaneo activo no existe botón `X` de cierre; solo se permite salir explícitamente con **"Seguir en segundo plano"** (navegando al catálogo mientras corre en `BackgroundTasksDock`) o **"Detener escaneo"** (previa confirmación).
  - `/admin/usuarios/importar` (`AdminUsersImportView.tsx`): vista completa para carga masiva de integrantes con validación previa de correos ya registrados, duplicados dentro del archivo y bloqueo del rol `SUPER_ADMIN` (`userCsv.ts`), respaldada en backend por respuesta `HTTP 409 Conflict` (`AuthController.SaveUser`).
- **Detector Automático Cartilla vs Entrenos (`pdfDocumentDetector.ts`, `PdfValidationAlert.tsx`):** Inspecciona portadas y muestra de páginas al adjuntar cada archivo; bloquea el escaneo si detecta archivo repetido, PDF sin texto o **Entrenos subido en la casilla de Cartilla** (o Cartilla pública en Entrenos) y ofrece intercambio automático en 1 clic (`Intercambiar casillas 1 ↔ 2`). `parseEntrenosCapMap` tolera precios intermedios (`P. Catálogo: $ ... P. Capitalización: $`) y advierte si Entrenos devuelve `0` coincidencias.
- **Base de Página Completa + Recortador Visual Interactivo (`PdfPageCropperModal.tsx`, `canvasImageCrop.ts`):**
  1. **Etapa 1 (Layout Multi-SKU, Marcadores `#1..#20` y Pliegos Dobles):** `pdfPageLayoutParser.ts` y `pdfSharedPriceResolver.ts` junto a `pdfjs-dist` (activos locales `public/pdfjs/`) analizan el catálogo en 2 pasadas: separan columnas con varios `CÓD.` por fila, capturan SKUs de 1 dígito (`3, 7, 8`), expanden listas de letras (`A 43560 ... Z 43584`), detectan números señaladores sobre las fotos para pre-posicionar el recorte (`suggestedCropBox`), resuelven precios compartidos (`c/u` / `Oferta a $`) por sección numerada y por doble página enfrentada (`2k ↔ 2k+1`), y cruzan `P. Capitalización` desde Entrenos.
  2. **Etapa 2 (Página Completa Nítida Deduplicada + Recorte Guiado):** Renderiza cada página con productos una sola vez en `pagePreviews[pageNumber]` (WebP escala `1.15`). `PdfScanReviewTable.tsx` muestra el badge `#N` y el total `X refs/pág`; al abrir `PdfPageCropperModal.tsx`, el recuadro arranca en la `Zona sugerida` detectada alrededor del marcador numérico y permite ajustar con mouse/táctil o subir foto externa.
  3. **Etapa 3 (Persistencia Resistente a Cortes de Energía, Bloqueo Obligatorio y Lotes Idempotentes):** `taskDraftStorage.ts` guarda automáticamente en `IndexedDB` v2 (`zorvela_background_tasks_v1`) los **3 borradores** (`active_pdf_scan` + `pdf_page_previews` en `O(1)` por página con checkpoints cada `5` páginas, `active_catalog_excel` y `active_user_excel`). Antes de publicar, `pdfDraftValidator.ts` y `formValidators.ts` impiden enviar filas con nombres genéricos/inválidos, `Price < 100`, `OriginalPrice <= Price`, `CapitalizationPrice >= Price` o SKU duplicado, y en backend `ProductValidationHelper.cs` rechaza atómicamente cualquier lote inválido (`HTTP 400`).
- **Extracción Multimodal Opcional con IA y Caché MySQL (`AiCatalogExtractorService.cs`, Prompt `v2`):** Expone `GET /api/Catalog/pdf-ai-status` y `POST /api/Catalog/pdf-ai-extract` (`ContentManagers`). Soporta **Gemini (`gemini-2.5-flash`)**, **Anthropic Claude (`claude-haiku-4-5`)** u **OpenAI (`gpt-4o-mini`)** mediante `AI_CATALOG_PROVIDER`, `AI_CATALOG_API_KEY` y `AI_CATALOG_MODEL` en variables de entorno del servidor (nunca en frontend), instruye al modelo para contabilizar todos los marcadores numéricos (`1..13`), SKUs de 1 dígito y listas de variantes por página, almacena resultados por hash `SHA-256` en `pdf_ai_extraccion_cache`, ejecuta verificación cruzada determinística contra la capa de texto real del PDF y cae al motor local mejorado si no hay API Key configurada.
