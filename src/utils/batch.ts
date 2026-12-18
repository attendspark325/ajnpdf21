/**
 * Batch processing: run one action over many PDFs, one file at a time so
 * memory stays low, and keep going when a single file fails.
 */
import { AppError, compressPdfFile, getPdfLib, inspectPdfFile, throwIfAborted, yieldToMain, type CompressionPreset } from './pdfEngine';
import { addPageNumbers, watermarkPdf, type PageNumberOptions, type WatermarkOptions } from './pdfTools';
import { protectPdf, removeOwnerOnlyRestrictions } from './qpdf';
import { toToolError } from '../components/toolkit';
import { PREMIUM_LIMITS, currentLimits, isPremiumActive } from '../premium/limits';

export type BatchAction = 'compress' | 'watermark' | 'page-numbers' | 'protect' | 'rotate';

export interface BatchOptions {
  compress: CompressionPreset;
  watermark: WatermarkOptions;
  pageNumbers: PageNumberOptions;
  password: string;
  rotate: 90 | 180 | 270;
}

export interface BatchItemResult {
  name: string;
  ok: boolean;
  blob?: Blob;
  filename?: string;
  before: number;
  after?: number;
  message?: string;
}

/** Batch size depends on the plan: Free 5 files / 250 MB, Premium 50 files / 500 MB. */
export const batchLimits = () => {
  const limits = currentLimits();
  return { files: limits.batchFiles, totalMb: limits.batchTotalMb, premium: isPremiumActive() };
};
export const MAX_BATCH_FILES = PREMIUM_LIMITS.batchFiles;

const SUFFIX: Record<BatchAction, string> = {
  compress: 'compressed',
  watermark: 'watermarked',
  'page-numbers': 'numbered',
  protect: 'protected',
  rotate: 'rotated',
};

const outName = (name: string, action: BatchAction) => `${name.replace(/\.pdf$/i, '') || 'document'}-${SUFFIX[action]}.pdf`;

async function rotateAll(file: File, angle: number): Promise<Uint8Array> {
  const { PDFDocument, degrees } = await getPdfLib();
  const doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { updateMetadata: false });
  for (const page of doc.getPages()) page.setRotation(degrees((page.getRotation().angle + angle) % 360));
  return doc.save();
}

async function runOne(file: File, action: BatchAction, options: BatchOptions, onProgress: (p: number, label: string) => void, signal?: AbortSignal): Promise<Uint8Array> {
  switch (action) {
    case 'compress': {
      const inspected = await inspectPdfFile(file);
      const result = await compressPdfFile(inspected, options.compress, onProgress, signal);
      return result.bytes;
    }
    case 'watermark':
      return watermarkPdf(file, options.watermark, onProgress, signal);
    case 'page-numbers':
      return addPageNumbers(file, options.pageNumbers, onProgress, signal);
    case 'protect':
      return protectPdf(file, { userPassword: options.password, allowPrint: true, allowCopy: false, allowEdit: false }, onProgress, signal);
    case 'rotate':
      onProgress(30, 'Rotating pages...');
      return rotateAll(file, options.rotate);
  }
}

export function validateBatch(files: File[], action: BatchAction, options: BatchOptions): string | null {
  if (!files.length) return 'Add at least one PDF.';
  const limits = batchLimits();
  if (files.length > limits.files) {
    return limits.premium
      ? `You can process up to ${limits.files} files at once.`
      : `The free plan processes up to ${limits.files} files at once. Remove some files, or get Premium for up to ${PREMIUM_LIMITS.batchFiles}.`;
  }
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > limits.totalMb * 1024 * 1024) return `The files add up to more than ${limits.totalMb} MB. Split them into smaller groups.`;
  if (action === 'watermark' && !options.watermark.text.trim()) return 'Enter the watermark text.';
  if (action === 'protect' && options.password.length < 4) return 'Use a password of at least 4 characters.';
  return null;
}

const describe = (error: unknown) => (typeof error === 'string' ? error : (error as { message?: string } | null)?.message) || 'This file could not be processed.';

export async function runBatch(
  files: File[],
  action: BatchAction,
  options: BatchOptions,
  onItem: (index: number, result: BatchItemResult) => void,
  onProgress: (percent: number, label: string) => void,
  signal?: AbortSignal
): Promise<BatchItemResult[]> {
  const problem = validateBatch(files, action, options);
  if (problem) throw new AppError('VALIDATE', 'INVALID_INPUT', problem);
  const results: BatchItemResult[] = [];
  for (let i = 0; i < files.length; i++) {
    throwIfAborted(signal);
    const original = files[i];
    const share = 100 / files.length;
    const label = `File ${i + 1} of ${files.length}: ${original.name}`;
    onProgress(i * share, label);
    let result: BatchItemResult;
    try {
      // Restriction-only PDFs are opened like the single-file tools do.
      const file = action === 'protect' ? original : await removeOwnerOnlyRestrictions(original);
      const bytes = await runOne(file, action, options, (p) => onProgress(i * share + (Math.min(100, Math.max(0, p)) / 100) * share, label), signal);
      const blob = new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' });
      result = { name: original.name, ok: true, blob, filename: outName(original.name, action), before: original.size, after: blob.size };
    } catch (err) {
      if (signal?.aborted) throw err;
      result = { name: original.name, ok: false, before: original.size, message: describe(toToolError(`batch-${action}`, err, 'This file could not be processed.')) };
    }
    results.push(result);
    onItem(i, result);
    await yieldToMain();
  }
  onProgress(100, 'Complete');
  return results;
}

/** Zip all successful outputs, keeping names unique. */
export async function zipResults(results: BatchItemResult[]): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const used = new Map<string, number>();
  for (const item of results) {
    if (!item.ok || !item.blob || !item.filename) continue;
    const count = used.get(item.filename) ?? 0;
    used.set(item.filename, count + 1);
    const name = count ? item.filename.replace(/\.pdf$/i, `-${count + 1}.pdf`) : item.filename;
    zip.file(name, item.blob);
  }
  return zip.generateAsync({ type: 'blob', compression: 'STORE' });
}
