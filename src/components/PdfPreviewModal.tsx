import { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  Share2,
  ExternalLink,
  Loader2,
  FileText,
} from 'lucide-react';
import {
  createPdfPreviewSession,
  downloadBlob,
  shareFileOrLink,
  type PdfPreviewSession,
} from '../utils/pdfEngine';

interface PdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileBlob: Blob | null;
  filename: string;
}

export function PdfPreviewModal({
  isOpen,
  onClose,
  fileBlob,
  filename,
}: PdfPreviewModalProps) {
  const [session, setSession] = useState<PdfPreviewSession | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [loading, setLoading] = useState<boolean>(true);
  const [pageRendering, setPageRendering] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<PdfPreviewSession | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  // Initialize or teardown preview session
  useEffect(() => {
    if (!isOpen || !fileBlob) {
      if (sessionRef.current) {
        sessionRef.current.cleanup().catch(() => undefined);
        sessionRef.current = null;
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setSession(null);
      setCurrentPage(1);
      setScale(1.0);
      setLoading(true);
      setError(null);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError(null);
    setCurrentPage(1);

    blobUrlRef.current = URL.createObjectURL(fileBlob);

    createPdfPreviewSession(fileBlob)
      .then((sess) => {
        if (!isMounted) {
          sess.cleanup().catch(() => undefined);
          return;
        }
        sessionRef.current = sess;
        setSession(sess);
        setTotalPages(sess.numPages);
        setLoading(false);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('[AJN PDF] Failed to open PDF preview session:', err);
        setError('Could not render PDF preview on this device.');
        setLoading(false);
      });

    return () => {
      isMounted = false;
      if (sessionRef.current) {
        sessionRef.current.cleanup().catch(() => undefined);
        sessionRef.current = null;
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [isOpen, fileBlob]);

  // Render current page when page, scale, or session changes
  useEffect(() => {
    if (!session || !canvasRef.current || !isOpen) return;

    let isCancelled = false;
    setPageRendering(true);

    session
      .renderPage(currentPage, canvasRef.current, scale)
      .catch((err) => {
        if (!isCancelled) {
          console.error('[AJN PDF] Page render failed:', err);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setPageRendering(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [session, currentPage, scale, isOpen]);

  // Keyboard navigation & escape listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        setCurrentPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'ArrowRight') {
        setCurrentPage((p) => Math.min(totalPages, p + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, totalPages, onClose]);

  if (!isOpen) return null;

  const handleZoomIn = () => setScale((s) => Math.min(2.5, +(s + 0.2).toFixed(1)));
  const handleZoomOut = () => setScale((s) => Math.max(0.6, +(s - 0.2).toFixed(1)));
  const handleResetZoom = () => setScale(1.0);

  const handleShare = async () => {
    if (!fileBlob) return;
    const res = await shareFileOrLink(fileBlob, filename);
    if (res.method === 'clipboard') {
      setShareFeedback('Link copied to clipboard!');
      setTimeout(() => setShareFeedback(null), 3000);
    }
  };


  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`PDF Preview: ${filename}`}
      className="fixed inset-0 z-50 flex flex-col bg-gray-900/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      {/* Top Navigation Bar */}
      <header className="bg-gray-900 text-white border-b border-gray-800 px-4 py-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate text-white max-w-[200px] sm:max-w-md">
              {filename}
            </h2>
            <p className="text-xs text-gray-400 tabular-nums">
              Page {currentPage} of {totalPages}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Zoom controls (hidden on small mobile) */}
          <div className="hidden sm:flex items-center bg-gray-800 rounded-xl p-0.5 border border-gray-700">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={scale <= 0.6}
              aria-label="Zoom out"
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700 disabled:opacity-40 transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              title="Reset Zoom"
              className="px-2 py-1 text-xs font-mono font-medium text-gray-300 hover:text-white"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={scale >= 2.5}
              aria-label="Zoom in"
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700 disabled:opacity-40 transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Open in new tab */}
          {blobUrlRef.current && (
            <a
              href={blobUrlRef.current}
              target="_blank"
              rel="noopener noreferrer"
              title="Open full PDF in browser tab"
              aria-label="Open full PDF in browser tab"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-700 bg-gray-800 hover:bg-gray-700 text-xs font-medium text-gray-200 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
              <span>Full Tab</span>
            </a>
          )}

          {/* Share button */}
          <button
            type="button"
            onClick={handleShare}
            aria-label="Share PDF"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs sm:text-sm font-medium border border-gray-700 transition-colors"
          >
            <Share2 className="w-4 h-4 text-brand" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Download button */}
          <button
            type="button"
            onClick={() => {
              if (fileBlob) void downloadBlob(fileBlob, filename);
            }}
            aria-label="Download PDF"
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Download</span>
          </button>

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-colors ml-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Share Toast Banner if copied */}
      {shareFeedback && (
        <div className="bg-emerald-600 text-white text-xs font-semibold px-4 py-1.5 text-center transition-all">
          {shareFeedback}
        </div>
      )}

      {/* Canvas Viewport Area */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center relative bg-gray-950/60">
        {loading && (
          <div className="flex flex-col items-center gap-3 text-gray-300">
            <Loader2 className="w-8 h-8 animate-spin text-brand" />
            <p className="text-sm">Loading PDF preview...</p>
          </div>
        )}

        {error && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 text-center max-w-sm text-gray-300">
            <p className="text-sm font-medium text-red-400 mb-2">{error}</p>
            <p className="text-xs text-gray-400 mb-4">
              You can still download the file directly to view it on your device.
            </p>
            <button
              type="button"
              onClick={() => {
                if (fileBlob) void downloadBlob(fileBlob, filename);
              }}
              className="px-4 py-2 rounded-xl bg-brand text-white text-sm font-semibold"
            >
              Download PDF
            </button>
          </div>
        )}

        {/* PDF Canvas */}
        <div
          className={`transition-opacity duration-150 ${
            loading || error ? 'hidden' : pageRendering ? 'opacity-60' : 'opacity-100'
          }`}
        >
          <canvas
            ref={canvasRef}
            className="rounded-lg shadow-2xl bg-white border border-gray-300 block max-w-full"
          />
        </div>
      </div>

      {/* Bottom Paging Bar */}
      <footer className="bg-gray-900 border-t border-gray-800 text-white px-4 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1 || loading}
            aria-label="Previous Page"
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-gray-700 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-sm font-medium flex items-center gap-1.5 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <span className="text-xs sm:text-sm font-medium text-gray-300 tabular-nums px-2">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages || loading}
            aria-label="Next Page"
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-gray-700 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-sm font-medium flex items-center gap-1.5 transition-colors"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-xs text-gray-400">
          <span>Processed locally in browser</span>
        </div>
      </footer>
    </div>
  );
}
