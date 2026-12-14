import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { SelectedFileBar, outputName, pdfBlob, toToolError, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, inspectPdfFile, type InspectedPdf } from '../utils/pdfEngine';
import { EDITOR_FONT_STACK, renderEditorPages, type EditorPage } from '../utils/pdfTools';
import { fillPdfForm, readFormFields, type FormField, type FormValue } from '../utils/formTools';
import { trackToolRun } from '../utils/analytics';

export default function FillFormPage() {
  const runner = useToolRunner('fill-pdf-form');
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [reading, setReading] = useState(false);
  const [fields, setFields] = useState<FormField[] | null>(null);
  const [values, setValues] = useState<Record<string, FormValue>>({});
  const [pages, setPages] = useState<EditorPage[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [flatten, setFlatten] = useState(false);
  const [width, setWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetInputRef = useRef<HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement>(null);

  const editable = useMemo(() => (fields ?? []).filter((f) => !f.readOnly && f.widgets.length > 0), [fields]);
  const activeField = editable.find((f) => f.name === active) ?? null;
  const activeIndex = activeField ? editable.indexOf(activeField) : -1;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((e) => setWidth(e[0].contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, [fields]);

  useEffect(() => {
    if (!pdf || !fields || fields.length === 0) return;
    const controller = new AbortController();
    setPages([]);
    const dpr = window.devicePixelRatio || 1;
    void renderEditorPages(
      pdf.file,
      Math.min(1800, Math.max(900, Math.round((containerRef.current?.clientWidth || 800) * dpr * 1.25))),
      (p) => setPages((prev) => [...prev, p]),
      controller.signal
    ).catch(() => undefined);
    return () => controller.abort();
  }, [pdf, fields]);

  useEffect(() => {
    if (activeField && (activeField.kind === 'text' || activeField.kind === 'dropdown' || activeField.kind === 'list')) {
      requestAnimationFrame(() => sheetInputRef.current?.focus({ preventScroll: true }));
    }
  }, [activeField]);

  const openFile = async (files: File[]) => {
    if (!files[0]) return;
    runner.setError(null);
    setReading(true);
    try {
      const inspected = await inspectPdfFile(files[0]);
      const found = await readFormFields(inspected.file);
      setPdf(inspected);
      setFields(found);
      setValues(Object.fromEntries(found.map((f) => [f.name, f.value])));
      setActive(null);
    } catch (err) {
      runner.setError(toToolError('fill-pdf-form', err, 'Could not read this PDF form.'));
    } finally {
      setReading(false);
    }
  };

  const setValue = (name: string, v: FormValue) => setValues((prev) => ({ ...prev, [name]: v }));

  const filledCount = editable.filter((f) => {
    const v = values[f.name];
    return f.kind === 'checkbox' ? v === true : typeof v === 'string' && v.trim() !== '';
  }).length;

  const go = (delta: number) => {
    if (editable.length === 0) return;
    const next = editable[(activeIndex + delta + editable.length) % editable.length];
    setActive(next.name);
    const box = next.widgets[0];
    document.getElementById(`fw-${next.name}-0`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return box;
  };

  const save = async () => {
    if (!pdf) return;
    setActive(null);
    const ok = await runner.run(async (onProgress, signal) => {
      const bytes = await fillPdfForm(pdf.file, values, flatten, onProgress, signal);
      return { blob: pdfBlob(bytes), filename: outputName(pdf.name, 'filled') };
    }, 'Could not save the filled form.');
    if (ok) trackToolRun('fill-pdf-form', 1, pdf.pageCount);
  };

  const startOver = () => {
    runner.reset();
    setPdf(null);
    setFields(null);
    setPages([]);
    setValues({});
  };

  const maxW = Math.max(1, ...pages.map((p) => p.width));
  const scale = width > 0 ? (width - 2) / maxW : 1;

  return (
    <ToolShell tool={TOOLS_CONTENT['fill-form']} path="/fill-pdf-form" error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}
      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title="Your form is filled!"
          subtitle={flatten ? 'Values are now part of the page and can no longer be changed.' : 'The fields stay editable in any PDF reader.'}
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel="Download PDF"
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        >
          <div className="text-center">
            <button type="button" onClick={runner.backToEdit} className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-brand hover:bg-brand-tint">
              Back to the form to change answers
            </button>
          </div>
        </ResultSuccessCard>
      )}

      {runner.stage === 'idle' &&
        (!pdf || !fields ? (
          <DropZone accept=".pdf,application/pdf" title="Drop a PDF form to fill" subtitle="Works with fillable (interactive) PDF forms" buttonLabel="Select PDF file" busy={reading} onFilesSelected={openFile} />
        ) : (
          <div className="space-y-4 pb-48 sm:pb-0">
            <SelectedFileBar name={pdf.name} size={pdf.size} meta={`${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'} · ${editable.length} field${editable.length === 1 ? '' : 's'}`} thumbnailUrl={pdf.thumbnailUrl} onRemove={startOver} />

            {editable.length === 0 ? (
              <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                This PDF has no fillable fields. You can still type on it with{' '}
                <Link to="/edit-pdf" className="font-semibold underline">
                  Edit PDF
                </Link>
                , which lets you place text anywhere on the page.
              </div>
            ) : (
              <>
                <div className="sticky top-16 z-30 flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white/95 backdrop-blur p-2.5 shadow-sm">
                  <span className="text-sm font-semibold text-gray-800 tabular-nums">
                    {filledCount} of {editable.length} filled
                  </span>
                  <div className="h-1.5 flex-1 min-w-[80px] rounded-full bg-gray-200 overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(filledCount / editable.length) * 100}%` }} />
                  </div>
                  <button type="button" onClick={() => go(activeIndex < 0 ? 1 : 1)} className="min-h-[40px] px-3 rounded-lg border border-gray-300 text-sm font-semibold hover:bg-gray-50">
                    {activeIndex < 0 ? 'Start filling' : 'Next field'}
                  </button>
                  <label className="inline-flex items-center gap-2 text-sm text-gray-700 min-h-[40px]">
                    <input type="checkbox" checked={flatten} onChange={(e) => setFlatten(e.target.checked)} className="w-4 h-4" />
                    Lock answers (flatten)
                  </label>
                  <button type="button" onClick={() => void save()} className="min-h-[44px] px-5 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover">
                    Save filled PDF
                  </button>
                </div>

                <div ref={containerRef} className="rounded-xl bg-gray-100 border border-gray-200 py-4 flex flex-col items-center gap-4">
                  {pages.length === 0 && (
                    <p className="flex items-center gap-2 py-10 text-sm text-gray-600" role="status">
                      <Loader2 className="w-5 h-5 animate-spin text-brand" aria-hidden="true" /> Opening the form…
                    </p>
                  )}
                  {pages.map((page) => (
                    <div key={page.index}>
                      <p className="text-[11px] font-semibold text-gray-500 mb-1">Page {page.index + 1}</p>
                      <div className="relative bg-white shadow-sm" style={{ width: page.width * scale, height: page.height * scale, backgroundImage: `url(${page.dataUrl})`, backgroundSize: '100% 100%' }}>
                        {editable.flatMap((f) =>
                          f.widgets
                            .map((w, wi) => ({ w, wi }))
                            .filter(({ w }) => w.page === page.index)
                            .map(({ w, wi }) => {
                              const v = values[f.name];
                              const isActive = f.name === active;
                              const style: React.CSSProperties = { left: w.x * scale, top: w.y * scale, width: w.w * scale, height: w.h * scale };
                              const common = `absolute rounded-[2px] border transition-colors ${isActive ? 'border-blue-600 bg-blue-100/60 ring-2 ring-blue-400' : 'border-blue-400/70 bg-blue-50/50 hover:bg-blue-100/70'}`;
                              if (f.kind === 'checkbox' || f.kind === 'radio') {
                                const on = f.kind === 'checkbox' ? v === true : v === w.option;
                                return (
                                  <button
                                    key={`${f.name}-${wi}`}
                                    id={`fw-${f.name}-${wi}`}
                                    type="button"
                                    role={f.kind}
                                    aria-checked={on}
                                    aria-label={f.kind === 'radio' ? `${f.label}: ${w.option}` : f.label}
                                    onClick={() => {
                                      setActive(f.name);
                                      if (f.kind === 'checkbox') setValue(f.name, !on);
                                      else setValue(f.name, on ? '' : w.option ?? '');
                                    }}
                                    className={`${common} flex items-center justify-center`}
                                    style={style}
                                  >
                                    {on && <Check className="text-gray-900" style={{ width: Math.max(8, w.h * scale * 0.8), height: Math.max(8, w.h * scale * 0.8) }} aria-hidden="true" />}
                                  </button>
                                );
                              }
                              return (
                                <button
                                  key={`${f.name}-${wi}`}
                                  id={`fw-${f.name}-${wi}`}
                                  type="button"
                                  aria-label={`${f.label}${typeof v === 'string' && v ? `: ${v}` : ''}`}
                                  onClick={() => setActive(f.name)}
                                  className={`${common} text-left overflow-hidden px-0.5 leading-none`}
                                  style={{ ...style, fontFamily: EDITOR_FONT_STACK, fontSize: Math.max(6, Math.min(w.h * 0.7, 12) * scale), color: '#111827' }}
                                >
                                  <span className={f.kind === 'text' && f.multiline ? 'whitespace-pre-wrap' : 'whitespace-nowrap'}>{typeof v === 'string' ? v : ''}</span>
                                </button>
                              );
                            })
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeField && activeField.kind !== 'checkbox' && activeField.kind !== 'radio' && (
              <div className="fixed inset-x-0 bottom-0 z-50 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px] bg-white border border-gray-200 rounded-t-2xl sm:rounded-2xl shadow-2xl p-4" role="dialog" aria-label={`Fill ${activeField.label}`}>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-sm font-semibold text-gray-900 truncate">{activeField.label}</p>
                  <span className="text-xs text-gray-500 tabular-nums shrink-0">
                    {activeIndex + 1} / {editable.length}
                  </span>
                  <button type="button" aria-label="Close" onClick={() => setActive(null)} className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100">
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                {activeField.kind === 'text' &&
                  (activeField.multiline ? (
                    <textarea
                      ref={sheetInputRef}
                      rows={3}
                      maxLength={activeField.maxLength}
                      value={String(values[activeField.name] ?? '')}
                      onChange={(e) => setValue(activeField.name, e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 text-base focus:border-brand outline-none"
                    />
                  ) : (
                    <input
                      ref={sheetInputRef}
                      maxLength={activeField.maxLength}
                      value={String(values[activeField.name] ?? '')}
                      onChange={(e) => setValue(activeField.name, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          go(1);
                        }
                      }}
                      enterKeyHint="next"
                      className="w-full min-h-[48px] px-3 rounded-xl border border-gray-300 text-base focus:border-brand outline-none"
                    />
                  ))}
                {(activeField.kind === 'dropdown' || activeField.kind === 'list') && (
                  <select
                    ref={sheetInputRef}
                    value={String(values[activeField.name] ?? '')}
                    onChange={(e) => setValue(activeField.name, e.target.value)}
                    className="w-full min-h-[48px] px-3 rounded-xl border border-gray-300 text-base bg-white"
                  >
                    <option value="">Choose…</option>
                    {activeField.options.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" onClick={() => go(-1)} className="min-h-[44px] px-3 rounded-xl border border-gray-300 text-sm font-semibold inline-flex items-center gap-1 hover:bg-gray-50">
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
                  </button>
                  <button type="button" onClick={() => go(1)} className="ml-auto min-h-[44px] px-4 rounded-xl bg-brand text-white text-sm font-semibold inline-flex items-center gap-1 hover:bg-brand-hover">
                    Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
    </ToolShell>
  );
}
