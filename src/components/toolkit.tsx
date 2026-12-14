import { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { formatBytes, isAbortError } from '../utils/pdfEngine';

export type ToolError = { message: string; name?: string; details?: string; code?: string } | string | null;

export function toToolError(toolKey: string, err: unknown, fallback: string): ToolError {
  const e = err as { userMessage?: string; message?: string; code?: string; stage?: string; cause?: unknown };
  return {
    message: e?.userMessage || e?.message || fallback,
    name: e?.code ? `${toolKey} / ${e.stage || 'BUILD_OUTPUT'} / ${e.code}` : `${toolKey} / BUILD_OUTPUT / UNKNOWN`,
    details: e?.cause instanceof Error ? e.cause.message : String(e?.cause || e?.message || err),
    code: e?.code,
  };
}

export interface ToolResult {
  blob: Blob;
  filename: string;
}

/**
 * Shared processing state for single-output tools: progress, cancel, errors
 * and the finished file. Keeps every tool page consistent.
 */
export function useToolRunner(toolKey: string) {
  const [stage, setStage] = useState<'idle' | 'processing' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [label, setLabel] = useState('');
  const [error, setError] = useState<ToolError>(null);
  const [result, setResult] = useState<ToolResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(
    async (
      work: (onProgress: (pct: number, text: string) => void, signal: AbortSignal) => Promise<ToolResult>,
      fallbackMessage: string
    ): Promise<boolean> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setError(null);
      setStage('processing');
      setProgress(3);
      setLabel('Starting...');
      try {
        const out = await work(
          (pct, text) => {
            setProgress(pct);
            setLabel(text);
          },
          controller.signal
        );
        if (controller.signal.aborted) return false;
        setResult(out);
        setStage('done');
        return true;
      } catch (err) {
        if (isAbortError(err)) return false;
        setError(toToolError(toolKey, err, fallbackMessage));
        setStage('idle');
        return false;
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [toolKey]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setProgress(0);
    setLabel('');
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStage('idle');
    setResult(null);
    setError(null);
    setProgress(0);
    setLabel('');
  }, []);

  /** Go back to the options screen keeping the loaded file. */
  const backToEdit = useCallback(() => {
    setStage('idle');
    setResult(null);
  }, []);

  return { stage, progress, label, error, setError, result, run, cancel, reset, backToEdit };
}

export function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: 'application/pdf' });
}

export function outputName(original: string, suffix: string, ext = 'pdf'): string {
  const base = original.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}\s._-]+/gu, '').trim() || 'document';
  return `${base}-${suffix}.${ext}`;
}

export function SelectedFileBar({
  name,
  size,
  meta,
  thumbnailUrl,
  onRemove,
}: {
  name: string;
  size: number;
  meta?: string;
  thumbnailUrl?: string;
  onRemove: () => void;
}) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={`Preview of ${name}`}
            width={44}
            height={56}
            className="w-11 h-14 object-cover rounded-lg border border-gray-200 bg-white shrink-0"
          />
        ) : null}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{name}</p>
          <p className="text-xs text-gray-500 tabular-nums mt-0.5">
            {formatBytes(size)}
            {meta ? ` · ${meta}` : ''}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label="Remove file and choose another"
        className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-200 inline-flex items-center gap-1.5 shrink-0 transition-colors"
      >
        <Trash2 className="w-4 h-4" aria-hidden="true" />
        <span>Remove</span>
      </button>
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded-xl bg-brand text-white font-semibold text-base shadow-sm hover:bg-brand-hover active:bg-brand-pressed disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  );
}

export function FieldLabel({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-gray-800 mb-1.5">
      {children}
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: NoInfer<T>; label: string }[];
  onChange: (v: NoInfer<T>) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-[40px] px-3.5 rounded-xl text-sm font-medium border transition-colors ${
            value === o.id
              ? 'bg-brand text-white border-brand'
              : 'bg-white text-gray-700 border-gray-300 hover:border-gray-400'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
