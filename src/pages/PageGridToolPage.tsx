import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  RefreshCcw,
} from 'lucide-react';
import { TOOLS_CONTENT } from '../data/toolsData';
import { ToolShell } from '../components/ToolShell';
import { DropZone } from '../components/DropZone';
import { ProcessingProgress } from '../components/ProcessingProgress';
import { ResultSuccessCard } from '../components/ResultSuccessCard';
import { PrimaryButton, SelectedFileBar, outputName, pdfBlob, toToolError, useToolRunner } from '../components/toolkit';
import { downloadBlob, formatBytes, inspectPdfFile, renderSplitThumbnails, type InspectedPdf } from '../utils/pdfEngine';
import { normalizeRotation, organizePdf } from '../utils/pdfTools';
import { trackToolRun } from '../utils/analytics';

interface Tile {
  key: string;
  source: number;
  rotate: number;
}

const MAX_PAGES = 300;
let keySeq = 0;
const newKey = () => `p${++keySeq}`;

function initialTiles(count: number): Tile[] {
  return Array.from({ length: Math.min(count, MAX_PAGES) }, (_, i) => ({ key: newKey(), source: i, rotate: 0 }));
}

function IconButton({
  label,
  onClick,
  children,
  danger,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`min-w-[36px] min-h-[36px] rounded-lg inline-flex items-center justify-center border transition-colors disabled:opacity-30 ${
        danger ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-gray-200 text-gray-700 hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  );
}

export function PageGridToolPage({ mode }: { mode: 'organize' | 'rotate' }) {
  const path = mode === 'organize' ? '/organize-pdf' : '/rotate-pdf';
  const runner = useToolRunner(`${mode}-pdf`);
  const [pdf, setPdf] = useState<InspectedPdf | null>(null);
  const [reading, setReading] = useState(false);
  const [thumbs, setThumbs] = useState<Record<number, string>>({});
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const history = useRef<Tile[][]>([]);
  const [canUndo, setCanUndo] = useState(false);

  useEffect(() => {
    if (!pdf) return;
    const controller = new AbortController();
    setThumbs({});
    void renderSplitThumbnails(
      pdf.file,
      MAX_PAGES,
      (t) => setThumbs((prev) => ({ ...prev, [t.pageNumber - 1]: t.dataUrl })),
      controller.signal
    );
    return () => controller.abort();
  }, [pdf]);

  const change = (next: Tile[]) => {
    history.current.push(tiles);
    if (history.current.length > 100) history.current.shift();
    setCanUndo(true);
    setTiles(next);
  };

  const undo = () => {
    const prev = history.current.pop();
    if (prev) setTiles(prev);
    setCanUndo(history.current.length > 0);
  };

  const openFile = async (files: File[]) => {
    if (!files[0]) return;
    runner.setError(null);
    setReading(true);
    try {
      const inspected = await inspectPdfFile(files[0]);
      setPdf(inspected);
      setTiles(initialTiles(inspected.pageCount));
      setSelected(new Set());
      history.current = [];
      setCanUndo(false);
    } catch (err) {
      runner.setError(toToolError(`${mode}-pdf`, err, 'Could not open this PDF.'));
    } finally {
      setReading(false);
    }
  };

  const move = (index: number, to: number) => {
    if (to < 0 || to >= tiles.length || to === index) return;
    const next = [...tiles];
    const [t] = next.splice(index, 1);
    next.splice(to, 0, t);
    change(next);
  };

  const rotateTile = (key: string, delta: number) =>
    change(tiles.map((t) => (t.key === key ? { ...t, rotate: normalizeRotation(t.rotate + delta) } : t)));

  const rotateMany = (delta: number, onlySelected: boolean) =>
    change(
      tiles.map((t) =>
        !onlySelected || selected.has(t.key) ? { ...t, rotate: normalizeRotation(t.rotate + delta) } : t
      )
    );

  const removeKeys = (keys: Set<string>) => {
    if (keys.size >= tiles.length) {
      runner.setError('A PDF needs at least one page. Keep at least one page.');
      return;
    }
    change(tiles.filter((t) => !keys.has(t.key)));
    setSelected(new Set());
  };

  const moveSelected = (toStart: boolean) => {
    const picked = tiles.filter((t) => selected.has(t.key));
    const rest = tiles.filter((t) => !selected.has(t.key));
    change(toStart ? [...picked, ...rest] : [...rest, ...picked]);
  };

  const toggle = (key: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const changed = useMemo(
    () => tiles.length !== (pdf ? Math.min(pdf.pageCount, MAX_PAGES) : 0) || tiles.some((t, i) => t.source !== i || t.rotate !== 0),
    [tiles, pdf]
  );

  const save = async () => {
    if (!pdf) return;
    const ok = await runner.run(async (onProgress, signal) => {
      // Pages beyond the preview limit are kept in order at the end.
      const plan = [...tiles];
      for (let i = MAX_PAGES; i < pdf.pageCount; i++) plan.push({ key: `rest${i}`, source: i, rotate: 0 });
      const bytes = await organizePdf(pdf.file, plan, onProgress, signal);
      return { blob: pdfBlob(bytes), filename: outputName(pdf.name, mode === 'organize' ? 'organized' : 'rotated') };
    }, 'Could not save the PDF.');
    if (ok) trackToolRun(mode === 'organize' ? 'organize-pdf' : 'rotate-pdf', 1, tiles.length);
  };

  const startOver = () => {
    runner.reset();
    setPdf(null);
    setTiles([]);
    setThumbs({});
  };

  return (
    <ToolShell tool={TOOLS_CONTENT[mode]} path={path} error={runner.error} onClearError={() => runner.setError(null)}>
      {runner.stage === 'processing' && <ProcessingProgress progress={runner.progress} label={runner.label} onCancel={runner.cancel} />}

      {runner.stage === 'done' && runner.result && (
        <ResultSuccessCard
          title={mode === 'organize' ? 'Your pages are organized!' : 'Your PDF is rotated!'}
          subtitle={`${tiles.length} page${tiles.length === 1 ? '' : 's'} saved on your device.`}
          details={`${runner.result.filename} · ${formatBytes(runner.result.blob.size)}`}
          downloadLabel="Download PDF"
          fileBlob={runner.result.blob}
          filename={runner.result.filename}
          onDownload={() => void downloadBlob(runner.result!.blob, runner.result!.filename)}
          onReset={startOver}
        />
      )}

      {runner.stage === 'idle' &&
        (!pdf ? (
          <DropZone
            accept=".pdf,application/pdf"
            title={mode === 'organize' ? 'Drop a PDF to reorder or delete pages' : 'Drop a PDF to rotate its pages'}
            subtitle="Every page appears as a thumbnail"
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

            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 border border-gray-200 p-2.5">
              {mode === 'rotate' ? (
                <>
                  <button type="button" onClick={() => rotateMany(-90, false)} className="min-h-[42px] px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50">
                    <RotateCcw className="w-4 h-4" aria-hidden="true" /> Rotate all left
                  </button>
                  <button type="button" onClick={() => rotateMany(90, false)} className="min-h-[42px] px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50">
                    <RotateCw className="w-4 h-4" aria-hidden="true" /> Rotate all right
                  </button>
                  <button type="button" onClick={() => rotateMany(180, false)} className="min-h-[42px] px-3.5 rounded-xl border border-gray-300 bg-white text-sm font-semibold hover:bg-gray-50">
                    Rotate all 180°
                  </button>
                </>
              ) : (
                <>
                  <span className="text-sm font-semibold text-gray-700 px-1">{selected.size} selected</span>
                  <button type="button" disabled={!selected.size} onClick={() => removeKeys(selected)} className="min-h-[42px] px-3 rounded-xl border border-red-200 bg-white text-sm font-semibold text-red-700 inline-flex items-center gap-1.5 hover:bg-red-50 disabled:opacity-40">
                    <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete selected
                  </button>
                  <button type="button" disabled={!selected.size} onClick={() => rotateMany(90, true)} className="min-h-[42px] px-3 rounded-xl border border-gray-300 bg-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50 disabled:opacity-40">
                    <RotateCw className="w-4 h-4" aria-hidden="true" /> Rotate selected
                  </button>
                  <button type="button" disabled={!selected.size} onClick={() => moveSelected(true)} className="min-h-[42px] px-3 rounded-xl border border-gray-300 bg-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50 disabled:opacity-40">
                    <ChevronsLeft className="w-4 h-4" aria-hidden="true" /> Move to start
                  </button>
                  <button type="button" disabled={!selected.size} onClick={() => moveSelected(false)} className="min-h-[42px] px-3 rounded-xl border border-gray-300 bg-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-gray-50 disabled:opacity-40">
                    <ChevronsRight className="w-4 h-4" aria-hidden="true" /> Move to end
                  </button>
                </>
              )}
              <span className="flex-1" />
              <button type="button" disabled={!canUndo} onClick={undo} className="min-h-[42px] px-3 rounded-xl text-sm font-semibold text-gray-700 inline-flex items-center gap-1.5 hover:bg-gray-100 disabled:opacity-40">
                <Undo2 className="w-4 h-4" aria-hidden="true" /> Undo
              </button>
              <button
                type="button"
                disabled={!changed}
                onClick={() => {
                  change(initialTiles(pdf.pageCount));
                  setSelected(new Set());
                }}
                className="min-h-[42px] px-3 rounded-xl text-sm font-semibold text-gray-700 inline-flex items-center gap-1.5 hover:bg-gray-100 disabled:opacity-40"
              >
                <RefreshCcw className="w-4 h-4" aria-hidden="true" /> Reset
              </button>
            </div>

            <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3" aria-label="Pages">
              {tiles.map((t, i) => {
                const isSel = selected.has(t.key);
                return (
                  <li
                    key={t.key}
                    className={`rounded-xl border bg-white p-2 flex flex-col gap-2 ${isSel ? 'border-brand ring-2 ring-brand-tint-border' : 'border-gray-200'}`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
                      {mode === 'organize' ? (
                        <label className="inline-flex items-center gap-1.5 cursor-pointer min-h-[28px]">
                          <input type="checkbox" checked={isSel} onChange={() => toggle(t.key)} className="w-4 h-4" />
                          <span>{i + 1}</span>
                        </label>
                      ) : (
                        <span>Page {i + 1}</span>
                      )}
                      {mode === 'organize' && t.source !== i && <span className="text-gray-400 font-normal">was {t.source + 1}</span>}
                      {t.rotate !== 0 && <span className="text-brand">{t.rotate}°</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => (mode === 'organize' ? toggle(t.key) : rotateTile(t.key, 90))}
                      aria-label={mode === 'organize' ? `Select page ${i + 1}` : `Rotate page ${i + 1} clockwise`}
                      className="aspect-[3/4] w-full rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden"
                    >
                      {thumbs[t.source] ? (
                        <img
                          src={thumbs[t.source]}
                          alt=""
                          className="max-w-[92%] max-h-[92%] object-contain shadow-sm transition-transform duration-200"
                          style={{ transform: `rotate(${t.rotate}deg)` }}
                        />
                      ) : (
                        <span className="text-xs text-gray-400">Loading…</span>
                      )}
                    </button>
                    <div className="flex flex-wrap items-center justify-center gap-1">
                      {mode === 'organize' && (
                        <>
                          <IconButton label="Move left" onClick={() => move(i, i - 1)} disabled={i === 0}>
                            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                          <IconButton label="Move right" onClick={() => move(i, i + 1)} disabled={i === tiles.length - 1}>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </>
                      )}
                      <IconButton label="Rotate left" onClick={() => rotateTile(t.key, -90)}>
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      </IconButton>
                      <IconButton label="Rotate right" onClick={() => rotateTile(t.key, 90)}>
                        <RotateCw className="w-4 h-4" aria-hidden="true" />
                      </IconButton>
                      {mode === 'organize' && (
                        <>
                          <IconButton
                            label="Duplicate page"
                            onClick={() => {
                              const next = [...tiles];
                              next.splice(i + 1, 0, { ...t, key: newKey() });
                              change(next);
                            }}
                          >
                            <Copy className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                          <IconButton label="Delete page" danger onClick={() => removeKeys(new Set([t.key]))}>
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </IconButton>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {pdf.pageCount > MAX_PAGES && (
              <p className="text-xs text-gray-500">
                Showing the first {MAX_PAGES} pages. Pages after {MAX_PAGES} are kept unchanged at the end.
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <PrimaryButton onClick={() => void save()} disabled={!changed}>
                {mode === 'organize' ? 'Save organized PDF' : 'Save rotated PDF'}
              </PrimaryButton>
              {!changed && <p className="text-xs text-gray-500">Make a change to enable saving.</p>}
            </div>
          </div>
        ))}
    </ToolShell>
  );
}

export function OrganizePdfPage() {
  return <PageGridToolPage mode="organize" />;
}

export function RotatePdfPage() {
  return <PageGridToolPage mode="rotate" />;
}
