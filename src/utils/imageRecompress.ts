/**
 * Text-keeping compression: shrinks the photos inside a PDF and leaves text,
 * vector drawings, links and form fields untouched. Only large 8-bit RGB or
 * grey images are re-encoded (as JPEG), and an image is replaced only when the
 * new copy is clearly smaller. Masks, CMYK, indexed and 1-bit images are kept.
 */
import type { PDFDocument as PDFDocumentType, PDFNumber as PDFNumberType, PDFRawStream as PDFRawStreamType, PDFRef as PDFRefType } from 'pdf-lib';

export interface RecompressLevel {
  /** Longest side in pixels after downscaling. */
  maxDim: number;
  /** JPEG quality 0–1. */
  quality: number;
}

export const RECOMPRESS_LEVELS = {
  best: { maxDim: 2000, quality: 0.82 },
  balanced: { maxDim: 1600, quality: 0.72 },
  small: { maxDim: 1200, quality: 0.62 },
  smaller: { maxDim: 900, quality: 0.52 },
  smallest: { maxDim: 650, quality: 0.42 },
} as const satisfies Record<string, RecompressLevel>;

const MIN_PIXELS = 200_000;
const MIN_BYTES = 30 * 1024;

type PdfLib = typeof import('pdf-lib');

function nameOf(value: unknown): string {
  return value ? String(value).replace(/^\//, '') : '';
}

/** Undo PNG row predictors (Predictor >= 10) on decoded Flate data. */
function unpredictPng(data: Uint8Array, columns: number, colors: number): Uint8Array | null {
  const bpp = colors;
  const rowLength = columns * colors;
  const rows = Math.floor(data.length / (rowLength + 1));
  if (rows * (rowLength + 1) > data.length) return null;
  const out = new Uint8Array(rows * rowLength);
  for (let r = 0; r < rows; r += 1) {
    const type = data[r * (rowLength + 1)];
    const src = r * (rowLength + 1) + 1;
    const dst = r * rowLength;
    for (let i = 0; i < rowLength; i += 1) {
      const raw = data[src + i];
      const left = i >= bpp ? out[dst + i - bpp] : 0;
      const up = r > 0 ? out[dst - rowLength + i] : 0;
      const upLeft = r > 0 && i >= bpp ? out[dst - rowLength + i - bpp] : 0;
      let value: number;
      switch (type) {
        case 0: value = raw; break;
        case 1: value = raw + left; break;
        case 2: value = raw + up; break;
        case 3: value = raw + ((left + up) >> 1); break;
        case 4: {
          const p = left + up - upLeft;
          const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft);
          value = raw + (pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft);
          break;
        }
        default: return null;
      }
      out[dst + i] = value & 0xff;
    }
  }
  return out;
}

function makeCanvas(width: number, height: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function canvasToJpeg(canvas: HTMLCanvasElement | OffscreenCanvas, quality: number): Promise<Uint8Array | null> {
  const blob = 'convertToBlob' in canvas
    ? await canvas.convertToBlob({ type: 'image/jpeg', quality })
    : await new Promise<Blob | null>((resolve) => (canvas as HTMLCanvasElement).toBlob(resolve, 'image/jpeg', quality));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}

async function sourceToCanvas(
  lib: PdfLib,
  doc: PDFDocumentType,
  stream: PDFRawStreamType,
  width: number,
  height: number,
  filter: string,
  colors: number,
  target: { width: number; height: number },
): Promise<HTMLCanvasElement | OffscreenCanvas | null> {
  const canvas = makeCanvas(target.width, target.height);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (filter === 'DCTDecode') {
    const bitmap = await createImageBitmap(new Blob([stream.contents as BlobPart], { type: 'image/jpeg' }));
    try {
      if (bitmap.width !== width || bitmap.height !== height) return null;
      ctx.drawImage(bitmap, 0, 0, target.width, target.height);
    } finally {
      bitmap.close();
    }
    return canvas;
  }
  // FlateDecode (or no filter): get the raw samples and build RGBA pixels.
  let samples = filter === '' ? stream.contents : lib.decodePDFRawStream(stream).decode();
  const parms = stream.dict.lookup(lib.PDFName.of('DecodeParms'));
  if (parms instanceof lib.PDFDict) {
    const predictor = (parms.lookup(lib.PDFName.of('Predictor')) as { asNumber?: () => number } | undefined)?.asNumber?.() ?? 1;
    if (predictor >= 10) {
      const unpredicted = unpredictPng(samples, width, colors);
      if (!unpredicted) return null;
      samples = unpredicted;
    } else if (predictor !== 1) {
      return null;
    }
  }
  if (samples.length < width * height * colors) return null;
  const full = makeCanvas(width, height);
  const fullCtx = full.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!fullCtx) return null;
  const pixels = fullCtx.createImageData(width, height);
  for (let i = 0, p = 0; i < width * height; i += 1, p += colors) {
    const o = i * 4;
    if (colors === 3) {
      pixels.data[o] = samples[p];
      pixels.data[o + 1] = samples[p + 1];
      pixels.data[o + 2] = samples[p + 2];
    } else {
      pixels.data[o] = pixels.data[o + 1] = pixels.data[o + 2] = samples[p];
    }
    pixels.data[o + 3] = 255;
  }
  fullCtx.putImageData(pixels, 0, 0);
  ctx.drawImage(full as CanvasImageSource, 0, 0, target.width, target.height);
  return canvas;
}

/** Number of color channels for the color spaces we handle, or 0 to skip. */
function channelsOf(lib: PdfLib, doc: PDFDocumentType, colorSpace: unknown): number {
  if (!colorSpace) return 0;
  const name = nameOf(colorSpace);
  if (name === 'DeviceRGB') return 3;
  if (name === 'DeviceGray') return 1;
  const resolved = colorSpace instanceof lib.PDFRef ? doc.context.lookup(colorSpace) : colorSpace;
  if (resolved instanceof lib.PDFArray && nameOf(resolved.get(0)) === 'ICCBased') {
    const profile = doc.context.lookup(resolved.get(1));
    const n = profile instanceof lib.PDFRawStream ? (profile.dict.lookup(lib.PDFName.of('N')) as { asNumber?: () => number } | undefined)?.asNumber?.() : undefined;
    return n === 3 ? 3 : n === 1 ? 1 : 0;
  }
  return 0;
}

export interface RecompressResult {
  bytes: Uint8Array;
  imagesChanged: number;
}

export async function recompressImages(
  lib: PdfLib,
  original: Uint8Array,
  level: RecompressLevel,
  onImage?: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<RecompressResult | null> {
  const { PDFDocument, PDFName, PDFRawStream, PDFRef, PDFArray } = lib;
  let doc: PDFDocumentType;
  try {
    doc = await PDFDocument.load(original.slice(), { updateMetadata: false });
  } catch {
    return null;
  }
  const objects = doc.context.enumerateIndirectObjects();
  // Images used as masks of other images stay exactly as they are.
  const maskRefs = new Set<string>();
  for (const [, object] of objects) {
    if (object instanceof PDFRawStream) {
      for (const key of ['SMask', 'Mask']) {
        const value = object.dict.get(PDFName.of(key));
        if (value instanceof PDFRef) maskRefs.add(value.toString());
      }
    }
  }
  const candidates = objects.filter(([ref, object]) => {
    if (!(object instanceof PDFRawStream) || maskRefs.has(ref.toString())) return false;
    const dict = object.dict;
    if (nameOf(dict.get(PDFName.of('Subtype'))) !== 'Image') return false;
    if (dict.get(PDFName.of('ImageMask'))?.toString() === 'true') return false;
    if (dict.get(PDFName.of('Decode')) || dict.lookup(PDFName.of('Mask')) instanceof PDFArray) return false;
    return object.contents.length >= MIN_BYTES;
  });
  let changed = 0;
  for (let index = 0; index < candidates.length; index += 1) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    onImage?.(index, candidates.length);
    const [ref, object] = candidates[index] as [PDFRefType, PDFRawStreamType];
    const dict = object.dict;
    const filterValue = dict.lookup(PDFName.of('Filter'));
    const filter = filterValue instanceof PDFArray ? (filterValue.size() === 1 ? nameOf(filterValue.get(0)) : '') : nameOf(filterValue);
    // No filter means raw, uncompressed samples: the biggest win of all.
    if (filter !== 'DCTDecode' && filter !== 'FlateDecode' && filter !== '') continue;
    if (filter === '' && filterValue) continue;
    const width = (dict.lookup(PDFName.of('Width')) as PDFNumberType)?.asNumber?.() ?? 0;
    const height = (dict.lookup(PDFName.of('Height')) as PDFNumberType)?.asNumber?.() ?? 0;
    const bits = (dict.lookup(PDFName.of('BitsPerComponent')) as PDFNumberType)?.asNumber?.() ?? 8;
    if (!width || !height || width * height < MIN_PIXELS || bits !== 8) continue;
    const colors = channelsOf(lib, doc, dict.get(PDFName.of('ColorSpace')));
    if (!colors) continue;
    const scale = Math.min(1, level.maxDim / Math.max(width, height));
    const target = { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
    try {
      const canvas = await sourceToCanvas(lib, doc, object, width, height, filter, colors, target);
      if (!canvas) continue;
      const jpeg = await canvasToJpeg(canvas, level.quality);
      if ('width' in canvas) { canvas.width = 0; canvas.height = 0; }
      if (!jpeg || jpeg.length > object.contents.length * 0.9) continue;
      const entries: Record<string, unknown> = {
        Type: 'XObject',
        Subtype: 'Image',
        Width: target.width,
        Height: target.height,
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        Filter: 'DCTDecode',
      };
      const smask = dict.get(PDFName.of('SMask'));
      const replacement = doc.context.stream(jpeg, entries as never);
      if (smask) replacement.dict.set(PDFName.of('SMask'), smask);
      const intent = dict.get(PDFName.of('Intent'));
      if (intent) replacement.dict.set(PDFName.of('Intent'), intent);
      doc.context.assign(ref, replacement);
      changed += 1;
    } catch {
      // An image that cannot be decoded here is left as it is.
    }
    if (index % 4 === 3) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  onImage?.(candidates.length, candidates.length);
  const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  return { bytes, imagesChanged: changed };
}
