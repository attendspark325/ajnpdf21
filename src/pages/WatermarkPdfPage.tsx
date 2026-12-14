import { useEffect, useMemo, useState } from 'react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { FieldLabel, PrimaryButton, Segmented, SelectedFileBar, outputName, pdfBlob, toToolError, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, inspectPdfFile, type InspectedPdf } from '../utils/pdfEngine';
import { EDITOR_FONT_STACK, renderEditorPages, watermarkPdf, type EditorPage, type WatermarkOptions } from '../utils/pdfTools';
import { trackToolRun } from '../utils/analytics';

const PRESETS = ['CONFIDENTIAL', 'DRAFT', 'COPY', 'SAMPLE', 'DO NOT COPY'];

export function useFirstPagePreview(file: File | null, width = 640) {
  const [page, setPage] = useState<EditorPage | null>(null);
  useEffect(() => {
    if (!file) {
      setPage(null);
      return;
    }
    const controller = new AbortController();
    void renderEditorPages(file, width, (p) => setPage(p), controller.signal, 1).catch(() => undefined);
    return () => controller.abort();
  }, [file, width]);
  return page;
}

export default function WatermarkPdfPage() {
  const runner = useToolRunner('watermark-pdf');
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [reading, setReading] = useState(false);
  const [opts, setOpts] = useState<WatermarkOptions>({
    text: 'CONFIDENTIAL',
    fontSize: 56,
    color: '#DC2626',
    opacity: 0.25,
    angle: 45,
    layout: 'center',
    bold: true,
  });
  const preview = useFirstPagePreview(pdf?.file ?? null);
  const set = (patch: Partial<WatermarkOptions>) => setOpts((o) => ({ ...o, ...patch }));

  const openFile = async (files: File[]) => {
    if (!files[0]) return;
    runner.setError(null);
    setReading(true);
    try {
      setPdf(await inspectPdfFile(files[0]));
    } catch (err) {
      runner.setError(toToolError('watermark-pdf', err, 'Could not open this PDF.'));
    } finally {
      setReading(false);
    }
  };

  const save = async () => {
    if (!pdf) return;
    if (!opts.text.trim()) {
      runner.setError('Enter the watermark text first.');
      return;
    }
    const ok = await runner.run(async (onProgress, signal) => {
      const bytes = await watermarkPdf(pdf.file, opts, onProgress, signal);
      return { blob: pdfBlob(bytes), filename: outputName(pdf.name, 'watermarked') };
    }, 'Could not add the watermark.');
    if (ok) trackToolRun('watermark-pdf', 1, pdf.pageCount);
  };

  const startOver = () => {
    runner.reset();
    setPdf(null);
  };

  // Preview: approximate the same centers the engine uses.
  const marks = useMemo(() => {
    if (!preview) return [] as { x: number; y: number }[];
    if (opts.layout === 'center') return [{ x: preview.width / 2, y: preview.height / 2 }];
    const approxW = opts.text.length * opts.fontSize * 0.6;
    const stepX = Math.max(approxW * 0.9, 160);
    const stepY = Math.max(opts.fontSize * 4, 120);
    const out: { x: number; y: number }[] = [];
    for (let y = stepY / 2; y < preview.height + stepY; y += stepY) {
      const shift = (Math.round(y / stepY) % 2) * (stepX / 2);
      for (let x = -stepX / 2 + shift; x < preview.width + stepX; x += stepX) out.push({ x, y });
    }
    return out;
  }, [preview, opts.layout, opts.text, opts.fontSize]);

  const previewWidth = 320;
  const s = preview ? previewWidth / preview.width : 1;

  return (
    <ToolShell tool={TOOLS_CONTENT.watermark} path="/watermark-pdf" error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}
      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title="Watermark added!"
          subtitle={`Every page now carries "${opts.text.trim()}".`}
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
          <DropZone accept=".pdf,application/pdf" title="Drop a PDF to watermark" subtitle="Text watermark on every page" buttonLabel="Select PDF file" busy={reading} onFilesSelected={openFile} />
        ) : (
          <div className="space-y-5">
            <SelectedFileBar name={pdf.name} size={pdf.size} meta={`${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'}`} thumbnailUrl={pdf.thumbnailUrl} onRemove={startOver} />
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-6">
              <div className="space-y-4">
                <div>
                  <FieldLabel htmlFor="wm-text">Watermark text</FieldLabel>
                  <input id="wm-text" value={opts.text} maxLength={80} onChange={(e) => set({ text: e.target.value })} className="w-full min-h-[46px] px-3.5 rounded-xl border border-gray-300 text-base focus:border-brand outline-none" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {PRESETS.map((p) => (
                      <button key={p} type="button" onClick={() => set({ text: p })} className="min-h-[34px] px-3 rounded-lg bg-gray-100 text-xs font-semibold text-gray-700 hover:bg-gray-200">
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <FieldLabel>Layout</FieldLabel>
                  <Segmented label="Layout" value={opts.layout} onChange={(v) => set({ layout: v })} options={[{ id: 'center', label: 'Single, centered' }, { id: 'tile', label: 'Tiled across page' }]} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <FieldLabel htmlFor="wm-size">Text size: {opts.fontSize} pt</FieldLabel>
                    <input id="wm-size" type="range" min={12} max={120} value={opts.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) })} className="w-full" />
                  </div>
                  <div>
                    <FieldLabel htmlFor="wm-opacity">Transparency: {Math.round(opts.opacity * 100)}%</FieldLabel>
                    <input id="wm-opacity" type="range" min={5} max={100} value={Math.round(opts.opacity * 100)} onChange={(e) => set({ opacity: Number(e.target.value) / 100 })} className="w-full" />
                  </div>
                  <div>
                    <FieldLabel htmlFor="wm-angle">Angle: {opts.angle}°</FieldLabel>
                    <input id="wm-angle" type="range" min={-90} max={90} step={15} value={opts.angle} onChange={(e) => set({ angle: Number(e.target.value) })} className="w-full" />
                  </div>
                  <div className="flex items-end gap-3">
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800">
                      Color
                      <input type="color" value={opts.color} onChange={(e) => set({ color: e.target.value })} className="w-11 h-10 rounded border border-gray-300" />
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-gray-800 min-h-[40px]">
                      <input type="checkbox" checked={opts.bold} onChange={(e) => set({ bold: e.target.checked })} className="w-4 h-4" />
                      Bold
                    </label>
                  </div>
                </div>
              </div>
              <div className="mx-auto">
                <p className="text-xs font-semibold text-gray-500 mb-1.5">Preview (page 1)</p>
                <div className="relative overflow-hidden border border-gray-200 bg-white shadow-sm" style={{ width: previewWidth, height: preview ? preview.height * s : previewWidth * 1.3 }}>
                  {preview && <img src={preview.dataUrl} alt="First page preview" className="absolute inset-0 w-full h-full" />}
                  {preview &&
                    marks.map((m, i) => (
                      <span
                        key={i}
                        aria-hidden="true"
                        className="absolute whitespace-nowrap pointer-events-none"
                        style={{
                          left: m.x * s,
                          top: m.y * s,
                          transform: `translate(-50%, -50%) rotate(${-opts.angle}deg)`,
                          fontFamily: EDITOR_FONT_STACK,
                          fontWeight: opts.bold ? 700 : 400,
                          fontSize: opts.fontSize * s,
                          color: opts.color,
                          opacity: opts.opacity,
                        }}
                      >
                        {opts.text}
                      </span>
                    ))}
                </div>
              </div>
            </div>
            <div className="flex justify-center">
              <PrimaryButton onClick={() => void save()} disabled={!opts.text.trim()}>
                Add watermark to {pdf.pageCount} page{pdf.pageCount === 1 ? '' : 's'}
              </PrimaryButton>
            </div>
          </div>
        ))}
    </ToolShell>
  );
}
