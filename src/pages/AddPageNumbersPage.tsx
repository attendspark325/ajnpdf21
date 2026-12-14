import { useState } from 'react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { FieldLabel, PrimaryButton, Segmented, SelectedFileBar, outputName, pdfBlob, toToolError, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, inspectPdfFile, type InspectedPdf } from '../utils/pdfEngine';
import { EDITOR_FONT_STACK, addPageNumbers, formatPageLabel, type NumberFormat, type NumberPosition, type PageNumberOptions } from '../utils/pdfTools';
import { useFirstPagePreview } from './WatermarkPdfPage';
import { trackToolRun } from '../utils/analytics';

const POSITIONS: { id: NumberPosition; label: string }[] = [
  { id: 'top-left', label: 'Top left' },
  { id: 'top-center', label: 'Top center' },
  { id: 'top-right', label: 'Top right' },
  { id: 'bottom-left', label: 'Bottom left' },
  { id: 'bottom-center', label: 'Bottom center' },
  { id: 'bottom-right', label: 'Bottom right' },
];

const FORMATS: { id: NumberFormat; label: string }[] = [
  { id: 'n', label: '1' },
  { id: 'page-n', label: 'Page 1' },
  { id: 'page-n-of-total', label: 'Page 1 of 10' },
  { id: 'n-of-total', label: '1 / 10' },
];

export default function AddPageNumbersPage() {
  const runner = useToolRunner('add-page-numbers');
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [reading, setReading] = useState(false);
  const [opts, setOpts] = useState<PageNumberOptions>({
    position: 'bottom-center',
    format: 'page-n-of-total',
    startAt: 1,
    fontSize: 11,
    margin: 28,
    skipFirst: false,
    color: '#111827',
  });
  const set = (patch: Partial<PageNumberOptions>) => setOpts((o) => ({ ...o, ...patch }));
  const preview = useFirstPagePreview(pdf?.file ?? null);

  const openFile = async (files: File[]) => {
    if (!files[0]) return;
    runner.setError(null);
    setReading(true);
    try {
      setPdf(await inspectPdfFile(files[0]));
    } catch (err) {
      runner.setError(toToolError('add-page-numbers', err, 'Could not open this PDF.'));
    } finally {
      setReading(false);
    }
  };

  const save = async () => {
    if (!pdf) return;
    const ok = await runner.run(async (onProgress, signal) => {
      const bytes = await addPageNumbers(pdf.file, opts, onProgress, signal);
      return { blob: pdfBlob(bytes), filename: outputName(pdf.name, 'numbered') };
    }, 'Could not add page numbers.');
    if (ok) trackToolRun('add-page-numbers', 1, pdf.pageCount);
  };

  const startOver = () => {
    runner.reset();
    setPdf(null);
  };

  const total = pdf ? opts.startAt + (opts.skipFirst ? pdf.pageCount - 1 : pdf.pageCount) - 1 : 1;
  const previewLabel = opts.skipFirst ? '' : formatPageLabel(opts.format, opts.startAt, total);
  const previewWidth = 320;
  const s = preview ? previewWidth / preview.width : 1;
  const [vertical, horizontal] = opts.position.split('-');

  return (
    <ToolShell tool={TOOLS_CONTENT['page-numbers']} path="/add-page-numbers" error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}
      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title="Page numbers added!"
          subtitle="Numbered on your device. Nothing was uploaded."
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel="Download PDF"
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        />
      )}
      {runner.stage === 'idle' &&
        (!pdf ? (
          <DropZone accept=".pdf,application/pdf" title="Drop a PDF to number its pages" subtitle="Choose position and style next" buttonLabel="Select PDF file" busy={reading} onFilesSelected={openFile} />
        ) : (
          <div className="space-y-5">
            <SelectedFileBar name={pdf.name} size={pdf.size} meta={`${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'}`} thumbnailUrl={pdf.thumbnailUrl} onRemove={startOver} />
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6">
              <div className="space-y-4">
                <div>
                  <FieldLabel>Position</FieldLabel>
                  <div className="grid grid-cols-3 gap-2 max-w-sm" role="radiogroup" aria-label="Position">
                    {POSITIONS.map((p) => (
                      <button key={p.id} type="button" role="radio" aria-checked={opts.position === p.id} onClick={() => set({ position: p.id })} className={`min-h-[42px] rounded-xl text-xs font-semibold border ${opts.position === p.id ? 'bg-brand text-white border-brand' : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400'}`}>
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <FieldLabel>Style</FieldLabel>
                  <Segmented label="Number style" value={opts.format} onChange={(v) => set({ format: v })} options={FORMATS} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <FieldLabel htmlFor="pn-start">Start at</FieldLabel>
                    <input id="pn-start" type="number" min={0} max={9999} value={opts.startAt} onChange={(e) => set({ startAt: Math.max(0, Math.min(9999, Number(e.target.value) || 0)) })} className="w-full min-h-[44px] px-3 rounded-xl border border-gray-300 tabular-nums" />
                  </div>
                  <div>
                    <FieldLabel htmlFor="pn-size">Text size (pt)</FieldLabel>
                    <input id="pn-size" type="number" min={6} max={36} value={opts.fontSize} onChange={(e) => set({ fontSize: Math.max(6, Math.min(36, Number(e.target.value) || 6)) })} className="w-full min-h-[44px] px-3 rounded-xl border border-gray-300 tabular-nums" />
                  </div>
                  <div>
                    <FieldLabel htmlFor="pn-margin">Margin (pt)</FieldLabel>
                    <input id="pn-margin" type="number" min={6} max={144} value={opts.margin} onChange={(e) => set({ margin: Math.max(6, Math.min(144, Number(e.target.value) || 6)) })} className="w-full min-h-[44px] px-3 rounded-xl border border-gray-300 tabular-nums" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 min-h-[40px]">
                    <input type="checkbox" checked={opts.skipFirst} onChange={(e) => set({ skipFirst: e.target.checked })} className="w-4 h-4" />
                    Skip first page (cover)
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800">
                    Color
                    <input type="color" value={opts.color} onChange={(e) => set({ color: e.target.value })} className="w-11 h-10 rounded border border-gray-300" />
                  </label>
                </div>
              </div>
              <div className="mx-auto">
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Preview (page 1)</p>
                <div className="relative overflow-hidden border border-gray-200 bg-white shadow-sm" style={{ width: previewWidth, height: preview ? preview.height * s : previewWidth * 1.3 }}>
                  {preview && <img src={preview.dataUrl} alt="First page preview" className="absolute inset-0 w-full h-full" />}
                  {preview && previewLabel && (
                    <span
                      aria-hidden="true"
                      className="absolute whitespace-nowrap"
                      style={{
                        fontFamily: EDITOR_FONT_STACK,
                        fontSize: Math.max(7, opts.fontSize * s),
                        color: opts.color,
                        [vertical === 'top' ? 'top' : 'bottom']: opts.margin * s - (vertical === 'top' ? 0 : opts.fontSize * s * 0.2),
                        ...(horizontal === 'left'
                          ? { left: opts.margin * s }
                          : horizontal === 'right'
                            ? { right: opts.margin * s }
                            : { left: '50%', transform: 'translateX(-50%)' }),
                      }}
                    >
                      {previewLabel}
                    </span>
                  )}
                </div>
                {opts.skipFirst && <p className="mt-1.5 text-xs text-gray-500">Page 1 is left unnumbered.</p>}
              </div>
            </div>
            <div className="flex justify-center">
              <PrimaryButton onClick={() => void save()}>Add page numbers</PrimaryButton>
            </div>
          </div>
        ))}
    </ToolShell>
  );
}
