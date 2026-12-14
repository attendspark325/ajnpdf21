import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Loader2 } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { clearSharedFile, fileMatchesAccept, hasSharedFlag, peekSharedFile, removeSharedFlagFromUrl } from '../utils/sharedFile';

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  title: string;
  subtitle: string;
  buttonLabel: string;
  busy?: boolean;
  compact?: boolean;
  onFilesSelected: (files: File[]) => void;
}

export function DropZone({
  accept,
  multiple = false,
  title,
  subtitle,
  buttonLabel,
  busy = false,
  compact = false,
  onFilesSelected,
}: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // A file shared from another app (installed PWA share target) opens here directly.
  useEffect(() => {
    if (!hasSharedFlag()) return;
    let cancelled = false;
    void (async () => {
      const shared = await peekSharedFile();
      if (cancelled || !shared || !fileMatchesAccept(shared, accept)) return;
      await clearSharedFile();
      removeSharedFlagFromUrl();
      onFilesSelected([shared]);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(multiple ? files : [files[0]]);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={title}
      onClick={() => !busy && inputRef.current?.click()}
      onKeyDown={(e) => {
        if (!busy && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) setIsDragging(true);
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (!busy) {
          handleFiles(e.dataTransfer.files);
        }
      }}
      className={`relative rounded-2xl border-2 border-dashed transition-colors text-center select-none ${
        compact ? 'p-4 sm:p-6' : 'px-4 py-8 sm:px-8 sm:py-14'
      } ${
        isDragging || busy
          ? 'border-brand bg-brand-tint animate-pulse'
          : 'border-gray-300 bg-gray-50/70 hover:border-brand-tint-border hover:bg-brand-tint/40'
      } ${busy ? 'pointer-events-none' : 'cursor-pointer'}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex flex-col items-center">
        <motion.div
          animate={isDragging ? { y: [0, -6, 0] } : { y: 0 }}
          transition={
            isDragging
              ? { duration: 0.7, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.15 }
          }
          className={`rounded-2xl flex items-center justify-center mb-3.5 ${
            compact ? 'w-11 h-11' : 'w-14 h-14 sm:w-16 sm:h-16'
          } ${isDragging ? 'bg-brand text-white' : 'bg-brand-tint text-brand-hover'}`}
        >
          {busy ? (
            <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className={compact ? 'w-5 h-5' : 'w-6 h-6 sm:w-7 sm:h-7'} aria-hidden="true" />
          )}
        </motion.div>

        <p className={`font-semibold text-gray-900 max-w-lg ${compact ? 'text-sm' : 'text-base sm:text-lg'}`}>
          {busy ? 'Reading file...' : title}
        </p>
        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-md leading-relaxed">
          {subtitle} · Max {SITE_CONFIG.maxFileSizeLabel} per file
        </p>

        {!compact && (
          <span className="mt-5 w-full sm:w-auto max-w-xs inline-flex items-center justify-center min-h-[46px] px-7 py-2.5 rounded-xl bg-brand text-white text-sm sm:text-base font-semibold shadow-sm hover:bg-brand-hover transition-colors">
            {buttonLabel}
          </span>
        )}
      </div>
    </div>
  );
}
