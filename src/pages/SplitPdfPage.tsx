import { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, Check, AlertTriangle } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { PdfMetadataPreview } from '../components/PdfMetadataPreview';
import {
  downloadBlob,
  formatBytes,
  inspectPdfFile,
  isAbortError,
  parsePageRanges,
  renderSplitThumbnails,
  splitPdfFile,
  type InspectedPdf,
  type PageThumbnail,
} from '../utils/pdfEngine';
import { trackToolRun } from '../utils/analytics';

type Stage = 'idle' | 'processing' | 'done';
type SplitMode = 'ranges' | 'every-page' | 'every-n';

const MAX_THUMBNAIL_PREVIEW = 48;

export default function SplitPdfPage() {
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [readingFile, setReadingFile] = useState(false);
  const [thumbnails, setThumbnails] = useState<PageThumbnail[]>([]);
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangeInput, setRangeInput] = useState('1');
  const [combineRanges, setCombineRanges] = useState(false);
  const [chunkInput, setChunkInput] = useState('2');

  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<
    { message: string; name?: string; details?: string; code?: string } | string | null
  >(null);
  const [result, setResult] = useState<{
    blob: Blob;
    filename: string;
    isZip: boolean;
    outputCount: number;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!pdf) {
      setThumbnails([]);
      return;
    }

    const controller = new AbortController();
    setThumbnails([]);

    renderSplitThumbnails(
      pdf.file,
      MAX_THUMBNAIL_PREVIEW,
      (thumb) => {
        setThumbnails((prev) => [...prev, thumb]);
      },
      controller.signal
    ).catch(() => {
      // Ignore abort or preview failures; page count & splitting still work
    });

    return () => {
      controller.abort();
    };
  }, [pdf]);

  const handleFileSelected = async (incoming: File[]) => {
    if (incoming.length === 0) return;
    setError(null);
    setReadingFile(true);
    try {
      const inspected = await inspectPdfFile(incoming[0]);
      setPdf(inspected);
      setRangeInput(inspected.pageCount > 1 ? `1-${Math.min(3, inspected.pageCount)}` : '1');
      setChunkInput(String(Math.min(2, inspected.pageCount)));
    } catch (err: any) {
      setError({
        message: err.userMessage || err.message || 'Could not open PDF file.',
        name: err.code ? `split / ${err.stage || 'VALIDATE'} / ${err.code}` : 'split / VALIDATE / INVALID_PDF',
        details: err.cause instanceof Error ? err.cause.message : String(err.cause || err.message || err),
        code: err.code,
      });
    } finally {
      setReadingFile(false);
    }
  };

  const rangeValidation = useMemo(() => {
    if (!pdf) return { valid: false, groups: [], allPages: [] as number[], error: '' };
    return parsePageRanges(rangeInput, pdf.pageCount);
  }, [pdf, rangeInput]);

  const chunkValidation = useMemo(() => {
    if (!pdf) return { valid: false, value: 0, error: '' };
    const trimmed = chunkInput.trim();
    const num = Number(trimmed);
    if (!trimmed || !Number.isInteger(num) || num < 1) {
      return {
        valid: false,
        value: 0,
        error: 'Pages per file must be an integer of at least 1.',
      };
    }
    if (num > pdf.pageCount) {
      return {
        valid: false,
        value: num,
        error: `Pages per file cannot exceed ${pdf.pageCount} (total pages in document).`,
      };
    }
    return { valid: true, value: num, error: '' };
  }, [pdf, chunkInput]);

  const selectedPageSet = useMemo(() => new Set(rangeValidation.allPages), [rangeValidation]);

  const toggleThumbnailPage = (pageNum: number) => {
    if (mode !== 'ranges' || !pdf) return;
    const nextSet = new Set(rangeValidation.valid ? rangeValidation.allPages : []);
    if (nextSet.has(pageNum)) {
      nextSet.delete(pageNum);
    } else {
      nextSet.add(pageNum);
    }
    const sorted = Array.from(nextSet).sort((a, b) => a - b);
    if (sorted.length === 0) {
      setRangeInput('');
      return;
    }
    const tokens: string[] = [];
    let start = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === prev + 1) {
        prev = sorted[i];
      } else {
        tokens.push(start === prev ? `${start}` : `${start}-${prev}`);
        start = sorted[i];
        prev = sorted[i];
      }
    }
    tokens.push(start === prev ? `${start}` : `${start}-${prev}`);
    setRangeInput(tokens.join(', '));
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setProgress(0);
    setProgressLabel('');
  };

  const handleSplit = async () => {
    if (!pdf) return;
    setError(null);

    if (mode === 'ranges' && !rangeValidation.valid) {
      setError(rangeValidation.error || 'Please enter valid page ranges.');
      return;
    }
    if (mode === 'every-n' && !chunkValidation.valid) {
      setError(chunkValidation.error || 'Please enter a valid number of pages per file.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStage('processing');
    setProgress(10);
    setProgressLabel('Reading document pages...');

    try {
      const splitResult = await splitPdfFile(
        pdf,
        mode === 'ranges'
          ? { mode: 'ranges', rangeInput, combineRanges }
          : mode === 'every-page'
            ? { mode: 'every-page' }
            : { mode: 'every-n', chunkSize: chunkValidation.value },
        (pct, label) => {
          setProgress(pct);
          setProgressLabel(label);
        },
        controller.signal
      );
      setResult(splitResult);
      setStage('done');
      trackToolRun('split-pdf', 1, pdf.pageCount);
    } catch (err: any) {
      if (isAbortError(err)) return;
      setError({
        message: err.userMessage || err.message || 'Failed to split PDF.',
        name: err.code ? `split / ${err.stage || 'BUILD_OUTPUT'} / ${err.code}` : 'split / BUILD_OUTPUT / UNKNOWN',
        details: err.cause instanceof Error ? err.cause.message : String(err.cause || err.message || err),
        code: err.code,
      });
      setStage('idle');
    } finally {
      abortRef.current = null;
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setPdf(null);
    setThumbnails([]);
    setResult(null);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setStage('idle');
  };

  const expectedOutputsCount = useMemo(() => {
    if (!pdf) return 0;
    if (mode === 'every-page') return pdf.pageCount;
    if (mode === 'every-n') {
      if (!chunkValidation.valid) return 0;
      return Math.ceil(pdf.pageCount / chunkValidation.value);
    }
    if (!rangeValidation.valid) return 0;
    return combineRanges ? 1 : rangeValidation.groups.length;
  }, [pdf, mode, chunkValidation, rangeValidation, combineRanges]);

  return (
    <ToolShell
      tool={TOOLS_CONTENT.split}
      path="/split-pdf"
      error={error}
      onClearError={() => setError(null)}
    >
      {stage === 'processing' && (
        <ProcessingProgress
          progress={progress}
          label={progressLabel}
          onCancel={handleCancel}
        />
      )}

      {stage === 'done' && result && (
        <ResultSuccessCard
          title="Your PDF is split!"
          subtitle={
            result.isZip
              ? `${result.outputCount} PDF files (split-1.pdf to split-${result.outputCount}.pdf) packaged into a ZIP archive`
              : 'Your extracted PDF file is ready to download'
          }
          details={`${result.filename} · ${formatBytes(result.blob.size)}`}
          downloadLabel={result.isZip ? 'Download ZIP' : 'Download PDF'}
          fileBlob={result.blob}
          filename={result.filename}
          onDownload={() => {
            void downloadBlob(result.blob, result.filename);
          }}
          onReset={handleReset}
        />
      )}

      {stage === 'idle' && (
        <div>
          {!pdf ? (
            <DropZone
              accept=".pdf,application/pdf"
              title="Drop a PDF file here to split or extract pages"
              subtitle="Supports any standard, unencrypted PDF"
              buttonLabel="Select PDF file"
              busy={readingFile}
              onFilesSelected={handleFileSelected}
            />
          ) : (
            <div className="space-y-6">
              {/* Selected file bar */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={pdf.thumbnailUrl}
                    alt={`Cover preview of ${pdf.name}`}
                    width={44}
                    height={56}
                    className="w-11 h-14 object-cover rounded-lg border border-gray-200 bg-white shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{pdf.name}</p>
                    <p className="text-xs text-gray-500 tabular-nums mt-0.5">
                      {formatBytes(pdf.size)} · {pdf.pageCount} page
                      {pdf.pageCount === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Remove PDF and choose another"
                  className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>

              <PdfMetadataPreview file={pdf.file} />

              {/* Mode Tabs */}
              <div
                role="tablist"
                aria-label="Split mode"
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-gray-100 rounded-xl"
              >
                {[
                  { id: 'ranges' as const, label: 'Extract page ranges' },
                  { id: 'every-page' as const, label: 'Split every page' },
                  { id: 'every-n' as const, label: 'Split every N pages' },
                ].map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setMode(tab.id)}
                      className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-white text-brand-hover shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Mode Panel */}
              {mode === 'ranges' && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="page-range-input"
                      className="block text-sm font-medium text-gray-900 mb-1.5"
                    >
                      Pages or ranges to extract (1–{pdf.pageCount})
                    </label>
                    <input
                      id="page-range-input"
                      type="text"
                      value={rangeInput}
                      onChange={(e) => setRangeInput(e.target.value)}
                      placeholder="e.g. 1-3, 5, 8-10"
                      className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-sm bg-white ${
                        rangeInput.trim() && !rangeValidation.valid
                          ? 'border-error-border bg-error-bg/40'
                          : 'border-gray-300'
                      }`}
                    />
                    {rangeInput.trim() && !rangeValidation.valid ? (
                      <div className="mt-2 rounded-xl bg-error-bg border border-error-border px-3.5 py-2.5 text-xs text-error-text flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <span className="font-semibold">Something went wrong: </span>
                          <span>{rangeValidation.error}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-xs text-gray-500">
                        Separate ranges with commas (e.g. 1-3, 5). Click thumbnails below to toggle
                        pages.
                      </p>
                    )}
                  </div>

                  {rangeValidation.valid && rangeValidation.groups.length > 1 && (
                    <label className="inline-flex items-center gap-2.5 min-h-[44px] text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={combineRanges}
                        onChange={(e) => setCombineRanges(e.target.checked)}
                        className="w-4 h-4 rounded accent-brand"
                      />
                      <span>Combine all selected ranges into one single PDF file</span>
                    </label>
                  )}
                </div>
              )}

              {mode === 'every-page' && (
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-700">
                  Every page will be saved as its own PDF file ({pdf.pageCount} separate PDF
                  {pdf.pageCount === 1 ? '' : 's'} named{' '}
                  <code>split-1.pdf</code> through <code>split-{pdf.pageCount}.pdf</code>),
                  downloaded together in a ZIP archive.
                </div>
              )}

              {mode === 'every-n' && (
                <div className="max-w-sm">
                  <label
                    htmlFor="chunk-size-input"
                    className="block text-sm font-medium text-gray-900 mb-1.5"
                  >
                    Number of pages per file
                  </label>
                  <input
                    id="chunk-size-input"
                    type="number"
                    min={1}
                    max={pdf.pageCount}
                    value={chunkInput}
                    onChange={(e) => setChunkInput(e.target.value)}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-sm bg-white tabular-nums ${
                      !chunkValidation.valid
                        ? 'border-error-border bg-error-bg/40'
                        : 'border-gray-300'
                    }`}
                  />
                  {!chunkValidation.valid ? (
                    <div className="mt-2 rounded-xl bg-error-bg border border-error-border px-3.5 py-2.5 text-xs text-error-text flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <span className="font-semibold">Something went wrong: </span>
                        <span>{chunkValidation.error}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-gray-500 tabular-nums">
                      Creates {expectedOutputsCount} PDF file{expectedOutputsCount === 1 ? '' : 's'}
                      {expectedOutputsCount > 1
                        ? ` (split-1.pdf to split-${expectedOutputsCount}.pdf in a ZIP)`
                        : ''}
                      .
                    </p>
                  )}
                </div>
              )}

              {/* Page Thumbnails Grid */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold text-gray-900">
                    Page previews
                    {pdf.pageCount > MAX_THUMBNAIL_PREVIEW && (
                      <span className="font-normal text-gray-500 ml-1.5">
                        (showing first {MAX_THUMBNAIL_PREVIEW} of {pdf.pageCount} pages)
                      </span>
                    )}
                  </h2>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3 max-h-[420px] overflow-y-auto p-1">
                  {Array.from(
                    { length: Math.min(pdf.pageCount, MAX_THUMBNAIL_PREVIEW) },
                    (_, i) => i + 1
                  ).map((pageNum) => {
                    const thumb = thumbnails.find((t) => t.pageNumber === pageNum);
                    const isSelected = mode === 'ranges' && selectedPageSet.has(pageNum);

                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => toggleThumbnailPage(pageNum)}
                        disabled={mode !== 'ranges'}
                        aria-pressed={mode === 'ranges' ? isSelected : undefined}
                        aria-label={`Page ${pageNum}`}
                        className={`relative rounded-xl border p-2 text-center transition-all ${
                          mode === 'ranges'
                            ? 'cursor-pointer hover:border-brand-tint-border'
                            : 'cursor-default'
                        } ${
                          isSelected
                            ? 'border-brand bg-brand-tint ring-2 ring-brand/20'
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-brand text-white flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                        )}
                        <div className="aspect-[3/4] w-full rounded-lg overflow-hidden bg-white border border-gray-200 flex items-center justify-center">
                          {thumb ? (
                            <img
                              src={thumb.dataUrl}
                              alt={`PDF page ${pageNum}`}
                              width={180}
                              height={240}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-xs text-gray-400 tabular-nums">{pageNum}</span>
                          )}
                        </div>
                        <span className="mt-1.5 block text-xs font-medium text-gray-700 tabular-nums">
                          Page {pageNum}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Footer */}
              <div className="pt-2 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-sm text-gray-600 tabular-nums">
                  {expectedOutputsCount > 1
                    ? `Output: ${expectedOutputsCount} PDFs in a ZIP archive`
                    : expectedOutputsCount === 1
                      ? 'Output: 1 PDF file'
                      : 'Enter a valid page selection to continue'}
                </p>
                <button
                  type="button"
                  onClick={handleSplit}
                  disabled={expectedOutputsCount === 0}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-brand text-white font-semibold text-base shadow-sm hover:bg-brand-hover active:bg-brand-pressed disabled:opacity-50 disabled:pointer-events-none transition-colors"
                >
                  Split PDF
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
