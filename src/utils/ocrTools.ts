/**
 * OCR (text recognition) in the browser with Tesseract, self-hosted under /ocr.
 *
 * Output keeps every original page exactly as it was and lays an invisible,
 * selectable text layer on top, so the PDF becomes searchable and copyable.
 */
import type { Worker } from 'tesseract.js';
import { AppError, classifyError, getPdfJs, getPdfLib, throwIfAborted } from './pdfEngine';
import { displayToPdf, normalizeRotation, type ProgressFn } from './pdfTools';

export const OCR_LANGUAGES = [
  { id: 'eng', label: 'English' },
  { id: 'hin', label: 'Hindi (हिन्दी)' },
  { id: 'tel', label: 'Telugu (తెలుగు)' },
  { id: 'tam', label: 'Tamil (தமிழ்)' },
  { id: 'kan', label: 'Kannada (ಕನ್ನಡ)' },
  { id: 'mar', label: 'Marathi (मराठी)' },
  { id: 'ben', label: 'Bengali (বাংলা)' },
] as const;

export type OcrLang = (typeof OCR_LANGUAGES)[number]['id'];

export const OCR_MAX_PAGES = 60;
/** Render scale for recognition: ~216 DPI, a good balance of accuracy and speed. */
const RENDER_SCALE = 3;
const OCR_DPI = 72 * RENDER_SCALE;

export interface OcrResult {
  pdf: Uint8Array;
  text: string;
  pages: number;
  /** Average recognition confidence 0–100. */
  confidence: number;
}

async function createOcrWorker(langs: OcrLang[], onStatus: (pct: number, label: string) => void): Promise<Worker> {
  const { createWorker, OEM } = await import('tesseract.js');
  const origin = window.location.origin;
  return createWorker(langs.join('+'), OEM.LSTM_ONLY, {
    workerPath: `${origin}/ocr/worker.min.js`,
    corePath: `${origin}/ocr/core`,
    langPath: `${origin}/ocr/lang`,
    gzip: true,
    workerBlobURL: false,
    cacheMethod: 'write',
    logger: (m: { status: string; progress: number }) => {
      if (m.status.includes('loading') || m.status.includes('initializing')) {
        onStatus(Math.round(m.progress * 100), 'Loading the text recognition engine (first time only)...');
      }
    },
  });
}

async function canvasFromPdfPage(page: import('pdfjs-dist').PDFPageProxy): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale: RENDER_SCALE });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context init failed.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return canvas;
}

/**
 * Recognise text in a PDF (or images already turned into a PDF) and return a
 * searchable copy plus the plain text.
 */
export async function ocrPdf(
  file: File,
  langs: OcrLang[],
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<OcrResult> {
  if (langs.length === 0) throw new AppError('BUILD_OUTPUT', 'UNKNOWN', 'Choose at least one language.');
  let worker: Worker | null = null;
  const onAbort = () => void worker?.terminate();
  signal?.addEventListener('abort', onAbort);
  try {
    onProgress(2, 'Opening your PDF...');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const pdfjs = await getPdfJs();
    const src = await pdfjs.getDocument({ data: bytes.slice() }).promise;
    const { PDFDocument, degrees } = await getPdfLib();
    let out: import('pdf-lib').PDFDocument;
    try {
      out = await PDFDocument.load(bytes);
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('encrypt')) {
        throw new AppError('PARSE_PDF', 'PASSWORD', 'This PDF is password protected. Unlock it first with Unlock PDF.', err);
      }
      throw err;
    }
    const total = Math.min(src.numPages, OCR_MAX_PAGES);
    if (src.numPages > OCR_MAX_PAGES) {
      throw new AppError(
        'VALIDATE',
        'TOO_LARGE',
        `This PDF has ${src.numPages} pages. OCR handles up to ${OCR_MAX_PAGES} pages at a time; split it first with Split PDF.`
      );
    }

    worker = await createOcrWorker(langs, (pct, label) => onProgress(Math.min(12, 3 + Math.round(pct * 0.09)), label));
    await worker.setParameters({ user_defined_dpi: String(OCR_DPI), preserve_interword_spaces: '1' });
    throwIfAborted(signal);

    const outPages = out.getPages();
    const texts: string[] = [];
    let confSum = 0;
    for (let i = 0; i < total; i++) {
      throwIfAborted(signal);
      const base = 12 + Math.round((i / total) * 82);
      onProgress(base, `Reading text on page ${i + 1} of ${total}...`);
      const page = await src.getPage(i + 1);
      const canvas = await canvasFromPdfPage(page);
      const { data } = await worker.recognize(canvas, { pdfTextOnly: true, pdfTitle: file.name }, { text: true, pdf: true });
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
      texts.push((data.text || '').trim());
      confSum += data.confidence || 0;

      if (data.pdf && (data.text || '').trim()) {
        const layerDoc = await PDFDocument.load(new Uint8Array(data.pdf));
        const [layer] = await out.embedPdf(layerDoc, [0]);
        const target = outPages[i];
        const box = target.getCropBox();
        const g = { x0: box.x, y0: box.y, width: box.width, height: box.height, rotation: normalizeRotation(target.getRotation().angle) };
        const swap = g.rotation === 90 || g.rotation === 270;
        const dispW = swap ? g.height : g.width;
        const dispH = swap ? g.width : g.height;
        // The text layer was made from the page as displayed; place it the same way.
        const origin = displayToPdf(g, 0, dispH);
        target.drawPage(layer, { x: origin.x, y: origin.y, width: dispW, height: dispH, rotate: degrees(g.rotation) });
      }
    }

    onProgress(96, 'Saving your searchable PDF...');
    out.setProducer('AJN PDF (OCR)');
    const pdf = await out.save();
    await src.cleanup().catch(() => undefined);
    await src.loadingTask.destroy().catch(() => undefined);
    onProgress(100, 'Complete');
    return {
      pdf,
      text: texts.map((t, i) => `--- Page ${i + 1} ---\n${t}`).join('\n\n'),
      pages: total,
      confidence: total ? Math.round(confSum / total) : 0,
    };
  } catch (err) {
    throw classifyError('ocrPdf', 'BUILD_OUTPUT', err);
  } finally {
    signal?.removeEventListener('abort', onAbort);
    await worker?.terminate().catch(() => undefined);
  }
}
