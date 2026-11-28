import type {
  CatalogImportDraftState,
  PdfScanDraftState,
  UserImportDraftState,
} from '../types/tasks';

const DB_NAME = 'zorvela_background_tasks_v1';
const DB_VERSION = 2;
const STORE_DRAFTS = 'task_drafts';
const STORE_PAGES = 'pdf_page_previews';
const PDF_DRAFT_KEY = 'active_pdf_scan';
const CATALOG_EXCEL_DRAFT_KEY = 'active_catalog_excel';
const USER_EXCEL_DRAFT_KEY = 'active_user_excel';

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB no disponible'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        db.createObjectStore(STORE_DRAFTS);
      }
      if (!db.objectStoreNames.contains(STORE_PAGES)) {
        db.createObjectStore(STORE_PAGES);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Error abriendo IndexedDB'));
  });
}

async function putRecord<T>(store: string, key: IDBValidKey, value: T): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Modo privado o cuota llena: mantiene operación en memoria sin bloquear al usuario
  }
}

async function getRecord<T>(store: string, key: IDBValidKey): Promise<T | null> {
  try {
    const db = await openDraftDb();
    const result = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(store, 'readonly');
      const req = tx.objectStore(store).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

async function deleteRecord(store: string, key: IDBValidKey): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(store, 'readwrite');
      tx.objectStore(store).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignorar fallos de limpieza en almacenamiento local
  }
}

/** Guarda una sola página renderizada en O(1) sin re-serializar el resto de la cartilla. */
export const savePdfPagePreview = (pageNumber: number, dataUrl: string) =>
  putRecord(STORE_PAGES, pageNumber, dataUrl);

export async function clearPdfPagePreviews(): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PAGES, 'readwrite');
      tx.objectStore(STORE_PAGES).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignorar fallos
  }
}

export async function loadAllPdfPagePreviews(): Promise<Record<number, string>> {
  try {
    const db = await openDraftDb();
    const map: Record<number, string> = {};
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const req = tx.objectStore(STORE_PAGES).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          map[Number(cursor.key)] = String(cursor.value || '');
          cursor.continue();
        } else {
          resolve();
        }
      };
      req.onerror = () => reject(req.error);
    });
    db.close();
    return map;
  } catch {
    return {};
  }
}

/** Guarda solo el estado ligero del escáner PDF (sin re-clonar las páginas completas). */
export async function savePdfDraftSnapshot(state: PdfScanDraftState): Promise<void> {
  const { pagePreviews: _omit, summary, ...rest } = state;
  void _omit;
  const lightSummary = summary ? { ...summary, pagePreviews: {} } : null;
  await putRecord(STORE_DRAFTS, PDF_DRAFT_KEY, {
    ...rest,
    summary: lightSummary,
    pagePreviews: {},
  });
}

export async function loadPdfDraftSnapshot(): Promise<PdfScanDraftState | null> {
  const [saved, pages] = await Promise.all([
    getRecord<PdfScanDraftState>(STORE_DRAFTS, PDF_DRAFT_KEY),
    loadAllPdfPagePreviews(),
  ]);
  if (!saved) return null;
  return {
    ...saved,
    pagePreviews: Object.keys(pages).length > 0 ? pages : saved.pagePreviews || {},
  };
}

export async function clearPdfDraftSnapshot(): Promise<void> {
  await Promise.all([deleteRecord(STORE_DRAFTS, PDF_DRAFT_KEY), clearPdfPagePreviews()]);
}

/** Persistencia automática para importación masiva de catálogo Excel/CSV. */
export const saveCatalogExcelDraft = (state: CatalogImportDraftState) =>
  putRecord(STORE_DRAFTS, CATALOG_EXCEL_DRAFT_KEY, state);
export const loadCatalogExcelDraft = () =>
  getRecord<CatalogImportDraftState>(STORE_DRAFTS, CATALOG_EXCEL_DRAFT_KEY);
export const clearCatalogExcelDraft = () => deleteRecord(STORE_DRAFTS, CATALOG_EXCEL_DRAFT_KEY);

/** Persistencia automática para importación masiva de integrantes Excel/CSV. */
export const saveUserExcelDraft = (state: UserImportDraftState) =>
  putRecord(STORE_DRAFTS, USER_EXCEL_DRAFT_KEY, state);
export const loadUserExcelDraft = () =>
  getRecord<UserImportDraftState>(STORE_DRAFTS, USER_EXCEL_DRAFT_KEY);
export const clearUserExcelDraft = () => deleteRecord(STORE_DRAFTS, USER_EXCEL_DRAFT_KEY);
