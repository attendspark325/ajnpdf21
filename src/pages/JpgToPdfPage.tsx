import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, Reorder } from 'framer-motion';
import {
  RotateCw,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Plus,
} from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import {
  downloadBlob,
  formatBytes,
  imagesToPdf,
  inspectImageFile,
  isAbortError,
  type ImageItem,
  type ImageMargin,
  type ImageOrientation,
  type ImagePageSize,
} from '../utils/pdfEngine';
import { trackToolRun } from '../utils/analytics';

type Stage = 'idle' | 'processing' | 'done';

export default function JpgToPdfPage() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [readingFiles, setReadingFiles] = useState(false);
  const [pageSize, setPageSize] = useState<ImagePageSize>('a4');
  const [orientation, setOrientation] = useState<ImageOrientation>('auto');
  const [margin, setMargin] = useState<ImageMargin>('small');

  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState<
    { message: string; name?: string; details?: string; code?: string } | string | null
  >(null);
  const [result, setResult] = useState<{
    blob: Blob;
    filename: string;
    pageCount: number;
    size: number;
  } | null>(null);

  const imagesRef = useRef<ImageItem[]>([]);
  imagesRef.current = images;
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      for (const item of imagesRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleFilesSelected = async (incoming: File[]) => {
    setError(null);
    setReadingFiles(true);
    const added: ImageItem[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      try {
        const inspected = await inspectImageFile(file);
        added.push(inspected);
      } catch (err: any) {
        const msg = err.userMessage || err.message || 'Could not read image file.';
        errors.push(`"${file.name}": ${msg}`);
      }
    }

    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
    }
    if (errors.length > 0) {
      setError({
        message: errors.join(' | '),
        name: 'jpg-to-pdf / VALIDATE / UNSUPPORTED_TYPE',
        details: errors.join('; '),
      });
    }
    setReadingFiles(false);
  };

  const rotateImage = (id: string) => {
    setImages((prev) =>
      prev.map((img) =>
        img.id === id
          ? { ...img, rotation: (((img.rotation + 90) % 360) as 0 | 90 | 180 | 270) }
          : img
      )
    );
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((img) => img.id !== id);
    });
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setProgress(0);
    setProgressLabel('');
  };

  const handleConvert = async () => {
    if (images.length === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setError(null);
    setStage('processing');
    setProgress(5);
    setProgressLabel('Preparing images...');

    try {
      const output = await imagesToPdf(
        images,
        { pageSize, orientation, margin },
        (pct, label) => {
          setProgress(pct);
          setProgressLabel(label);
        },
        controller.signal
      );
      const blob = new Blob([new Uint8Array(output.bytes)], { type: 'application/pdf' });
      setResult({
        blob,
        filename: output.filename,
        pageCount: output.pageCount,
        size: blob.size,
      });
      setStage('done');
      trackToolRun('jpg-to-pdf', images.length, output.pageCount);
    } catch (err: any) {
      if (isAbortError(err)) return;
      setError({
        message: err.userMessage || err.message || 'Failed to convert images to PDF.',
        name: err.code ? `jpg-to-pdf / ${err.stage || 'BUILD_OUTPUT'} / ${err.code}` : 'jpg-to-pdf / BUILD_OUTPUT / UNKNOWN',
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
    for (const img of images) {
      URL.revokeObjectURL(img.previewUrl);
    }
    setImages([]);
    setResult(null);
    setError(null);
    setProgress(0);
    setProgressLabel('');
    setStage('idle');
  };

  return (
    <ToolShell
      tool={TOOLS_CONTENT['jpg-to-pdf']}
      path="/jpg-to-pdf"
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
          title="Your images are converted to PDF!"
          subtitle={`${result.pageCount} image${result.pageCount === 1 ? '' : 's'} formatted into ${result.filename}`}
          details={`${result.filename} · ${formatBytes(result.size)}`}
          downloadLabel="Download images.pdf"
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
          {images.length === 0 ? (
            <DropZone
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
              multiple
              title="Drop JPG, PNG, or WebP images here"
              subtitle="Combine photos and screenshots into one PDF"
              buttonLabel="Select images"
              busy={readingFiles}
              onFilesSelected={handleFilesSelected}
            />
          ) : (
            <div className="space-y-6">
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200">
                <p className="text-sm font-medium text-gray-700 tabular-nums">
                  {images.length} image{images.length === 1 ? '' : 's'} selected
                </p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer transition-colors">
                    <Plus className="w-4 h-4 text-brand" aria-hidden="true" />
                    <span>Add images</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
                      multiple
                      className="sr-only"
                      disabled={readingFiles}
                      onChange={(e) => {
                        if (e.target.files) {
                          void handleFilesSelected(Array.from(e.target.files));
                        }
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                  >
                    Clear all
                  </button>
                </div>
              </div>

              {/* Layout Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-50 border border-gray-200 rounded-xl p-4">
                <div>
                  <label
                    htmlFor="page-size-select"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Page size
                  </label>
                  <select
                    id="page-size-select"
                    value={pageSize}
                    onChange={(e) => setPageSize(e.target.value as ImagePageSize)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-gray-300 bg-white text-sm text-gray-900"
                  >
                    <option value="a4">A4 (210 × 297 mm)</option>
                    <option value="letter">US Letter (8.5 × 11 in)</option>
                    <option value="fit">Fit to image size</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="orientation-select"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Orientation
                  </label>
                  <select
                    id="orientation-select"
                    value={orientation}
                    disabled={pageSize === 'fit'}
                    onChange={(e) => setOrientation(e.target.value as ImageOrientation)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-gray-300 bg-white text-sm text-gray-900 disabled:opacity-50"
                  >
                    <option value="auto">Auto (match image)</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="margin-select"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Margin
                  </label>
                  <select
                    id="margin-select"
                    value={margin}
                    onChange={(e) => setMargin(e.target.value as ImageMargin)}
                    className="w-full min-h-[44px] px-3 rounded-xl border border-gray-300 bg-white text-sm text-gray-900"
                  >
                    <option value="none">No margin</option>
                    <option value="small">Small margin</option>
                    <option value="big">Big margin</option>
                  </select>
                </div>
              </div>

              {/* Reorderable Image List */}
              <Reorder.Group
                axis="y"
                values={images}
                onReorder={setImages}
                className="space-y-2.5"
              >
                <AnimatePresence initial={false}>
                  {images.map((item, idx) => (
                    <Reorder.Item
                      key={item.id}
                      value={item}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.18 }}
                      className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 sm:p-3 flex items-center gap-2 sm:gap-3 select-none"
                    >
                      <span
                        className="text-gray-400 cursor-grab active:cursor-grabbing p-0.5 sm:p-1 shrink-0"
                        aria-hidden="true"
                      >
                        <GripVertical className="w-4 h-4 sm:w-5 sm:h-5" />
                      </span>

                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg border border-gray-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                        <img
                          src={item.previewUrl}
                          alt={`Preview of ${item.name}`}
                          width={56}
                          height={56}
                          style={{ transform: `rotate(${item.rotation}deg)` }}
                          className="max-w-full max-h-full object-contain transition-transform duration-200"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5 tabular-nums truncate">
                          {item.width} × {item.height}px · {formatBytes(item.size)}
                          {item.rotation !== 0 ? ` · ${item.rotation}°` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => rotateImage(item.id)}
                          aria-label={`Rotate ${item.name} 90 degrees`}
                          title="Rotate 90°"
                          className="min-h-[40px] min-w-[36px] sm:min-h-[44px] sm:min-w-[42px] inline-flex items-center justify-center rounded-lg text-gray-700 hover:bg-gray-200 transition-colors"
                        >
                          <RotateCw className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${item.name} up`}
                          className="min-h-[40px] min-w-[34px] sm:min-h-[44px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-200 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ArrowUp className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveImage(idx, 1)}
                          disabled={idx === images.length - 1}
                          aria-label={`Move ${item.name} down`}
                          className="min-h-[40px] min-w-[34px] sm:min-h-[44px] sm:min-w-[38px] inline-flex items-center justify-center rounded-lg text-gray-600 hover:bg-gray-200 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        >
                          <ArrowDown className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeImage(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="min-h-[40px] min-w-[36px] sm:min-h-[44px] sm:min-w-[42px] inline-flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </Reorder.Item>
                  ))}
                </AnimatePresence>
              </Reorder.Group>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleConvert}
                  disabled={images.length === 0 || readingFiles}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-xl bg-brand text-white font-semibold text-base shadow-sm hover:bg-brand-hover active:bg-brand-pressed disabled:opacity-50 disabled:pointer-events-none transition-colors"
                >
                  Convert to PDF
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
