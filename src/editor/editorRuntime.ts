import { PREMIUM_LIMITS, currentLimits } from '../premium/limits';

/**
 * Browser runtime helpers for the PDF editor: file checks, pdf.js options,
 * self-hosted OCR, and local crash recovery (IndexedDB).
 */

export type OcrLanguage = 'eng' | 'hin' | 'tel' | 'tam' | 'kan' | 'mal' | 'mar' | 'ben';

export const OCR_LANGUAGE_OPTIONS: Array<{ value: OcrLanguage; label: string }> = [
  { value: 'eng', label: 'English' },
  { value: 'hin', label: 'Hindi (हिन्दी)' },
  { value: 'tel', label: 'Telugu (తెలుగు)' },
  { value: 'tam', label: 'Tamil (தமிழ்)' },
  { value: 'kan', label: 'Kannada (ಕನ್ನಡ)' },
  { value: 'mal', label: 'Malayalam (മലയാളം)' },
  { value: 'mar', label: 'Marathi (मराठी)' },
  { value: 'ben', label: 'Bengali (বাংলা)' },
];

/** Unicode block that each OCR language writes in (English handled separately). */
export const OCR_SCRIPT_RANGES: Record<Exclude<OcrLanguage, 'eng'>, RegExp> = {
  hin: /^[ऀ-ॿ]+$/u,
  mar: /^[ऀ-ॿ]+$/u,
  ben: /^[ঀ-৿]+$/u,
  tel: /^[ఀ-౿]+$/u,
  tam: /^[஀-௿]+$/u,
  kan: /^[ಀ-೿]+$/u,
  mal: /^[ഀ-ൿ]+$/u,
};

/** Edit PDF keeps the whole document in memory, so its limit is lower than other tools'. */
export const editorMaxFileMb = () => currentLimits().editorMaxMb;

/** Basic checks before the PDF is parsed. Returns an error message or "". */
export async function validatePdfFile(file: File, maxMb = editorMaxFileMb()): Promise<string> {
  if (!file || file.size === 0) return 'This file is empty. Choose another PDF.';
  if (file.size > maxMb * 1024 * 1024) {
    return maxMb < PREMIUM_LIMITS.editorMaxMb
      ? `This PDF is larger than ${maxMb} MB. Compress it first, or get Premium to edit files up to ${PREMIUM_LIMITS.editorMaxMb} MB.`
      : `This PDF is larger than ${maxMb} MB. Compress it first, then edit it.`;
  }
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  let text = '';
  for (const byte of head) text += String.fromCharCode(byte);
  if (!text.includes('%PDF-')) return 'This file is not a PDF. Choose a .pdf file.';
  return '';
}

/** pdf.js options: self-hosted fonts, CMaps and image decoders (no CDN). */
export function pdfDocumentOptions(data: Uint8Array) {
  return {
    data,
    useSystemFonts: false,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    wasmUrl: '/pdfjs/wasm/',
    isEvalSupported: false,
    // keeps each font's real name (e.g. "Calibri-Bold") so edits can match it
    fontExtraProperties: true,
  };
}

/** Create a Tesseract worker that loads everything from this site (/ocr). */
export async function createLocalOcrWorker(language: OcrLanguage, logger: (message: { status?: string; progress?: number }) => void) {
  const { createWorker, OEM } = await import('tesseract.js');
  const origin = window.location.origin;
  return createWorker(language, OEM.LSTM_ONLY, {
    workerPath: `${origin}/ocr/worker.min.js`,
    corePath: `${origin}/ocr/core`,
    langPath: `${origin}/ocr/lang`,
    workerBlobURL: false,
    cacheMethod: 'write',
    gzip: true,
    logger,
    errorHandler: (error: unknown) => console.error('[AJN PDF] OCR worker error', error),
  });
}

/* ------------------------------------------------------------------ */
/* Local recovery                                                      */
/* ------------------------------------------------------------------ */

export interface RestoreRecord<TObject = unknown, TPage = unknown> {
  fileBlob: Blob;
  fileName: string;
  fileLastModified: number;
  objects: TObject[];
  pages: TPage[];
  savedAt: number;
  schemaVersion?: number;
}

const DB_NAME = 'ajn-pdf-editor-v5';
const STORE_NAME = 'sessions';
const STORE_KEY = 'active';

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Local recovery storage is unavailable.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    const timer = window.setTimeout(() => reject(new Error('Local recovery storage is unavailable.')), 3000);
    request.onblocked = () => {
      window.clearTimeout(timer);
      reject(new Error('Close another editor tab to enable local recovery.'));
    };
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => {
      window.clearTimeout(timer);
      resolve(request.result);
    };
    request.onerror = () => {
      window.clearTimeout(timer);
      reject(request.error);
    };
  });

export async function saveRestoreRecord(record: RestoreRecord): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record, STORE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadRestoreRecord(): Promise<RestoreRecord | undefined> {
  const db = await openDb();
  const record = await new Promise<RestoreRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(STORE_KEY);
    request.onsuccess = () => resolve(request.result as RestoreRecord | undefined);
    request.onerror = () => reject(request.error);
  });
  db.close();
  if (
    !record ||
    !(record.fileBlob instanceof Blob) ||
    typeof record.fileName !== 'string' ||
    !Number.isFinite(record.savedAt) ||
    !Array.isArray(record.objects) ||
    !Array.isArray(record.pages)
  )
    return undefined;
  return record;
}

export async function clearRestoreRecord(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(STORE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
