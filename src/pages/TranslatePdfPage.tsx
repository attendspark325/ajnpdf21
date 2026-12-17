import { useEffect, useState } from 'react';
import { ArrowRight, Chrome, Copy, Download, FileText } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { FieldLabel, PrimaryButton, SelectedFileBar, outputName, useToolRunner } from '../components/toolkit';
import { downloadBlob, textToPdf } from '../utils/pdfEngine';
import { LANGUAGES, detectLanguage, extractParagraphs, isTranslationSupported, translationUsable, languageName, pagesToText, translatePages, type ExtractedPage } from '../utils/translate';
import { trackToolRun } from '../utils/analytics';

const selectClass = 'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

export default function TranslatePdfPage() {
  const runner = useToolRunner('translate-pdf');
  const [supported, setSupported] = useState<boolean | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState('en');
  const [target, setTarget] = useState('hi');
  const [detected, setDetected] = useState<string | null>(null);
  const [pages, setPages] = useState<ExtractedPage[]>([]);
  const [translated, setTranslated] = useState<ExtractedPage[]>([]);
  const [copied, setCopied] = useState(false);
  const [textFile, setTextFile] = useState<{ blob: Blob; filename: string } | null>(null);

  // Feature detection must wait for the browser (pages are pre-rendered).
  useEffect(() => {
    if (!isTranslationSupported()) { setSupported(false); return; }
    let active = true;
    void translationUsable().then((ok) => active && setSupported(ok));
    return () => { active = false; };
  }, []);

  const open = async (picked: File[]) => {
    const f = picked[0];
    if (!f) return;
    setTranslated([]);
    await runner.run(async (onProgress, signal) => {
      const read = await extractParagraphs(f, (p, l) => onProgress(p * 0.9, l), signal);
      setPages(read);
      const lang = await detectLanguage(read.flatMap((p) => p.paragraphs).join(' '));
      if (lang && LANGUAGES.some((l) => l.code === lang)) {
        setDetected(lang);
        setSource(lang);
        if (lang === target) setTarget(lang === 'en' ? 'hi' : 'en');
      }
      setFile(f);
      return { blob: new Blob(), filename: '' };
    }, 'Could not read this PDF.');
    runner.backToEdit();
  };

  const run = async () => {
    const ok = await runner.run(async (onProgress, signal) => {
      const out = await translatePages(pages, source, target, onProgress, signal);
      setTranslated(out);
      const result = { blob: new Blob([pagesToText(out)], { type: 'text/plain;charset=utf-8' }), filename: outputName(file!.name, target, 'txt') };
      setTextFile(result);
      return result;
    }, 'This PDF could not be translated.');
    if (ok) {
      runner.backToEdit();
      trackToolRun('translate-pdf', 1, pages.length);
    }
  };

  const downloadPdf = async () => {
    const text = pagesToText(translated);
    const res = await textToPdf({ text, title: `${file?.name ?? 'Document'} (${languageName(target)})`, pageSize: 'a4', orientation: 'portrait', margin: 56, fontFamily: 'Helvetica', fontSize: 11, lineSpacing: 1.5, alignment: 'left', showPageNumbers: true, headerText: '', footerText: 'Translated on the device with AJN PDF' }, () => undefined);
    await downloadBlob(new Blob([res.bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }), outputName(file!.name, target));
  };

  const startOver = () => {
    runner.reset();
    setFile(null);
    setPages([]);
    setTranslated([]);
    setDetected(null);
  };

  return (
    <ToolShell tool={TOOLS_CONTENT.translate} path="/translate-pdf" error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}

      {runner.stage !== 'processing' && supported === false && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900" role="status" data-translate-unsupported>
          <p className="flex items-center gap-2 font-semibold"><Chrome className="h-5 w-5" aria-hidden="true" />Translation needs Google Chrome on a computer</p>
          <p className="mt-2 leading-6">This tool uses the translator built into Chrome (version 138 or newer on Windows, Mac or Linux), so your document is translated on your device and never uploaded. It is not available in this browser yet.</p>
        </div>
      )}

      {runner.stage !== 'processing' && supported && !file && (
        <DropZone accept=".pdf,application/pdf" title="Drop a PDF to translate" subtitle="Text PDFs up to 100 pages · scans need OCR PDF first" buttonLabel="Select PDF" onFilesSelected={(f) => void open(f)} />
      )}

      {runner.stage !== 'processing' && supported && file && (
        <div className="space-y-5">
          <SelectedFileBar name={file.name} size={file.size} meta={`${pages.length} page${pages.length === 1 ? '' : 's'}`} onRemove={startOver} />
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <label className="block text-sm font-semibold text-gray-800">From{detected ? ' (detected)' : ''}
              <select value={source} onChange={(e) => setSource(e.target.value)} className={selectClass} aria-label="Translate from">
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
              </select>
            </label>
            <ArrowRight className="mx-auto mb-3 hidden h-5 w-5 text-gray-400 sm:block" aria-hidden="true" />
            <label className="block text-sm font-semibold text-gray-800">To
              <select value={target} onChange={(e) => setTarget(e.target.value)} className={selectClass} aria-label="Translate to">
                {LANGUAGES.filter((l) => l.code !== source).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-center"><PrimaryButton onClick={() => void run()}>{translated.length ? 'Translate again' : 'Translate PDF'}</PrimaryButton></div>

          {translated.length > 0 && (
            <div className="space-y-3" data-translate-result>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldLabel>Translation ({languageName(target)})</FieldLabel>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => { void navigator.clipboard?.writeText(pagesToText(translated)); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-sm font-medium"><Copy className="h-4 w-4" />{copied ? 'Copied' : 'Copy text'}</button>
                  <button type="button" onClick={() => textFile && void downloadBlob(textFile.blob, textFile.filename)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gray-300 px-3 text-sm font-medium"><FileText className="h-4 w-4" />Download text</button>
                  <button type="button" onClick={() => void downloadPdf()} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-semibold text-white"><Download className="h-4 w-4" />Download PDF</button>
                </div>
              </div>
              <div className="max-h-[60vh] space-y-4 overflow-auto rounded-2xl border border-gray-200 bg-white p-4">
                {translated.map((page, index) => (
                  <section key={page.page} className="grid gap-3 md:grid-cols-2">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-gray-400 md:col-span-2">Page {page.page}</h3>
                    <div className="space-y-2 text-sm leading-6 text-gray-500">{pages[index]?.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
                    <div className="space-y-2 text-sm leading-6 text-gray-900" lang={target}>{page.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
                  </section>
                ))}
              </div>
              <p className="text-xs text-gray-500">Machine translation can make mistakes. Check names, amounts and legal wording before you rely on it.</p>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
