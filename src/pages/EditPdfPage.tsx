import { Suspense, lazy, useEffect, useState } from 'react';
import { History, Loader2, ScanText, ShieldCheck, Type } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { clearRestoreRecord, loadRestoreRecord, validatePdfFile, type RestoreRecord } from '../editor/editorRuntime';

// The editor (pdf.js, OCR, export engine) loads only when a PDF is opened.
const PdfEditor = lazy(() => import('../editor/PdfEditor'));

const RECOVERY_WINDOW_MS = 24 * 60 * 60 * 1000;

export function EditPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [restore, setRestore] = useState<RestoreRecord | undefined>(undefined);
  const [saved, setSaved] = useState<RestoreRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (file) return;
    let cancelled = false;
    loadRestoreRecord()
      .then((record) => {
        if (!cancelled && record && Date.now() - record.savedAt < RECOVERY_WINDOW_MS && record.objects.length) setSaved(record);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [file]);

  const open = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setChecking(true);
    try {
      const problem = await validatePdfFile(picked);
      if (problem) {
        setError(problem);
        return;
      }
      setRestore(undefined);
      setFile(new File([picked], picked.name || 'document.pdf', { type: 'application/pdf', lastModified: picked.lastModified || Date.now() }));
    } finally {
      setChecking(false);
    }
  };

  const continueSaved = () => {
    if (!saved) return;
    setRestore(saved);
    setFile(new File([saved.fileBlob], saved.fileName, { type: 'application/pdf', lastModified: saved.fileLastModified }));
  };

  const discardSaved = () => {
    setSaved(null);
    void clearRestoreRecord().catch(() => undefined);
  };

  const close = () => {
    setFile(null);
    setRestore(undefined);
  };

  return (
    <ToolShell tool={TOOLS_CONTENT.edit} path="/edit-pdf" error={error} onClearError={() => setError(null)}>
      <div className="space-y-4">
        {saved && !file && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4" data-ajn-restore-banner="true">
            <History className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-amber-950">Continue where you left off?</p>
              <p className="truncate text-xs text-amber-800">
                {saved.fileName} · {saved.objects.length} edit{saved.objects.length === 1 ? '' : 's'} saved on this device
              </p>
            </div>
            <button type="button" onClick={continueSaved} className="min-h-[40px] rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700">
              Continue editing
            </button>
            <button type="button" onClick={discardSaved} className="min-h-[40px] rounded-xl px-3 text-sm font-semibold text-amber-800 hover:bg-amber-100">
              Discard
            </button>
          </div>
        )}

        <DropZone
          accept=".pdf,application/pdf"
          title="Drop a PDF here to edit it"
          subtitle="Edit existing text, scanned text, images and pages, right in your browser"
          buttonLabel="Select PDF file"
          busy={checking || Boolean(file)}
          onFilesSelected={(files) => void open(files)}
        />

        <ul className="grid gap-3 sm:grid-cols-3" aria-label="What you can do">
          <li className="rounded-2xl border border-gray-200 bg-white p-4">
            <Type className="h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-gray-900">Change any text</p>
            <p className="mt-1 text-xs leading-5 text-gray-600">Tap a word or line and type. The old text is removed from the file, not just hidden.</p>
          </li>
          <li className="rounded-2xl border border-gray-200 bg-white p-4">
            <ScanText className="h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-gray-900">Edit scanned pages</p>
            <p className="mt-1 text-xs leading-5 text-gray-600">Built-in OCR reads scans and tables in English, Hindi, Telugu, Tamil and more.</p>
          </li>
          <li className="rounded-2xl border border-gray-200 bg-white p-4">
            <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-gray-900">Private by design</p>
            <p className="mt-1 text-xs leading-5 text-gray-600">Your PDF never leaves your device. Nothing is uploaded.</p>
          </li>
        </ul>
      </div>

      {file && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[70] grid place-items-center bg-white/90" role="status">
              <div className="flex items-center gap-3 text-sm font-semibold text-gray-700">
                <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden="true" /> Opening the editor…
              </div>
            </div>
          }
        >
          <PdfEditor initialFile={file} restore={restore as never} onClose={close} />
        </Suspense>
      )}
    </ToolShell>
  );
}
