/**
 * Copy the OCR engine and language packs from node_modules into public/ocr so
 * they are served from our own domain (no third-party CDN, works offline once
 * cached). Runs before every build; the copied files are not committed.
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const OCR_LANGS = ['eng', 'hin', 'tel', 'tam', 'kan', 'mar', 'ben'] as const;

const root = process.cwd();
const out = join(root, 'public', 'ocr');
const copies: [string, string][] = [
  ['node_modules/tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ...['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'].map(
    (f) => [`node_modules/tesseract.js-core/${f}`, `core/${f}`] as [string, string]
  ),
  ...OCR_LANGS.map(
    (l) => [`node_modules/@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, `lang/${l}.traineddata.gz`] as [string, string]
  ),
];

let bytes = 0;
for (const [src, dest] of copies) {
  const from = join(root, src);
  if (!existsSync(from)) {
    console.error(`copy-ocr-assets: missing ${src}. Run npm install.`);
    process.exit(1);
  }
  const to = join(out, dest);
  mkdirSync(join(to, '..'), { recursive: true });
  copyFileSync(from, to);
  bytes += statSync(to).size;
}
console.log(`copy-ocr-assets: ${copies.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB -> public/ocr`);
