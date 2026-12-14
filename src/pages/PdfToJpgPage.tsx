import { useEffect, useRef, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import {
  createJpgsZip,
  downloadBlob,
  formatBytes,
  inspectPdfFile,
  isAbortError,
  pdfToJpgPages,
  shareFileOrLink,
  type InspectedPdf,
  type RenderedJpgPage,
} from '../utils/pdfEngine';
import { trackToolRun } from '../utils/analytics';

type Stage = 'idle' | 'processing' | 'done';

export default function PdfToJpgPage() {
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [readingFile, setReadingFile] = useState(false);
  const [quality, setQuality] = useState<'normal' | 'high'>('high');

  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<
    { message: string; name?: string; details?: string; code?: string } | string | null
  >(null);
  const [pages, setPages] = useState<RenderedJpgPage[]>([]);
  const [zipping, setZipping] = useState(false);

  const pagesRef = useRef<RenderedJpgPage[]>([]);
  pagesRef.current = pages;
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      for (const p of pagesRef.current) {
        URL.revokeObjectURL(p.url);
      }
    };
  }, []);

  const handleFileSelected = async (incoming: File[]) => {
    if (incoming.length === 0) return;
    setError(null);
    setReadingFile(true);
    try {
      const inspected = await inspectPdfFile(incoming[0]);
      setPdf(inspected);
    } catch (err: any) {
      setError({
        message: err.userMessage || err.message || 'Could not open PDF file.',
        name: err.code ? `pdf-to-jpg / ${err.stage || 'VALIDATE'} / ${err.code}` : 'pdf-to-jpg / VALIDATE / INVALID_PDF',
        details: err.cause instanceof Error ? err.cause.message : String(err.cause || err.message || err),
        code: err.code,
      });
    } finally {
      setReadingFile(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setProgress(0);
    setProgressLabel('');
  };

  const handleConvert = async () => {
    if (!pdf) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    for (const p of pages) {
      URL.revokeObjectURL(p.url);
    }
    setPages([]);

    setError(null);
    setStage('processing');
    setProgress(5);
    setProgressLabel(`Rendering pages at ${quality === 'high' ? '3x' : '2x'} resolution...`);

    try {
      const rendered = await pdfToJpgPages(
        pdf,
        quality,
        (pct, label) => {
          setProgress(pct);
          setProgressLabel(label);
        },
        controller.signal
      );
      setPages(rendered);
      setStage('done');
      trackToolRun('pdf-to-jpg', 1, rendered.length);
    } catch (err: any) {
      if (isAbortError(err)) return;
      setError({
        message: err.userMessage || err.message || 'Failed to convert PDF to JPG.',
        name: err.code ? `pdf-to-jpg / ${err.stage || 'RENDER'} / ${err.code}` : 'pdf-to-jpg / RENDER / UNKNOWN',
        details: err.cause instanceof Error ? err.cause.message : String(err.cause || err.message || err),
        code: err.code,
      });
      setStage('idle');
    } finally {
      abortRef.current = null;
    }
  };

  const handleDownloadAllZip = async () => {
    if (pages.length === 0) return;
    setZipping(true);
    try {
      const zipBlob = await createJpgsZip(pages);
      await downloadBlob(zipBlob, 'pdf-images.zip');
    } catch {
      setError('Failed to create ZIP archive. You can still download individual pages below.');
    } finally {
      setZipping(false);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    for (const p of pages) {
      URL.revokeObjectURL(p.url);
    }
    setPages([]);
    setPdf(null);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setStage('idle');
  };

  const totalImageBytes = pages.reduce((sum, p) => sum + p.size, 0);

  const handleShare = async () => {
    if (pages.length === 1) {
      return shareFileOrLink(pages[0].blob, pages[0].filename);
    }
    try {
      const zipBlob = await createJpgsZip(pages);
      return shareFileOrLink(zipBlob, 'pdf-images.zip');
    } catch {
      setError('Failed to prepare ZIP for sharing. Please download individual pages or the ZIP archive.');
      return { success: false, method: 'fallback' as const };
    }
  };

  return (
    <ToolShell
      tool={TOOLS_CONTENT['pdf-to-jpg']}
      path="/pdf-to-jpg"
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

      {stage === 'done' && pages.length > 0 && (
        <ResultSuccessCard
          title="Your JPG images are ready!"
          subtitle={`${pages.length} page${pages.length === 1 ? '' : 's'} rendered at ${quality === 'high' ? '3x' : '2x'} scale`}
          details={`Total size: ${formatBytes(totalImageBytes)}`}
          downloadLabel={
            zipping
              ? 'Creating ZIP...'
              : pages.length === 1
                ? 'Download page-1.jpg'
                : 'Download all as ZIP (pdf-images.zip)'
          }
          showPreview={false}
          showShare={true}
          onShare={handleShare}
          onDownload={() => {
            if (pages.length === 1) {
              void downloadBlob(pages[0].blob, pages[0].filename);
            } else {
              void handleDownloadAllZip();
            }
          }}
          onReset={handleReset}
        >
          <div className="border-t border-gray-200 pt-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              Rendered pages ({pages.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {pages.map((page) => (
                <div
                  key={page.pageNumber}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[3/4] w-full rounded-lg overflow-hidden bg-white border border-gray-200 mb-2.5 flex items-center justify-center">
                      <img
                        src={page.url}
                        alt={`Page ${page.pageNumber} rendered as JPG`}
                        width={page.width}
                        height={page.height}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-3 tabular-nums">
                      <span className="font-semibold text-gray-900">{page.filename}</span>
                      <span>
                        {page.width}×{page.height} · {formatBytes(page.size)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void downloadBlob(page.blob, page.filename);
                    }}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:border-brand-tint-border hover:text-brand transition-colors"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>Download {page.filename}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </ResultSuccessCard>
      )}

      {stage === 'idle' && (
        <div>
          {!pdf ? (
            <DropZone
              accept=".pdf,application/pdf"
              title="Drop a PDF file here to convert pages to JPG"
              subtitle="Every page renders cleanly at 2x resolution"
              buttonLabel="Select PDF file"
              busy={readingFile}
              onFilesSelected={handleFileSelected}
            />
          ) : (
            <div className="space-y-6">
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
                  aria-label="Remove PDF"
                  className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 inline-flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>

              <div>
                <h2 className="text-sm font-semibold text-gray-900 mb-3">Output image quality</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'normal' as const,
                      title: 'Normal quality',
                      desc: '2x scale · 85% JPEG · Smaller image files for web and chat',
                    },
                    {
                      id: 'high' as const,
                      title: 'High quality',
                      desc: '3x scale · 95% JPEG · Crisper text and charts for slides and print',
                    },
                  ].map((option) => {
                    const selected = quality === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setQuality(option.id)}
                        aria-pressed={selected}
                        className={`text-left rounded-xl border p-4 min-h-[44px] transition-all ${
                          selected
                            ? 'border-brand bg-brand-tint ring-2 ring-brand/20'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <p className="font-semibold text-sm text-gray-900">{option.title}</p>
                        <p className="text-xs text-gray-600 mt-1">{option.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleConvert}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-brand text-white font-semibold text-base shadow-sm hover:bg-brand-hover active:bg-brand-pressed transition-colors"
                >
                  Convert to JPG
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
