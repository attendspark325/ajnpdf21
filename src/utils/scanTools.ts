/**
 * Turn phone photos of paper into a clean PDF, all in the browser.
 * Filters run on raw pixels so the preview and the final PDF look identical.
 */
import { classifyError, getPdfLib, throwIfAborted } from './pdfEngine';
import type { ProgressFn } from './pdfTools';

export type ScanFilter = 'original' | 'enhance' | 'gray' | 'bw';
export type ScanPageSize = 'a4' | 'letter' | 'fit';

export const SCAN_FILTERS: { id: ScanFilter; label: string }[] = [
  { id: 'enhance', label: 'Enhance' },
  { id: 'bw', label: 'Black & white' },
  { id: 'gray', label: 'Grayscale' },
  { id: 'original', label: 'Original' },
];

async function decode(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
}

/** Stretch each channel so the darkest 1% become black and brightest 1% white. */
function autoLevels(d: Uint8ClampedArray, gray: boolean) {
  const hist = new Uint32Array(256);
  const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) hist[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
  let lo = 0;
  let hi = 255;
  let acc = 0;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc > n * 0.01) {
      lo = v;
      break;
    }
  }
  acc = 0;
  for (let v = 255; v >= 0; v--) {
    acc += hist[v];
    if (acc > n * 0.02) {
      hi = v;
      break;
    }
  }
  if (hi - lo < 16) return;
  const k = 255 / (hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    if (gray) {
      const y = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
      const v = (y - lo) * k;
      d[i] = d[i + 1] = d[i + 2] = v;
    } else {
      d[i] = (d[i] - lo) * k;
      d[i + 1] = (d[i + 1] - lo) * k;
      d[i + 2] = (d[i + 2] - lo) * k;
    }
  }
}

/** Bradley adaptive threshold: crisp text even with uneven lighting and shadows. */
function adaptiveThreshold(d: Uint8ClampedArray, w: number, h: number) {
  const lum = new Uint8Array(w * h);
  for (let i = 0, p = 0; p < lum.length; i += 4, p++) lum[p] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
  const integral = new Float64Array((w + 1) * (h + 1));
  for (let y = 1; y <= h; y++) {
    let row = 0;
    for (let x = 1; x <= w; x++) {
      row += lum[(y - 1) * w + (x - 1)];
      integral[y * (w + 1) + x] = integral[(y - 1) * (w + 1) + x] + row;
    }
  }
  const half = Math.max(8, Math.round(Math.max(w, h) / 32));
  const t = 0.13;
  for (let y = 0; y < h; y++) {
    const y1 = Math.max(0, y - half);
    const y2 = Math.min(h - 1, y + half);
    for (let x = 0; x < w; x++) {
      const x1 = Math.max(0, x - half);
      const x2 = Math.min(w - 1, x + half);
      const count = (x2 - x1 + 1) * (y2 - y1 + 1);
      const sum =
        integral[(y2 + 1) * (w + 1) + (x2 + 1)] -
        integral[y1 * (w + 1) + (x2 + 1)] -
        integral[(y2 + 1) * (w + 1) + x1] +
        integral[y1 * (w + 1) + x1];
      const v = lum[y * w + x] * count < sum * (1 - t) ? 0 : 255;
      const i = (y * w + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
  }
}

/**
 * Draw a photo with rotation and filter applied, scaled so its longest side
 * is at most maxSide pixels. Returns the canvas (caller encodes/frees it).
 */
export async function renderScan(file: File, rotate: number, filter: ScanFilter, maxSide: number): Promise<HTMLCanvasElement> {
  const bmp = await decode(file);
  const s = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const bw = Math.round(bmp.width * s);
  const bh = Math.round(bmp.height * s);
  const quarter = ((rotate % 360) + 360) % 360;
  const swap = quarter === 90 || quarter === 270;
  const canvas = document.createElement('canvas');
  canvas.width = swap ? bh : bw;
  canvas.height = swap ? bw : bh;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas context init failed.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((quarter * Math.PI) / 180);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, -bw / 2, -bh / 2, bw, bh);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  bmp.close();
  if (filter !== 'original') {
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    if (filter === 'bw') adaptiveThreshold(img.data, canvas.width, canvas.height);
    else autoLevels(img.data, filter === 'gray');
    ctx.putImageData(img, 0, 0);
  }
  return canvas;
}

export interface ScanPage {
  file: File;
  rotate: number;
}

const SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;

export async function scansToPdf(
  pages: ScanPage[],
  filter: ScanFilter,
  pageSize: ScanPageSize,
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  try {
    const { PDFDocument } = await getPdfLib();
    const doc = await PDFDocument.create();
    doc.setTitle('Scanned document');
    doc.setProducer('AJN PDF');
    for (let i = 0; i < pages.length; i++) {
      throwIfAborted(signal);
      onProgress(5 + Math.round((i / pages.length) * 85), `Processing page ${i + 1} of ${pages.length}...`);
      const canvas = await renderScan(pages[i].file, pages[i].rotate, filter, 2200);
      const blob: Blob = await new Promise((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('JPEG encode failed'))), 'image/jpeg', filter === 'bw' ? 0.7 : 0.82)
      );
      const img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const landscape = canvas.width > canvas.height;
      let pw: number;
      let ph: number;
      if (pageSize === 'fit') {
        // 200 DPI equivalent keeps a phone photo at a sensible paper size.
        pw = (canvas.width * 72) / 200;
        ph = (canvas.height * 72) / 200;
      } else {
        const [a, b] = SIZES[pageSize];
        [pw, ph] = landscape ? [b, a] : [a, b];
      }
      const page = doc.addPage([pw, ph]);
      const fit = Math.min(pw / canvas.width, ph / canvas.height);
      const w = canvas.width * fit;
      const h = canvas.height * fit;
      page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      canvas.width = 0;
      canvas.height = 0;
    }
    onProgress(95, 'Saving PDF...');
    const bytes = await doc.save();
    onProgress(100, 'Complete');
    return bytes;
  } catch (err) {
    throw classifyError('scansToPdf', 'BUILD_OUTPUT', err);
  }
}
