/**
 * Leyendas legales y fiscales centralizadas para comprobantes internos de venta.
 * Evita inconsistencias tributarias ante la DIAN (Colombia) y garantiza que los
 * documentos de seguimiento interno no se confundan con Facturación Electrónica.
 */
import { BRAND_CONFIG } from './brandConfig';

export const FISCAL_DOCUMENT_TITLE = 'Comprobante Interno de Venta';

export const FISCAL_DOCUMENT_SUBTITLE =
  'Documento no oficial ante la DIAN · No válido para declaración de renta';

export const FISCAL_DOCUMENT_NOTICE =
  `DOCUMENTO NO OFICIAL ANTE LA DIAN: Este comprobante es únicamente un registro administrativo y de seguimiento interno de ${BRAND_CONFIG.name}. No constituye una Factura Electrónica de Venta y NO es válido como soporte contable para declaración de renta, impuestos ni deducciones fiscales.`;
