/**
 * Browser-only PDF page operations and overlay editing for AJN PDF.
 *
 * Coordinate model used by every editing tool in this file:
 *   "display points" = the page exactly as a person sees it (after the page's
 *   /Rotate is applied), origin top-left, y pointing down, 1 unit = 1 PDF point.
 * `displayToPdf` converts those into PDF user space for pdf-lib, so edits land
 * in the right place on rotated and cropped pages too.
 */
import type { PDFDocument, PDFFont, PDFPage } from 'pdf-lib';
import { AppError, classifyError, getPdfJs, getPdfLib, throwIfAborted, validatePdfFile, yieldToMain } from './pdfEngine';

export type ProgressFn = (percent: number, label: string) => void;

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

export interface PageGeometry {
  /** Crop box origin and size in PDF user space (unrotated). */
  x0: number;
  y0: number;
  width: number;
  height: number;
  /** Normalized /Rotate value: 0, 90, 180 or 270. */
  rotation: number;
}

export function normalizeRotation(value: number): number {
  return ((Math.round(value / 90) * 90) % 360 + 360) % 360;
}

/** Size of the page as displayed (after rotation), in points. */
export function displaySize(g: PageGeometry): { width: number; height: number } {
  return g.rotation === 90 || g.rotation === 270
    ? { width: g.height, height: g.width }
    : { width: g.width, height: g.height };
}

/** Map a display-space point (top-left origin) to PDF user space. */
export function displayToPdf(g: PageGeometry, dx: number, dy: number): { x: number; y: number } {
  switch (g.rotation) {
    case 90:
      return { x: g.x0 + dy, y: g.y0 + dx };
    case 180:
      return { x: g.x0 + g.width - dx, y: g.y0 + dy };
    case 270:
      return { x: g.x0 + g.width - dy, y: g.y0 + g.height - dx };
    default:
      return { x: g.x0 + dx, y: g.y0 + g.height - dy };
  }
}

function geometryOf(page: PDFPage): PageGeometry {
  const box = page.getCropBox();
  return {
    x0: box.x,
    y0: box.y,
    width: box.width,
    height: box.height,
    rotation: normalizeRotation(page.getRotation().angle),
  };
}

/* ------------------------------------------------------------------ */
/* Loading                                                             */
/* ------------------------------------------------------------------ */

async function loadEditablePdf(file: File): Promise<PDFDocument> {
  await validatePdfFile(file);
  const { PDFDocument } = await getPdfLib();
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return await PDFDocument.load(bytes);
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('encrypt') || msg.includes('password')) {
      throw new AppError(
        'PARSE_PDF',
        'PASSWORD',
        'This PDF is password protected. Please unlock it first and try again.',
        err
      );
    }
    throw err;
  }
}

export interface EditorPage {
  index: number;
  /** Display size in points. */
  width: number;
  height: number;
  /** Rendered JPEG of the page for on-screen editing. */
  dataUrl: string;
}

/**
 * Render every page (up to maxPages) for on-screen editing, streaming each
 * page as soon as it is ready so large files feel responsive.
 */
export async function renderEditorPages(
  file: File,
  targetWidthPx: number,
  onPage: (page: EditorPage, total: number) => void,
  signal?: AbortSignal,
  maxPages = 300
): Promise<number> {
  const pdfjs = await getPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  try {
    const total = Math.min(doc.numPages, maxPages);
    for (let i = 1; i <= total; i++) {
      throwIfAborted(signal);
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(4096 / Math.max(base.width, base.height), targetWidthPx / base.width);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context init failed.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      onPage(
        { index: i - 1, width: base.width, height: base.height, dataUrl: canvas.toDataURL('image/jpeg', 0.85) },
        doc.numPages
      );
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
      if (i % 2 === 0) await yieldToMain();
    }
    return doc.numPages;
  } finally {
    await doc.cleanup().catch(() => undefined);
    await doc.loadingTask.destroy().catch(() => undefined);
  }
}

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const n = parseInt(full.slice(0, 6), 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}

/** True when a standard PDF font (WinAnsi) can encode every character. */
function canUseStandardFont(font: PDFFont, text: string): boolean {
  try {
    font.encodeText(text);
    font.widthOfTextAtSize(text, 12);
    return true;
  } catch {
    return false;
  }
}

export const EDITOR_FONT_STACK =
  'Helvetica, Arial, "Noto Sans", "Noto Sans Devanagari", "Noto Sans Telugu", "Noto Sans Tamil", "Nirmala UI", sans-serif';

/**
 * Rasterize text with the browser's fonts. Used for scripts the 14 standard
 * PDF fonts cannot encode (Hindi, Telugu, Tamil, emoji...), so they still
 * export exactly as they look in the editor.
 */
export async function textToPngBytes(
  lines: string[],
  opts: { fontSize: number; color: string; bold: boolean; align: 'left' | 'center' | 'right'; boxWidth: number; lineHeight: number }
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const scale = 4;
  const canvas = document.createElement('canvas');
  const height = Math.max(opts.lineHeight * lines.length, opts.fontSize);
  canvas.width = Math.max(1, Math.ceil(opts.boxWidth * scale));
  canvas.height = Math.max(1, Math.ceil(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context init failed.');
  ctx.scale(scale, scale);
  ctx.font = `${opts.bold ? '700' : '400'} ${opts.fontSize}px ${EDITOR_FONT_STACK}`;
  ctx.fillStyle = opts.color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = opts.align;
  const x = opts.align === 'center' ? opts.boxWidth / 2 : opts.align === 'right' ? opts.boxWidth : 0;
  lines.forEach((line, i) => {
    ctx.fillText(line, x, i * opts.lineHeight + baselineOffset(opts.fontSize, opts.lineHeight));
  });
  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encode failed'))), 'image/png')
  );
  const bytes = new Uint8Array(await blob.arrayBuffer());
  canvas.width = 0;
  canvas.height = 0;
  return { bytes, width: opts.boxWidth, height };
}

/** Distance from the top of a line box to the baseline (matches CSS for Arial/Helvetica). */
export function baselineOffset(fontSize: number, lineHeight: number): number {
  return (lineHeight - fontSize * 1.117) / 2 + fontSize * 0.905;
}

function dataUrlToBytes(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const [header, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(header)?.[1] || 'image/png';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, mime };
}

/* ------------------------------------------------------------------ */
/* Edit / Sign: overlay items                                          */
/* ------------------------------------------------------------------ */

interface BaseItem {
  id: string;
  page: number;
  /** Box in display points (top-left origin). */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TextItem extends BaseItem {
  kind: 'text';
  text: string;
  fontSize: number;
  color: string;
  bold: boolean;
  align: 'left' | 'center' | 'right';
  background: string | null;
}

export interface RectItem extends BaseItem {
  kind: 'rect';
  variant: 'whiteout' | 'highlight' | 'box';
  color: string;
}

export interface ImageItem extends BaseItem {
  kind: 'image';
  dataUrl: string;
  isSignature?: boolean;
}

export type EditItem = TextItem | RectItem | ImageItem;

export const TEXT_LINE_HEIGHT = 1.25;

function drawBoxRect(
  page: PDFPage,
  g: PageGeometry,
  item: BaseItem,
  opts: { color?: ReturnType<typeof hexToRgb01>; opacity: number; border?: ReturnType<typeof hexToRgb01>; borderWidth?: number },
  rgb: typeof import('pdf-lib').rgb,
  degrees: typeof import('pdf-lib').degrees
) {
  const origin = displayToPdf(g, item.x, item.y + item.h);
  page.drawRectangle({
    x: origin.x,
    y: origin.y,
    width: item.w,
    height: item.h,
    rotate: degrees(g.rotation),
    color: opts.color ? rgb(opts.color.r, opts.color.g, opts.color.b) : undefined,
    opacity: opts.opacity,
    borderColor: opts.border ? rgb(opts.border.r, opts.border.g, opts.border.b) : undefined,
    borderWidth: opts.borderWidth ?? 0,
    borderOpacity: opts.border ? 1 : undefined,
  });
}

/**
 * Apply editor items to the PDF. Text that the standard fonts can encode is
 * written as real, searchable PDF text; other scripts are embedded as crisp
 * high-resolution images so they look exactly as typed.
 */
export async function applyEditsToPdf(
  file: File,
  items: EditItem[],
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  try {
    onProgress(5, 'Opening your PDF...');
    const pdfDoc = await loadEditablePdf(file);
    const { StandardFonts, rgb, degrees } = await getPdfLib();
    const regular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const pages = pdfDoc.getPages();
    const imageCache = new Map<string, Awaited<ReturnType<PDFDocument['embedPng']>>>();

    // Draw order: cover/highlight rectangles first, then images, then text on top.
    const order = { rect: 0, image: 1, text: 2 } as const;
    const sorted = [...items].sort((a, b) => order[a.kind] - order[b.kind]);

    for (let i = 0; i < sorted.length; i++) {
      throwIfAborted(signal);
      const item = sorted[i];
      const page = pages[item.page];
      if (!page) continue;
      const g = geometryOf(page);
      onProgress(10 + Math.round((i / Math.max(1, sorted.length)) * 80), `Applying edit ${i + 1} of ${sorted.length}...`);

      if (item.kind === 'rect') {
        const c = hexToRgb01(item.color);
        if (item.variant === 'whiteout') drawBoxRect(page, g, item, { color: c, opacity: 1 }, rgb, degrees);
        else if (item.variant === 'highlight') drawBoxRect(page, g, item, { color: c, opacity: 0.35 }, rgb, degrees);
        else drawBoxRect(page, g, item, { opacity: 1, border: c, borderWidth: 1.5 }, rgb, degrees);
        continue;
      }

      if (item.kind === 'image') {
        let embedded = imageCache.get(item.dataUrl);
        if (!embedded) {
          const { bytes, mime } = dataUrlToBytes(item.dataUrl);
          embedded = mime.includes('png') ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
          imageCache.set(item.dataUrl, embedded);
        }
        const origin = displayToPdf(g, item.x, item.y + item.h);
        page.drawImage(embedded, { x: origin.x, y: origin.y, width: item.w, height: item.h, rotate: degrees(g.rotation) });
        continue;
      }

      // Text
      if (item.background) {
        drawBoxRect(page, g, item, { color: hexToRgb01(item.background), opacity: 1 }, rgb, degrees);
      }
      const lines = item.text.replace(/\r/g, '').split('\n');
      const lineHeight = item.fontSize * TEXT_LINE_HEIGHT;
      const font = item.bold ? bold : regular;
      const color = hexToRgb01(item.color);

      if (canUseStandardFont(font, lines.join(''))) {
        lines.forEach((line, li) => {
          const width = font.widthOfTextAtSize(line, item.fontSize);
          const offsetX =
            item.align === 'center' ? (item.w - width) / 2 : item.align === 'right' ? item.w - width : 0;
          const anchor = displayToPdf(
            g,
            item.x + Math.max(0, offsetX),
            item.y + li * lineHeight + baselineOffset(item.fontSize, lineHeight)
          );
          page.drawText(line, {
            x: anchor.x,
            y: anchor.y,
            size: item.fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
            rotate: degrees(g.rotation),
          });
        });
      } else {
        const png = await textToPngBytes(lines, {
          fontSize: item.fontSize,
          color: item.color,
          bold: item.bold,
          align: item.align,
          boxWidth: item.w,
          lineHeight,
        });
        const embedded = await pdfDoc.embedPng(png.bytes);
        const origin = displayToPdf(g, item.x, item.y + png.height);
        page.drawImage(embedded, { x: origin.x, y: origin.y, width: png.width, height: png.height, rotate: degrees(g.rotation) });
      }
      if (i % 10 === 0) await yieldToMain();
    }

    onProgress(94, 'Saving your edited PDF...');
    const out = await pdfDoc.save();
    onProgress(100, 'Complete');
    return out;
  } catch (err) {
    throw classifyError('applyEditsToPdf', 'BUILD_OUTPUT', err);
  }
}

/* ------------------------------------------------------------------ */
/* Organize / Rotate / Delete                                          */
/* ------------------------------------------------------------------ */

export interface PagePlan {
  /** 0-based index in the source file. */
  source: number;
  /** Extra clockwise rotation to add: 0, 90, 180, 270. */
  rotate: number;
}

export async function organizePdf(
  file: File,
  plan: PagePlan[],
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  try {
    if (plan.length === 0) throw new Error('Keep at least one page.');
    onProgress(5, 'Opening your PDF...');
    const src = await loadEditablePdf(file);
    const { PDFDocument, degrees } = await getPdfLib();
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, plan.map((p) => p.source));
    copied.forEach((page, i) => {
      throwIfAborted(signal);
      const extra = normalizeRotation(plan[i].rotate);
      if (extra) page.setRotation(degrees(normalizeRotation(page.getRotation().angle + extra)));
      out.addPage(page);
      onProgress(10 + Math.round(((i + 1) / copied.length) * 80), `Arranging page ${i + 1} of ${copied.length}...`);
    });
    const title = src.getTitle();
    if (title) out.setTitle(title);
    onProgress(94, 'Saving...');
    const bytes = await out.save();
    onProgress(100, 'Complete');
    return bytes;
  } catch (err) {
    throw classifyError('organizePdf', 'BUILD_OUTPUT', err);
  }
}

/* ------------------------------------------------------------------ */
/* Watermark                                                           */
/* ------------------------------------------------------------------ */

export interface WatermarkOptions {
  text: string;
  fontSize: number;
  color: string;
  opacity: number;
  /** Counter-clockwise angle as seen on the page. */
  angle: number;
  layout: 'center' | 'tile';
  bold: boolean;
}

export async function watermarkPdf(
  file: File,
  opts: WatermarkOptions,
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  try {
    const text = opts.text.trim();
    if (!text) throw new Error('Enter watermark text.');
    onProgress(5, 'Opening your PDF...');
    const pdfDoc = await loadEditablePdf(file);
    const { StandardFonts, rgb, degrees } = await getPdfLib();
    const font = await pdfDoc.embedFont(opts.bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
    const color = hexToRgb01(opts.color);
    const vector = canUseStandardFont(font, text);
    let raster: { image: Awaited<ReturnType<PDFDocument['embedPng']>>; w: number; h: number } | null = null;
    if (!vector) {
      const lineHeight = opts.fontSize * TEXT_LINE_HEIGHT;
      const measure = document.createElement('canvas').getContext('2d');
      if (measure) measure.font = `${opts.bold ? 700 : 400} ${opts.fontSize}px ${EDITOR_FONT_STACK}`;
      const w = Math.ceil((measure?.measureText(text).width ?? text.length * opts.fontSize * 0.6) + 4);
      const png = await textToPngBytes([text], { fontSize: opts.fontSize, color: opts.color, bold: opts.bold, align: 'left', boxWidth: w, lineHeight });
      raster = { image: await pdfDoc.embedPng(png.bytes), w: png.width, h: png.height };
    }
    const textW = vector ? font.widthOfTextAtSize(text, opts.fontSize) : raster!.w;
    const textH = vector ? opts.fontSize * 0.7 : raster!.h;

    const pages = pdfDoc.getPages();
    pages.forEach((page, idx) => {
      throwIfAborted(signal);
      const g = geometryOf(page);
      const size = displaySize(g);
      const theta = opts.angle + g.rotation; // compensate page rotation so it reads correctly
      const rad = (theta * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const centers: Array<{ x: number; y: number }> = [];
      if (opts.layout === 'center') {
        centers.push({ x: size.width / 2, y: size.height / 2 });
      } else {
        const stepX = Math.max(textW * 0.9, 160);
        const stepY = Math.max(opts.fontSize * 4, 120);
        for (let y = stepY / 2; y < size.height + stepY; y += stepY) {
          const shift = (Math.round(y / stepY) % 2) * (stepX / 2);
          for (let x = -stepX / 2 + shift; x < size.width + stepX; x += stepX) centers.push({ x, y });
        }
      }

      for (const c of centers) {
        const p = displayToPdf(g, c.x, c.y);
        // Start point so the text's center lands on p after rotation.
        const hx = textW / 2;
        const hy = vector ? textH / 2 : textH / 2;
        const sx = p.x - (hx * cos - hy * sin);
        const sy = p.y - (hx * sin + hy * cos);
        if (vector) {
          page.drawText(text, {
            x: sx,
            y: sy,
            size: opts.fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
            opacity: opts.opacity,
            rotate: degrees(theta),
          });
        } else {
          page.drawImage(raster!.image, { x: sx, y: sy, width: raster!.w, height: raster!.h, opacity: opts.opacity, rotate: degrees(theta) });
        }
      }
      onProgress(10 + Math.round(((idx + 1) / pages.length) * 80), `Watermarking page ${idx + 1} of ${pages.length}...`);
    });

    onProgress(94, 'Saving...');
    const out = await pdfDoc.save();
    onProgress(100, 'Complete');
    return out;
  } catch (err) {
    throw classifyError('watermarkPdf', 'BUILD_OUTPUT', err);
  }
}

/* ------------------------------------------------------------------ */
/* Page numbers                                                        */
/* ------------------------------------------------------------------ */

export type NumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right'
  | 'top-left';

export type NumberFormat = 'n' | 'page-n' | 'page-n-of-total' | 'n-of-total';

export interface PageNumberOptions {
  position: NumberPosition;
  format: NumberFormat;
  startAt: number;
  fontSize: number;
  margin: number;
  skipFirst: boolean;
  color: string;
}

export function formatPageLabel(format: NumberFormat, n: number, total: number): string {
  switch (format) {
    case 'page-n':
      return `Page ${n}`;
    case 'page-n-of-total':
      return `Page ${n} of ${total}`;
    case 'n-of-total':
      return `${n} / ${total}`;
    default:
      return String(n);
  }
}

export async function addPageNumbers(
  file: File,
  opts: PageNumberOptions,
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  try {
    onProgress(5, 'Opening your PDF...');
    const pdfDoc = await loadEditablePdf(file);
    const { StandardFonts, rgb, degrees } = await getPdfLib();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const color = hexToRgb01(opts.color);
    const pages = pdfDoc.getPages();
    const numbered = opts.skipFirst ? pages.length - 1 : pages.length;
    const total = opts.startAt + numbered - 1;

    pages.forEach((page, idx) => {
      throwIfAborted(signal);
      if (opts.skipFirst && idx === 0) return;
      const n = opts.startAt + (opts.skipFirst ? idx - 1 : idx);
      const label = formatPageLabel(opts.format, n, total);
      const g = geometryOf(page);
      const size = displaySize(g);
      const w = font.widthOfTextAtSize(label, opts.fontSize);
      const [vertical, horizontal] = opts.position.split('-') as ['top' | 'bottom', 'left' | 'center' | 'right'];
      const dx = horizontal === 'left' ? opts.margin : horizontal === 'right' ? size.width - opts.margin - w : (size.width - w) / 2;
      const dy = vertical === 'top' ? opts.margin + opts.fontSize * 0.8 : size.height - opts.margin;
      const p = displayToPdf(g, dx, dy);
      page.drawText(label, { x: p.x, y: p.y, size: opts.fontSize, font, color: rgb(color.r, color.g, color.b), rotate: degrees(g.rotation) });
      onProgress(10 + Math.round(((idx + 1) / pages.length) * 80), `Numbering page ${idx + 1} of ${pages.length}...`);
    });

    onProgress(94, 'Saving...');
    const out = await pdfDoc.save();
    onProgress(100, 'Complete');
    return out;
  } catch (err) {
    throw classifyError('addPageNumbers', 'BUILD_OUTPUT', err);
  }
}

/* ------------------------------------------------------------------ */
/* Resize image to a target file size                                  */
/* ------------------------------------------------------------------ */

export interface ResizeImageOptions {
  targetBytes: number;
  format: 'image/jpeg' | 'image/webp';
  /** Optional exact output size in pixels. */
  width?: number;
  height?: number;
}

export interface ResizeImageResult {
  blob: Blob;
  width: number;
  height: number;
  quality: number;
  hitTarget: boolean;
}

async function decodeImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // fall through to <img> decode
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image encode failed'))), type, quality)
  );
}

/**
 * Hit a target size (e.g. 20 KB for an exam portal) with the best quality
 * possible: binary-search the quality, and shrink dimensions only if even
 * the lowest sensible quality is still too large.
 */
export async function resizeImageToTarget(
  file: File,
  opts: ResizeImageOptions,
  onProgress: ProgressFn
): Promise<ResizeImageResult> {
  try {
    onProgress(5, 'Reading image...');
    const source = await decodeImage(file);
    const srcW = 'naturalWidth' in source ? source.naturalWidth : source.width;
    const srcH = 'naturalHeight' in source ? source.naturalHeight : source.height;
    let width = opts.width && opts.width > 0 ? Math.round(opts.width) : srcW;
    let height = opts.height && opts.height > 0 ? Math.round(opts.height) : opts.width ? Math.round((srcH / srcW) * width) : srcH;
    const fixedSize = Boolean(opts.width || opts.height);

    let best: ResizeImageResult | null = null;
    let smallest: ResizeImageResult | null = null;

    for (let round = 0; round < 8; round++) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context init failed.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, width, height);

      let lo = 0.05;
      let hi = 0.95;
      for (let step = 0; step < 9; step++) {
        const q = step === 0 ? hi : (lo + hi) / 2;
        const blob = await encodeCanvas(canvas, opts.format, q);
        const candidate = { blob, width, height, quality: q, hitTarget: blob.size <= opts.targetBytes };
        if (!smallest || blob.size < smallest.blob.size) smallest = candidate;
        if (candidate.hitTarget) {
          if (!best || q > best.quality || (q === best.quality && width * height > best.width * best.height)) best = candidate;
          if (step === 0) break; // top quality already fits
          lo = q;
        } else {
          hi = q;
        }
        onProgress(Math.min(92, 10 + round * 10 + step * 1), `Finding the best quality under the target (pass ${round + 1})...`);
      }
      canvas.width = 0;
      canvas.height = 0;
      if (best) break;
      if (fixedSize && round >= 0) {
        // Respect exact dimensions the user asked for; report the closest result.
        break;
      }
      const ratio = Math.sqrt(opts.targetBytes / Math.max(1, smallest!.blob.size)) * 0.92;
      width = Math.max(16, Math.floor(width * Math.min(0.9, ratio)));
      height = Math.max(16, Math.floor(height * Math.min(0.9, ratio)));
    }

    if ('close' in source && typeof source.close === 'function') source.close();
    onProgress(100, 'Complete');
    return best ?? { ...smallest!, hitTarget: false };
  } catch (err) {
    throw classifyError('resizeImageToTarget', 'BUILD_OUTPUT', err);
  }
}
