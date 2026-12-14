import { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { PdfPageEditor } from '../components/PdfPageEditor';
import { SelectedFileBar, outputName, pdfBlob, toToolError, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, inspectPdfFile, type InspectedPdf } from '../utils/pdfEngine';
import { applyEditsToPdf, type EditItem } from '../utils/pdfTools';
import { trackToolRun } from '../utils/analytics';

export function EditorToolPage({ mode }: { mode: 'edit' | 'sign' }) {
  const toolId = mode === 'edit' ? 'edit' : 'sign';
  const path = mode === 'edit' ? '/edit-pdf' : '/sign-pdf';
  const runner = useToolRunner(`${toolId}-pdf`);
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [reading, setReading] = useState(false);
  const lastItems = useRef<EditItem[]>([]);
  const [editorKey, setEditorKey] = useState(0);

  const openFile = async (files: File[]) => {
    if (!files[0]) return;
    runner.setError(null);
    setReading(true);
    try {
      lastItems.current = [];
      setPdf(await inspectPdfFile(files[0]));
      setEditorKey((k) => k + 1);
    } catch (err) {
      runner.setError(toToolError(`${toolId}-pdf`, err, 'Could not open this PDF.'));
    } finally {
      setReading(false);
    }
  };

  const save = async (items: EditItem[]) => {
    if (!pdf) return;
    lastItems.current = items;
    const ok = await runner.run(async (onProgress, signal) => {
      const bytes = await applyEditsToPdf(pdf.file, items, onProgress, signal);
      return { blob: pdfBlob(bytes), filename: outputName(pdf.name, mode === 'edit' ? 'edited' : 'signed') };
    }, mode === 'edit' ? 'Could not save the edited PDF.' : 'Could not save the signed PDF.');
    if (ok) trackToolRun(mode === 'edit' ? 'edit-pdf' : 'sign-pdf', 1, pdf.pageCount);
  };

  const startOver = () => {
    runner.reset();
    setPdf(null);
    lastItems.current = [];
  };

  return (
    <ToolShell tool={TOOLS_CONTENT[toolId]} path={path} error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}

      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title={mode === 'edit' ? 'Your PDF is edited!' : 'Your PDF is signed!'}
          subtitle="Built on your device. Nothing was uploaded."
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel="Download PDF"
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        >
          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                runner.backToEdit();
                setEditorKey((k) => k + 1);
              }}
              className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-brand inline-flex items-center gap-1.5 hover:bg-brand-tint"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to the editor to make more changes
            </button>
          </div>
        </ResultSuccessCard>
      )}

      {runner.stage === 'idle' &&
        (!pdf ? (
          <DropZone
            accept=".pdf,application/pdf"
            title={mode === 'edit' ? 'Drop a PDF here to edit it' : 'Drop the PDF you need to sign'}
            subtitle="Opens instantly in your browser"
            buttonLabel="Select PDF file"
            busy={reading}
            onFilesSelected={openFile}
          />
        ) : (
          <div className="space-y-4">
            <SelectedFileBar
              name={pdf.name}
              size={pdf.size}
              meta={`${pdf.pageCount} page${pdf.pageCount === 1 ? '' : 's'}`}
              thumbnailUrl={pdf.thumbnailUrl}
              onRemove={startOver}
            />
            <PdfPageEditor
              key={editorKey}
              file={pdf.file}
              mode={mode}
              saveLabel={mode === 'edit' ? 'Save PDF' : 'Save signed PDF'}
              initialItems={lastItems.current}
              onSave={(items) => void save(items)}
              onError={(message) => runner.setError(message)}
            />
          </div>
        ))}
    </ToolShell>
  );
}

export function EditPdfPage() {
  return <EditorToolPage mode="edit" />;
}

export function SignPdfPage() {
  return <EditorToolPage mode="sign" />;
}
