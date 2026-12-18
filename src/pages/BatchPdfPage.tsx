import { useMemo, useState } from 'react';
import { CheckCircle2, Download, FileText, Trash2, XCircle } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { FieldLabel, PrimaryButton, Segmented, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, type CompressionPreset } from '../utils/pdfEngine';
import { MAX_BATCH_FILES, runBatch, validateBatch, zipResults, type BatchAction, type BatchItemResult, type BatchOptions } from '../utils/batch';
import type { NumberPosition } from '../utils/pdfTools';
import { trackToolRun } from '../utils/analytics';
import { Link } from 'react-router-dom';
import { FREE_LIMITS, PREMIUM_LIMITS } from '../premium/limits';
import { usePremium } from '../premium/PremiumContext';

const ACTIONS: Array<{ id: BatchAction; label: string }> = [
  { id: 'compress', label: 'Compress' },
  { id: 'watermark', label: 'Watermark' },
  { id: 'page-numbers', label: 'Page numbers' },
  { id: 'rotate', label: 'Rotate' },
  { id: 'protect', label: 'Password' },
];

const inputClass = 'mt-1 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

export default function BatchPdfPage() {
  const runner = useToolRunner('batch-pdf');
  const [files, setFiles] = useState<File[]>([]);
  const [action, setAction] = useState<BatchAction>('compress');
  const [preset, setPreset] = useState<CompressionPreset>('recommended');
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [position, setPosition] = useState<NumberPosition>('bottom-center');
  const [rotate, setRotate] = useState<90 | 180 | 270>(90);
  const [password, setPassword] = useState('');
  const [items, setItems] = useState<BatchItemResult[]>([]);
  const { premium } = usePremium();

  const options: BatchOptions = useMemo(
    () => ({
      compress: preset,
      watermark: { text: watermarkText, fontSize: 48, color: '#dc2626', opacity: 0.25, angle: 45, layout: 'center', bold: true },
      pageNumbers: { position, format: 'page-n-of-total', startAt: 1, fontSize: 11, margin: 28, skipFirst: false, color: '#374151' },
      password,
      rotate,
    }),
    [password, position, preset, rotate, watermarkText]
  );

  const problem = files.length ? validateBatch(files, action, options) : null;

  const addFiles = (picked: File[]) => {
    runner.setError(null);
    setFiles((current) => {
      const seen = new Set(current.map((f) => `${f.name}:${f.size}:${f.lastModified}`));
      return [...current, ...picked.filter((f) => !seen.has(`${f.name}:${f.size}:${f.lastModified}`))].slice(0, MAX_BATCH_FILES);
    });
  };

  const run = async () => {
    setItems([]);
    const ok = await runner.run(async (onProgress, signal) => {
      const results = await runBatch(files, action, options, (index, result) => setItems((current) => { const next = [...current]; next[index] = result; return next; }), onProgress, signal);
      const done = results.filter((r) => r.ok);
      if (!done.length) throw Object.assign(new Error('No file could be processed.'), { userMessage: results[0]?.message ? `No file could be processed. ${results[0].message}` : 'No file could be processed.' });
      if (done.length === 1) return { blob: done[0].blob!, filename: done[0].filename! };
      onProgress(99, 'Packing your files into a ZIP...');
      return { blob: await zipResults(results), filename: `ajnpdf-${action}-${done.length}-files.zip` };
    }, 'The batch could not be processed.');
    if (ok) trackToolRun('batch-pdf', files.length, 0);
  };

  const startOver = () => {
    runner.reset();
    setFiles([]);
    setItems([]);
  };

  const okCount = items.filter((i) => i?.ok).length;
  const failed = items.filter((i) => i && !i.ok);
  const before = items.reduce((s, i) => s + (i?.ok ? i.before : 0), 0);
  const after = items.reduce((s, i) => s + (i?.ok ? i.after ?? 0 : 0), 0);

  return (
    <ToolShell tool={TOOLS_CONTENT.batch} path="/batch-pdf" error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}

      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title={`${okCount} of ${files.length} file${files.length === 1 ? '' : 's'} done`}
          subtitle={action === 'compress' && before ? `Total size ${formatBytes(before)} → ${formatBytes(after)}.` : failed.length ? 'Files that failed are listed below with the reason.' : 'Every file was processed.'}
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel={okCount > 1 ? 'Download all (ZIP)' : 'Download PDF'}
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        >
          <ul className="max-h-72 space-y-1.5 overflow-auto text-left" data-batch-results>
            {items.map((item, index) => item && (
              <li key={index} className="flex items-center gap-2 rounded-lg border border-gray-100 px-3 py-2 text-sm">
                {item.ok ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Done" /> : <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-label="Failed" />}
                <span className="min-w-0 flex-1 truncate" title={item.name}>{item.name}</span>
                {item.ok ? (
                  <>
                    <span className="shrink-0 tabular-nums text-xs text-gray-500">{action === 'compress' ? `${formatBytes(item.before)} → ${formatBytes(item.after ?? 0)}` : formatBytes(item.after ?? 0)}</span>
                    <button type="button" aria-label={`Download ${item.filename}`} onClick={() => void downloadBlob(item.blob!, item.filename!)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-gray-500 hover:bg-gray-100"><Download className="h-4 w-4" /></button>
                  </>
                ) : (
                  <span className="max-w-[55%] shrink-0 text-xs text-red-700">{item.message}</span>
                )}
              </li>
            ))}
          </ul>
        </ResultSuccessCard>
      )}

      {runner.stage === 'idle' && (
        <div className="space-y-5">
          <DropZone multiple compact={files.length > 0} accept=".pdf,application/pdf" title={files.length ? 'Add more PDFs' : 'Drop your PDFs'} subtitle="Every file is processed on your device" buttonLabel="Select PDFs" onFilesSelected={addFiles} />
          {files.length > 0 && (
            <>
              <div className="rounded-2xl border border-gray-200 bg-white">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 text-sm">
                  <span className="font-semibold text-gray-800">{files.length} file{files.length === 1 ? '' : 's'} · {formatBytes(files.reduce((s, f) => s + f.size, 0))}</span>
                  <button type="button" onClick={() => setFiles([])} className="text-xs font-semibold text-gray-500 hover:text-red-600">Remove all</button>
                </div>
                <ul className="max-h-60 divide-y divide-gray-100 overflow-auto" data-batch-files>
                  {files.map((file, index) => (
                    <li key={`${file.name}-${index}`} className="flex items-center gap-3 px-4 py-2 text-sm">
                      <FileText className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate" title={file.name}>{file.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-gray-500">{formatBytes(file.size)}</span>
                      <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((c) => c.filter((_, i) => i !== index))} className="grid h-8 w-8 place-items-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                <div>
                  <FieldLabel>What to do with every file</FieldLabel>
                  <Segmented<BatchAction> label="Batch action" value={action} onChange={setAction} options={ACTIONS} />
                </div>
                {action === 'compress' && (
                  <div>
                    <FieldLabel>Compression</FieldLabel>
                    <Segmented<CompressionPreset> label="Compression level" value={preset} onChange={setPreset} options={[{ id: 'best', label: 'Light' }, { id: 'recommended', label: 'Recommended' }, { id: 'extreme', label: 'Strong' }]} />
                  </div>
                )}
                {action === 'watermark' && (
                  <label className="block text-sm font-semibold text-gray-800">Watermark text<input value={watermarkText} maxLength={60} onChange={(e) => setWatermarkText(e.target.value)} className={inputClass} /></label>
                )}
                {action === 'page-numbers' && (
                  <div>
                    <FieldLabel>Position</FieldLabel>
                    <Segmented<NumberPosition> label="Page number position" value={position} onChange={setPosition} options={[{ id: 'bottom-center', label: 'Bottom center' }, { id: 'bottom-right', label: 'Bottom right' }, { id: 'top-right', label: 'Top right' }]} />
                  </div>
                )}
                {action === 'rotate' && (
                  <div>
                    <FieldLabel>Rotate every page</FieldLabel>
                    <Segmented<string> label="Rotation" value={String(rotate)} onChange={(v) => setRotate(Number(v) as 90 | 180 | 270)} options={[{ id: '90', label: '90° right' }, { id: '180', label: '180°' }, { id: '270', label: '90° left' }]} />
                  </div>
                )}
                {action === 'protect' && (
                  <label className="block text-sm font-semibold text-gray-800">Password for every file<input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} /><span className="mt-1 block text-xs font-normal text-gray-500">Keep it safe: the files cannot be opened without it.</span></label>
                )}
              </div>
              {problem && (
                <p className="text-sm text-amber-700" role="status">
                  {problem}{' '}
                  {!premium && /Premium/.test(problem) && <Link to="/pricing" className="font-semibold text-brand underline">See Premium</Link>}
                </p>
              )}
              {!problem && !premium && <p className="text-xs text-gray-500">Free plan: up to {FREE_LIMITS.batchFiles} files per batch. <Link to="/pricing" className="font-semibold text-brand hover:underline">Premium: up to {PREMIUM_LIMITS.batchFiles}</Link>.</p>}
              <div className="flex justify-center">
                <PrimaryButton onClick={() => void run()} disabled={Boolean(problem)}>Process {files.length} file{files.length === 1 ? '' : 's'}</PrimaryButton>
              </div>
            </>
          )}
        </div>
      )}
    </ToolShell>
  );
}
