/**
 * PDF translation with the browser's built-in, on-device translator
 * (Chrome 138+ on desktop). Text never leaves the device and there is no API
 * cost. Other browsers get a clear message instead of a broken tool.
 */
import { AppError, classifyError, getPdfJs, throwIfAborted, validatePdfFile, yieldToMain } from './pdfEngine';

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';
interface TranslatorInstance {
  translate(text: string, options?: { signal?: AbortSignal }): Promise<string>;
  destroy?: () => void;
}
interface TranslatorStatic {
  availability(options: { sourceLanguage: string; targetLanguage: string }): Promise<Availability>;
  create(options: {
    sourceLanguage: string;
    targetLanguage: string;
    signal?: AbortSignal;
    monitor?: (m: EventTarget) => void;
  }): Promise<TranslatorInstance>;
}
interface DetectorInstance {
  detect(text: string): Promise<Array<{ detectedLanguage: string; confidence: number }>>;
}
interface DetectorStatic {
  availability(): Promise<Availability>;
  create(options?: { monitor?: (m: EventTarget) => void }): Promise<DetectorInstance>;
}

const api = () => {
  const g = globalThis as unknown as { Translator?: TranslatorStatic; LanguageDetector?: DetectorStatic };
  return { Translator: g.Translator, LanguageDetector: g.LanguageDetector };
};

export const isTranslationSupported = () => typeof window !== 'undefined' && Boolean(api().Translator);

/** The API can exist on devices that cannot run it (too little memory, phones). */
export async function translationUsable(): Promise<boolean> {
  const { Translator } = api();
  if (!Translator) return false;
  try {
    const pairs = [['en', 'hi'], ['en', 'es']];
    const results = await Promise.all(pairs.map(([sourceLanguage, targetLanguage]) => Translator.availability({ sourceLanguage, targetLanguage })));
    return results.some((state) => state !== 'unavailable');
  } catch {
    return false;
  }
}

export const LANGUAGES: Array<{ code: string; name: string }> = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi (हिन्दी)' },
  { code: 'te', name: 'Telugu (తెలుగు)' },
  { code: 'ta', name: 'Tamil (தமிழ்)' },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
  { code: 'mr', name: 'Marathi (मराठी)' },
  { code: 'bn', name: 'Bengali (বাংলা)' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'it', name: 'Italian' },
  { code: 'nl', name: 'Dutch' },
  { code: 'ru', name: 'Russian' },
  { code: 'ar', name: 'Arabic' },
  { code: 'tr', name: 'Turkish' },
  { code: 'zh', name: 'Chinese (Simplified)' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'id', name: 'Indonesian' },
  { code: 'th', name: 'Thai' },
  { code: 'pl', name: 'Polish' },
  { code: 'uk', name: 'Ukrainian' },
];

export const languageName = (code: string) => LANGUAGES.find((l) => l.code === code)?.name ?? code;

export interface ExtractedPage {
  page: number;
  paragraphs: string[];
}

const MAX_PAGES = 100;
const MAX_CHARS = 200_000;

/** Read the text of each page and group it into paragraphs by line gaps. */
export async function extractParagraphs(file: File, onProgress: (p: number, label: string) => void, signal?: AbortSignal): Promise<ExtractedPage[]> {
  await validatePdfFile(file);
  const pdfjs = await getPdfJs();
  let doc: import('pdfjs-dist').PDFDocumentProxy;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch (err) {
    throw classifyError('translatePdf', 'PARSE_PDF', err);
  }
  try {
    if (doc.numPages > MAX_PAGES) throw new AppError('VALIDATE', 'TOO_MANY_PAGES', `This PDF has ${doc.numPages} pages. Translate handles up to ${MAX_PAGES}; split it first.`);
    const pages: ExtractedPage[] = [];
    let total = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      throwIfAborted(signal);
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const lines: Array<{ y: number; size: number; text: string }> = [];
      for (const raw of content.items) {
        const item = raw as { str?: string; transform?: number[]; hasEOL?: boolean };
        if (!item.transform || item.str === undefined) continue;
        const y = item.transform[5];
        const size = Math.hypot(item.transform[0], item.transform[1]) || 10;
        const last = lines[lines.length - 1];
        if (last && Math.abs(last.y - y) < size * 0.5) last.text += (last.text && !last.text.endsWith(' ') && item.str && !item.str.startsWith(' ') ? ' ' : '') + item.str;
        else lines.push({ y, size, text: item.str });
      }
      const paragraphs: string[] = [];
      let current = '';
      let prev: { y: number; size: number } | null = null;
      for (const line of lines) {
        const text = line.text.replace(/\s+/g, ' ').trim();
        if (!text) continue;
        const gap = prev ? Math.abs(prev.y - line.y) : 0;
        if (current && (gap > prev!.size * 1.7 || /[.:!?।]$/.test(current) && gap > prev!.size * 1.25)) {
          paragraphs.push(current);
          current = '';
        }
        current = current ? (current.endsWith('-') ? current.slice(0, -1) + text : `${current} ${text}`) : text;
        prev = line;
      }
      if (current) paragraphs.push(current);
      total += paragraphs.reduce((s, p) => s + p.length, 0);
      if (total > MAX_CHARS) throw new AppError('VALIDATE', 'TOO_LARGE', 'This PDF has too much text to translate at once. Split it into smaller parts first.');
      pages.push({ page: i, paragraphs });
      page.cleanup();
      onProgress((i / doc.numPages) * 100, `Reading page ${i} of ${doc.numPages}...`);
      if (i % 5 === 0) await yieldToMain();
    }
    if (!pages.some((p) => p.paragraphs.length)) {
      throw new AppError('BUILD_OUTPUT', 'NO_TEXT', 'This PDF has no text to translate. If it is a scan, run OCR PDF first, then translate the result.');
    }
    return pages;
  } finally {
    await doc.loadingTask.destroy().catch(() => undefined);
  }
}

export async function detectLanguage(sample: string): Promise<string | null> {
  const { LanguageDetector } = api();
  if (!LanguageDetector) return null;
  try {
    if ((await LanguageDetector.availability()) === 'unavailable') return null;
    const detector = await LanguageDetector.create();
    const [best] = await detector.detect(sample.slice(0, 4000));
    return best && best.confidence > 0.5 && best.detectedLanguage !== 'und' ? best.detectedLanguage.split('-')[0] : null;
  } catch {
    return null;
  }
}

export async function translatePages(
  pages: ExtractedPage[],
  sourceLanguage: string,
  targetLanguage: string,
  onProgress: (p: number, label: string) => void,
  signal?: AbortSignal
): Promise<ExtractedPage[]> {
  const { Translator } = api();
  if (!Translator) throw new AppError('VALIDATE', 'UNSUPPORTED', 'Translation needs Google Chrome 138 or newer on a computer.');
  if (sourceLanguage === targetLanguage) throw new AppError('VALIDATE', 'INVALID_INPUT', 'Pick a different language to translate into.');
  const availability = await Translator.availability({ sourceLanguage, targetLanguage });
  if (availability === 'unavailable') {
    throw new AppError('VALIDATE', 'UNSUPPORTED', `Your browser cannot translate ${languageName(sourceLanguage)} to ${languageName(targetLanguage)} yet. Try English as one of the two languages.`);
  }
  onProgress(2, availability === 'available' ? 'Starting the translator...' : 'Downloading the language pack (one time only)...');
  const translator = await Translator.create({
    sourceLanguage,
    targetLanguage,
    signal,
    monitor(m) {
      m.addEventListener('downloadprogress', (e) => {
        const loaded = (e as unknown as { loaded: number }).loaded ?? 0;
        onProgress(2 + loaded * 18, `Downloading the language pack... ${Math.round(loaded * 100)}%`);
      });
    },
  });
  try {
    const total = pages.reduce((s, p) => s + p.paragraphs.length, 0) || 1;
    let done = 0;
    const out: ExtractedPage[] = [];
    for (const page of pages) {
      const translated: string[] = [];
      for (const paragraph of page.paragraphs) {
        throwIfAborted(signal);
        // Keep numbers-only lines (amounts, dates, page numbers) as they are.
        translated.push(/^[\d\s.,:/\-–()%₹$€£+]+$/.test(paragraph) ? paragraph : await translator.translate(paragraph, { signal }));
        done += 1;
        onProgress(20 + (done / total) * 78, `Translating page ${page.page} of ${pages.length}...`);
      }
      out.push({ page: page.page, paragraphs: translated });
    }
    return out;
  } finally {
    translator.destroy?.();
  }
}

export const pagesToText = (pages: ExtractedPage[]) =>
  pages.map((p) => `— Page ${p.page} —\n\n${p.paragraphs.join('\n\n')}`).join('\n\n');
