import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, ImagePlus, RotateCw, Trash2 } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { FieldLabel, PrimaryButton, Segmented, pdfBlob, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes } from '../utils/pdfEngine';
import { SCAN_FILTERS, renderScan, scansToPdf, type ScanFilter, type ScanPageSize } from '../utils/scanTools';
import { HEIC_ACCEPT, convertHeicToJpeg, looksLikeHeic } from '../utils/heic';
import { trackToolRun } from '../utils/analytics';

interface Shot {
  id: string;
  file: File;
  rotate: number;
  preview?: string;
}

const ACCEPT = `image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,${HEIC_ACCEPT}`;
let seq = 0;

export default function ScanToPdfPage() {
  const runner = useToolRunner('scan-to-pdf');
  const [shots, setShots] = useState<Shot[]>([]);
  const [filter, setFilter] = useState<ScanFilter>('enhance');
  const [pageSize, setPageSize] = useState<ScanPageSize>('a4');
  const [adding, setAdding] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  // Re-render previews whenever the filter or a rotation changes.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      for (const shot of shots) {
        const key = `${filter}-${shot.rotate}`;
        if (shot.preview?.startsWith(key)) continue;
        try {
          const canvas = await renderScan(shot.file, shot.rotate, filter, 520);
          const url = canvas.toDataURL('image/jpeg', 0.8);
          canvas.width = 0;
          if (cancelled) return;
          setShots((prev) => prev.map((s) => (s.id === shot.id ? { ...s, preview: `${key}|${url}` } : s)));
        } catch {
          // a broken image shows without preview; it will error on save
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [shots, filter]);

  const addFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    runner.setError(null);
    setAdding(true);
    const added: Shot[] = [];
    for (const original of Array.from(list)) {
      let f = original;
      try {
        if (looksLikeHeic(f)) f = await convertHeicToJpeg(f);
        if (!/^image\//.test(f.type) && !/\.(jpe?g|png|webp)$/i.test(f.name)) throw new Error('type');
        added.push({ id: `s${++seq}`, file: f, rotate: 0 });
      } catch {
        runner.setError(`"${original.name}" is not a photo this tool can read. Use JPG, PNG, WebP or HEIC.`);
      }
    }
    setShots((prev) => [...prev, ...added]);
    setAdding(false);
  };

  const move = (i: number, d: number) =>
    setShots((prev) => {
      const j = i + d;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const create = async () => {
    const ok = await runner.run(async (onProgress, signal) => {
      const bytes = await scansToPdf(shots, filter, pageSize, onProgress, signal);
      const stamp = new Date().toISOString().slice(0, 10);
      return { blob: pdfBlob(bytes), filename: `scan-${stamp}.pdf` };
    }, 'Could not create the PDF from these photos.');
    if (ok) trackToolRun('scan-to-pdf', shots.length, shots.length);
  };

  const startOver = () => {
    runner.reset();
    setShots([]);
  };

  return (
    <ToolShell tool={TOOLS_CONTENT.scan} path="/scan-to-pdf" error={runner.error} onClearError={() => runner.setError(null)}>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Take a photo" onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />
      <input ref={galleryRef} type="file" accept={ACCEPT} multiple className="sr-only" aria-label="Choose photos" onChange={(e) => { void addFiles(e.target.files); e.target.value = ''; }} />

      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}
      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title="Your scan is ready!"
          subtitle={`${shots.length} page${shots.length === 1 ? '' : 's'} made on your device.`}
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel="Download PDF"
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        >
          <div className="text-center">
            <button type="button" onClick={runner.backToEdit} className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-brand hover:bg-brand-tint">
              Add or change pages
            </button>
          </div>
        </ResultSuccessCard>
      )}

      {runner.stage === 'idle' && (
        <div className="space-y-5">
          <div
            className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center ${shots.length ? 'border-gray-200 bg-gray-50' : 'border-brand-tint-border bg-brand-tint/40'}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void addFiles(e.dataTransfer.files);
            }}
          >
            <p className="text-base font-semibold text-gray-900">{shots.length ? 'Add more pages' : 'Photograph each page, or choose photos you already took'}</p>
            <p className="mt-1 text-sm text-gray-600">Lay the paper flat in good light and fill the frame with the page.</p>
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button type="button" onClick={() => cameraRef.current?.click()} className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-brand text-white font-semibold inline-flex items-center justify-center gap-2 hover:bg-brand-hover">
                <Camera className="w-5 h-5" aria-hidden="true" /> Take photo
              </button>
              <button type="button" onClick={() => galleryRef.current?.click()} disabled={adding} className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl border border-gray-300 bg-white font-semibold text-gray-800 inline-flex items-center justify-center gap-2 hover:bg-gray-50 disabled:opacity-50">
                <ImagePlus className="w-5 h-5" aria-hidden="true" /> {adding ? 'Adding…' : 'Choose photos'}
              </button>
            </div>
          </div>

          {shots.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <FieldLabel>Look</FieldLabel>
                  <Segmented label="Scan filter" value={filter} onChange={setFilter} options={SCAN_FILTERS} />
                </div>
                <div>
                  <FieldLabel>Page size</FieldLabel>
                  <Segmented
                    label="Page size"
                    value={pageSize}
                    onChange={setPageSize}
                    options={[
                      { id: 'a4', label: 'A4' },
                      { id: 'letter', label: 'US Letter' },
                      { id: 'fit', label: 'Same as photo' },
                    ]}
                  />
                </div>
              </div>

              <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3" aria-label="Scanned pages">
                {shots.map((s, i) => (
                  <li key={s.id} className="rounded-xl border border-gray-200 bg-white p-2 flex flex-col gap-2">
                    <span className="text-xs font-semibold text-gray-600">Page {i + 1}</span>
                    <div className="aspect-[3/4] rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden">
                      {s.preview ? <img src={s.preview.split('|')[1]} alt={`Page ${i + 1} preview`} className="max-w-full max-h-full object-contain" /> : <span className="text-xs text-gray-400">Processing…</span>}
                    </div>
                    <div className="flex items-center justify-center gap-1">
                      {[
                        { label: 'Move earlier', icon: <ArrowLeft className="w-4 h-4" />, onClick: () => move(i, -1), disabled: i === 0 },
                        { label: 'Move later', icon: <ArrowRight className="w-4 h-4" />, onClick: () => move(i, 1), disabled: i === shots.length - 1 },
                        { label: 'Rotate', icon: <RotateCw className="w-4 h-4" />, onClick: () => setShots((prev) => prev.map((x) => (x.id === s.id ? { ...x, rotate: (x.rotate + 90) % 360 } : x))) },
                      ].map((b) => (
                        <button key={b.label} type="button" aria-label={`${b.label} (page ${i + 1})`} title={b.label} onClick={b.onClick} disabled={b.disabled} className="min-w-[36px] min-h-[36px] rounded-lg border border-gray-200 inline-flex items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-30">
                          {b.icon}
                        </button>
                      ))}
                      <button type="button" aria-label={`Delete page ${i + 1}`} onClick={() => setShots((prev) => prev.filter((x) => x.id !== s.id))} className="min-w-[36px] min-h-[36px] rounded-lg border border-red-200 inline-flex items-center justify-center text-red-600 hover:bg-red-50">
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="flex justify-center">
                <PrimaryButton onClick={() => void create()}>
                  Create PDF ({shots.length} page{shots.length === 1 ? '' : 's'})
                </PrimaryButton>
              </div>
            </>
          )}
        </div>
      )}
    </ToolShell>
  );
}
