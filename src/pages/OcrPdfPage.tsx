import { useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { FieldLabel, PrimaryButton, SelectedFileBar, outputName, pdfBlob, toToolError, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, getPdfLib, inspectPdfFile } from '../utils/pdfEngine';
import { OCR_LANGUAGES, OCR_MAX_PAGES, ocrPdf, type OcrLang } from '../utils/ocrTools';
import { HEIC_ACCEPT, convertHeicToJpeg, looksLikeHeic } from '../utils/heic';
import { trackToolRun } from '../utils/analytics';

const ACCEPT = `.pdf,application/pdf,image/jpeg,image/png,.jpg,.jpeg,.png,${HEIC_ACCEPT}`;

/** Put photos on PDF pages (one per page) so they go through the same OCR path. */
async function imagesToPdf(files: File[]): Promise<File> {
  const { PDFDocument } = await getPdfLib();
  const doc = await PDFDocument.create();
  for (const original of files) {
    const f = looksLikeHeic(original) ? await convertHeicToJpeg(original) : original;
    const bytes = new Uint8Array(await f.arrayBuffer());
    const img = f.type === 'image/png' || f.name.toLowerCase().endsWith('.png') ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    // 200 DPI equivalent page size
    const w = (img.width * 72) / 200;
    const h = (img.height * 72) / 200;
    doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
  }
  const out = await doc.save();
  const name = files.length === 1 ? files[0].name.replace(/\.[^.]+$/, '') : 'photos';
  return new File([out as BlobPart], `${name}.pdf`, { type: 'application/pdf' });
}

export default function OcrPdfPage() {
  const runner = useToolRunner('ocr-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(0);
  const [reading, setReading] = useState(false);
  const [langs, setLangs] = useState<OcrLang[]>(['eng']);
  const [text, setText] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [copied, setCopied] = useState(false);

  const openFiles = async (files: File[]) => {
    if (files.length === 0) return;
    runner.setError(null);
    setReading(true);
    try {
      const pdfFiles = files.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
      let pdfFile: File;
      if (pdfFiles.length > 0) {
        if (files.length > 1) throw new Error('Choose one PDF at a time, or several photos.');
        pdfFile = pdfFiles[0];
      } else {
        pdfFile = await imagesToPdf(files);
      }
      const inspected = await inspectPdfFile(pdfFile);
      if (inspected.pageCount > OCR_MAX_PAGES) {
        throw new Error(`This PDF has ${inspected.pageCount} pages. OCR handles up to ${OCR_MAX_PAGES} pages at a time; split it first with Split PDF.`);
      }
      setFile(inspected.file);
      setPages(inspected.pageCount);
    } catch (err) {
      runner.setError(toToolError('ocr-pdf', err, 'Could not open this file.'));
    } finally {
      setReading(false);
    }
  };

  const toggleLang = (id: OcrLang) =>
    setLangs((prev) => (prev.includes(id) ? prev.filter((l) => l !== id) : prev.length >= 3 ? prev : [...prev, id]));

  const run = async () => {
    if (!file) return;
    const ok = await runner.run(async (onProgress, signal) => {
      const res = await ocrPdf(file, langs, onProgress, signal);
      setText(res.text);
      setConfidence(res.confidence);
      return { blob: pdfBlob(res.pdf), filename: outputName(file.name, 'searchable') };
    }, 'Text recognition failed for this file.');
    if (ok) trackToolRun('ocr-pdf', 1, pages);
  };

  const startOver = () => {
    runner.reset();
    setFile(null);
    setText('');
  };

  const minutes = Math.max(1, Math.round((pages * 6) / 60));

  return (
    <ToolShell tool={TOOLS_CONTENT.ocr} path="/ocr-pdf" error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}

      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title="Your PDF is now searchable!"
          subtitle={`Text found on ${pages} page${pages === 1 ? '' : 's'}${confidence ? ` · recognition confidence ${confidence}%` : ''}. The pages look exactly as before.`}
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel="Download searchable PDF"
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        >
          <div className="text-left">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-sm font-semibold text-gray-900">Recognized text</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(text).then(() => {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    });
                  }}
                  className="min-h-[40px] px-3 rounded-lg border border-gray-300 text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy text'}
                </button>
                <button
                  type="button"
                  onClick={() => void downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), outputName(file?.name || 'document', 'text', 'txt'))}
                  className="min-h-[40px] px-3 rounded-lg border border-gray-300 text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" /> Download .txt
                </button>
              </div>
            </div>
            <textarea readOnly value={text} aria-label="Recognized text" rows={8} className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 font-mono" />
          </div>
        </ResultSuccessCard>
      )}

      {runner.stage === 'idle' &&
        (!file ? (
          <DropZone
            accept={ACCEPT}
            multiple
            title="Drop a scanned PDF or photos of pages"
            subtitle={`PDF up to ${OCR_MAX_PAGES} pages, or JPG, PNG and HEIC photos`}
            buttonLabel="Select file"
            busy={reading}
            onFilesSelected={openFiles}
          />
        ) : (
          <div className="space-y-5">
            <SelectedFileBar name={file.name} size={file.size} meta={`${pages} page${pages === 1 ? '' : 's'}`} onRemove={startOver} />
            <div>
              <FieldLabel>Languages in the document (up to 3)</FieldLabel>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Document languages">
                {OCR_LANGUAGES.map((l) => {
                  const on = langs.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleLang(l.id)}
                      className={`min-h-[42px] px-3.5 rounded-xl text-sm font-semibold border transition-colors ${on ? 'bg-brand text-white border-brand' : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'}`}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Pick every language that appears. Each extra language makes recognition a little slower. The language files download once and are then reused.
              </p>
            </div>
            <p className="text-sm text-gray-600">
              Estimated time: about {minutes} minute{minutes === 1 ? '' : 's'} on a typical phone; faster on a computer. Keep this tab open while it works.
            </p>
            <div className="flex justify-center">
              <PrimaryButton onClick={() => void run()} disabled={langs.length === 0}>
                Make PDF searchable
              </PrimaryButton>
            </div>
          </div>
        ))}
    </ToolShell>
  );
}
