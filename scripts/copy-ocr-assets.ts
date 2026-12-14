/**
 * Copy browser runtime assets from node_modules into public/ so they are served
 * from our own domain (no third-party CDN, works offline once cached):
 *  - public/ocr: Tesseract OCR engine and language packs
 *  - public/pdfjs: pdf.js standard fonts, CMaps and image decoders (used by the
 *    editor so PDFs with non-embedded or CJK fonts render correctly)
 * Runs before every build and dev server; the copied files are not committed.
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const OCR_LANGS = ['eng', 'hin', 'tel', 'tam', 'kan', 'mal', 'mar', 'ben'] as const;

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

const pdfjsOut = join(root, 'public', 'pdfjs');
let pdfjsFiles = 0;
for (const dir of ['standard_fonts', 'cmaps', 'wasm']) {
  const from = join(root, 'node_modules', 'pdfjs-dist', dir);
  if (!existsSync(from)) {
    console.error(`copy-ocr-assets: missing node_modules/pdfjs-dist/${dir}. Run npm install.`);
    process.exit(1);
  }
  cpSync(from, join(pdfjsOut, dir), { recursive: true });
  pdfjsFiles += readdirSync(from).length;
}
console.log(`copy-ocr-assets: ${pdfjsFiles} pdf.js runtime files -> public/pdfjs`);
