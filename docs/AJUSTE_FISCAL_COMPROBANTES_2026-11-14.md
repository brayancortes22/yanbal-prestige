# ⚖️ Ajuste Legal y Fiscal en Comprobantes de Venta (DIAN Colombia)

**Fecha:** 14 de Noviembre de 2026  
**Responsable:** Brayan Stid Cortés Lombana (`bscl`)  

---

## 1. Contexto y Riesgo Resuelto
En el sistema de gestión comercial y catálogo, los resúmenes de pedido se titulaban previamente como *"Factura de Venta"* o *"Factura Oficial"*. Bajo la normativa tributaria de la **DIAN** (Colombia), denominar factura oficial a un comprobante interno carente de resolución de facturación electrónica (FEV), CUFE y firma digital genera riesgo de confusión legal y fiscal si una persona intenta presentarlo como soporte para deducciones o **declaración de renta**.

## 2. Solución Implementada
Se centralizaron las leyendas fiscales bajo el principio de cero hardcoding (**Regla 6**) y se actualizaron todos los puntos de exposición visual y textual:

1. [`frontend/src/data/fiscalDisclaimer.ts`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/data/fiscalDisclaimer.ts):
   - `FISCAL_DOCUMENT_TITLE`: `"Comprobante Interno de Venta"`
   - `FISCAL_DOCUMENT_SUBTITLE`: `"Documento no oficial ante la DIAN · No válido para declaración de renta"`
   - `FISCAL_DOCUMENT_NOTICE`: Aviso explícito de que es un registro administrativo interno sin validez como soporte contable para declaración de renta, impuestos o deducciones.
2. [`frontend/src/components/sales/InvoiceModal.tsx`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/components/sales/InvoiceModal.tsx):
   - Renombrado del encabezado y botón PDF (`Comprobante PDF`).
   - Adición de alerta visual de advertencia tributaria debajo del cuadro de totales.
   - Actualización de las plantillas de mensaje para **WhatsApp** y **Correo electrónico** con la nota aclaratoria.
3. [`frontend/src/utils/invoiceDocument.ts`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/utils/invoiceDocument.ts):
   - Documento HTML/A4 imprimible renombrado a `COMPROBANTE INTERNO DE VENTA` con recuadro destacado `.fiscal-notice`.
4. [`frontend/src/components/cart/OrderCheckoutModal.tsx`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/components/cart/OrderCheckoutModal.tsx) y [`frontend/src/views/consultant/ConsultantSalesView.tsx`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/views/consultant/ConsultantSalesView.tsx):
   - Unificación terminológica de "factura oficial" a "comprobante interno / de pedido".
5. [`frontend/src/data/legalData.ts`](file:///c:/Users/NITRO%20ACER/Desktop/proyectos%20con%20ia/yanbal-prestige/frontend/src/data/legalData.ts):
   - Actualización de la sección 3 de Términos y Condiciones precisando el alcance fiscal.

## 3. Verificación
- Compilación estricta (`npx tsc -b && npm run build`): 0 errores.
