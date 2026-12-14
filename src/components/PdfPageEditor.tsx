import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MousePointer2,
  Type,
  Eraser,
  Highlighter,
  Square,
  ImagePlus,
  Signature,
  CalendarDays,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Trash2,
  Copy,
  Bold,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Loader2,
  Save,
  Move,
} from 'lucide-react';
import {
  EDITOR_FONT_STACK,
  TEXT_LINE_HEIGHT,
  renderEditorPages,
  type EditItem,
  type EditorPage,
  type TextItem,
} from '../utils/pdfTools';
import { SignaturePad, type SignatureResult } from './SignaturePad';

type Tool = 'select' | 'text' | 'whiteout' | 'highlight' | 'box' | 'image' | 'signature' | 'date';

interface Placeable {
  dataUrl: string;
  aspect: number;
}

interface DragState {
  id: string;
  kind: 'move' | 'resize';
  startX: number;
  startY: number;
  item: EditItem;
  before: EditItem[];
  moved: boolean;
}

const uid = () => `it-${Math.random().toString(36).slice(2, 10)}`;

function measureText(item: Pick<TextItem, 'text' | 'fontSize' | 'bold'>): { w: number; h: number } {
  const lines = (item.text || ' ').split('\n');
  let w = 24;
  if (typeof document !== 'undefined') {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx) {
      ctx.font = `${item.bold ? 700 : 400} ${item.fontSize}px ${EDITOR_FONT_STACK}`;
      w = Math.max(24, ...lines.map((l) => ctx.measureText(l || ' ').width + 4));
    }
  }
  return { w, h: Math.max(1, lines.length) * item.fontSize * TEXT_LINE_HEIGHT };
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function normalizeImage(file: File): Promise<Placeable> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const aspect = bitmap.width / bitmap.height;
  bitmap.close();
  const isPng = file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/gif';
  return { dataUrl: isPng ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.9), aspect };
}

export interface PdfPageEditorProps {
  file: File;
  mode: 'edit' | 'sign';
  saveLabel: string;
  initialItems?: EditItem[];
  onSave: (items: EditItem[]) => void;
  onError: (message: string) => void;
}

export function PdfPageEditor({ file, mode, saveLabel, initialItems, onSave, onError }: PdfPageEditorProps) {
  const [pages, setPages] = useState<EditorPage[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<EditItem[]>(initialItems ?? []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>('select');
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);
  const [signature, setSignature] = useState<Placeable | null>(null);
  const [pendingImage, setPendingImage] = useState<Placeable | null>(null);
  const [padOpen, setPadOpen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef(items);
  const past = useRef<EditItem[][]>([]);
  const future = useRef<EditItem[][]>([]);
  const drag = useRef<DragState | null>(null);

  itemsRef.current = items;

  /* ---------- history ---------- */
  const syncHistoryFlags = () => {
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  };
  const pushHistory = useCallback((snapshot: EditItem[]) => {
    past.current.push(snapshot);
    if (past.current.length > 100) past.current.shift();
    future.current = [];
    syncHistoryFlags();
  }, []);
  const commit = useCallback(
    (next: EditItem[]) => {
      pushHistory(itemsRef.current);
      setItems(next);
    },
    [pushHistory]
  );
  const undo = useCallback(() => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(itemsRef.current);
    setItems(prev);
    setSelectedId(null);
    syncHistoryFlags();
  }, []);
  const redo = useCallback(() => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(itemsRef.current);
    setItems(next);
    setSelectedId(null);
    syncHistoryFlags();
  }, []);

  /* ---------- layout ---------- */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => setContainerWidth(entries[0].contentRect.width));
    ro.observe(el);
    setContainerWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  /* ---------- render pages ---------- */
  useEffect(() => {
    const controller = new AbortController();
    setPages([]);
    setLoading(true);
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const target = Math.min(1800, Math.max(900, Math.round((containerRef.current?.clientWidth || 800) * dpr * 1.25)));
    renderEditorPages(
      file,
      target,
      (page, total) => {
        setTotalPages(total);
        setPages((prev) => [...prev, page]);
      },
      controller.signal
    )
      .catch((err) => {
        if (!controller.signal.aborted) onError(err?.userMessage || err?.message || 'Could not open this PDF.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const maxPageWidth = useMemo(() => Math.max(1, ...pages.map((p) => p.width)), [pages]);
  const scale = containerWidth > 0 ? ((containerWidth - 2) / maxPageWidth) * zoom : 1;

  /* ---------- items ---------- */
  const selected = items.find((i) => i.id === selectedId) ?? null;

  const updateItem = useCallback((id: string, patch: Partial<EditItem>, record = true) => {
    const next = itemsRef.current.map((it) => {
      if (it.id !== id) return it;
      const merged = { ...it, ...patch } as EditItem;
      if (merged.kind === 'text') {
        const size = measureText(merged);
        merged.w = size.w;
        merged.h = size.h;
      }
      return merged;
    });
    if (record) commit(next);
    else setItems(next);
  }, [commit]);

  const removeItem = useCallback(
    (id: string) => {
      commit(itemsRef.current.filter((i) => i.id !== id));
      setSelectedId(null);
    },
    [commit]
  );

  const duplicateItem = useCallback(
    (id: string) => {
      const src = itemsRef.current.find((i) => i.id === id);
      if (!src) return;
      const copy = { ...src, id: uid(), x: src.x + 12, y: src.y + 12 } as EditItem;
      commit([...itemsRef.current, copy]);
      setSelectedId(copy.id);
    },
    [commit]
  );

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && selectedId) {
        e.preventDefault();
        removeItem(selectedId);
      } else if (e.key === 'Escape') {
        setSelectedId(null);
        setTool('select');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, removeItem, selectedId]);

  /* ---------- placement ---------- */
  const placeAt = (pageIndex: number, px: number, py: number) => {
    const page = pages[pageIndex];
    if (!page) return;
    const clampBox = (w: number, h: number) => ({
      x: Math.min(Math.max(0, px - w / 2), Math.max(0, page.width - w)),
      y: Math.min(Math.max(0, py - h / 2), Math.max(0, page.height - h)),
    });
    let item: EditItem | null = null;
    if (tool === 'text' || tool === 'date') {
      const base = { text: tool === 'date' ? todayLabel() : '', fontSize: 14, bold: false };
      const size = measureText({ ...base, text: base.text || 'Type here' });
      const pos = { x: Math.min(Math.max(0, px), page.width - 24), y: Math.min(Math.max(0, py - size.h / 2), page.height - size.h) };
      item = {
        id: uid(),
        kind: 'text',
        page: pageIndex,
        ...pos,
        w: size.w,
        h: size.h,
        ...base,
        color: '#111827',
        align: 'left',
        background: null,
      };
    } else if (tool === 'whiteout' || tool === 'highlight' || tool === 'box') {
      const w = tool === 'box' ? 140 : 120;
      const h = tool === 'box' ? 60 : tool === 'highlight' ? 16 : 22;
      item = {
        id: uid(),
        kind: 'rect',
        variant: tool,
        page: pageIndex,
        ...clampBox(w, h),
        w,
        h,
        color: tool === 'whiteout' ? '#FFFFFF' : tool === 'highlight' ? '#FDE047' : '#DC2626',
      };
    } else if ((tool === 'image' && pendingImage) || (tool === 'signature' && signature)) {
      const src = tool === 'image' ? pendingImage! : signature!;
      const w = Math.min(tool === 'signature' ? 150 : 200, page.width * 0.6);
      const h = w / src.aspect;
      item = {
        id: uid(),
        kind: 'image',
        page: pageIndex,
        ...clampBox(w, h),
        w,
        h,
        dataUrl: src.dataUrl,
        isSignature: tool === 'signature',
      };
    }
    if (!item) return;
    commit([...itemsRef.current, item]);
    setSelectedId(item.id);
    if (tool === 'image') setPendingImage(null);
    if (tool !== 'signature') setTool('select');
  };

  const onPagePointerDown = (e: React.PointerEvent<HTMLDivElement>, pageIndex: number) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.pageSurface) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / scale;
    const py = (e.clientY - rect.top) / scale;
    if (tool === 'select') {
      setSelectedId(null);
      (document.activeElement as HTMLElement | null)?.blur?.();
      return;
    }
    // Stop the browser's default mousedown focus handling, which would
    // immediately blur the text box we are about to create.
    e.preventDefault();
    if (tool === 'signature' && !signature) {
      setPadOpen(true);
      return;
    }
    placeAt(pageIndex, px, py);
  };

  /* ---------- drag / resize ---------- */
  const startDrag = (e: React.PointerEvent, item: EditItem, kind: DragState['kind']) => {
    e.stopPropagation();
    setSelectedId(item.id);
    drag.current = { id: item.id, kind, startX: e.clientX, startY: e.clientY, item, before: itemsRef.current, moved: false };
    const onMove = (ev: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = (ev.clientX - d.startX) / scale;
      const dy = (ev.clientY - d.startY) / scale;
      if (!d.moved && Math.hypot(dx, dy) * scale < 3) return;
      d.moved = true;
      const page = pages[d.item.page];
      const next = itemsRef.current.map((it) => {
        if (it.id !== d.id) return it;
        if (d.kind === 'move') {
          return {
            ...it,
            x: Math.min(Math.max(0, d.item.x + dx), Math.max(0, (page?.width ?? 1e6) - it.w)),
            y: Math.min(Math.max(0, d.item.y + dy), Math.max(0, (page?.height ?? 1e6) - it.h)),
          } as EditItem;
        }
        const minSize = 8;
        let w = Math.max(minSize, d.item.w + dx);
        let h = Math.max(minSize, d.item.h + dy);
        if (it.kind === 'image') h = w / (d.item.w / d.item.h);
        if (page) {
          w = Math.min(w, page.width - it.x);
          h = Math.min(h, page.height - it.y);
        }
        return { ...it, w, h } as EditItem;
      });
      setItems(next);
    };
    const onUp = () => {
      const d = drag.current;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (d?.moved) pushHistory(d.before);
      drag.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  /* ---------- toolbar actions ---------- */
  const chooseTool = (t: Tool) => {
    if (t === 'image') {
      imageInputRef.current?.click();
      return;
    }
    if (t === 'signature' && !signature) {
      setPadOpen(true);
      return;
    }
    setTool(t);
    setSelectedId(null);
  };

  const handleSave = () => {
    const clean = itemsRef.current.filter((i) => i.kind !== 'text' || i.text.trim().length > 0);
    if (clean.length === 0) {
      onError(mode === 'sign' ? 'Place your signature on the page before saving.' : 'Add at least one edit before saving.');
      return;
    }
    onSave(clean);
  };

  const toolButtons: { id: Tool; label: string; icon: React.ReactNode; show: boolean }[] = [
    { id: 'select', label: 'Select', icon: <MousePointer2 className="w-5 h-5" />, show: true },
    { id: 'signature', label: 'Signature', icon: <Signature className="w-5 h-5" />, show: true },
    { id: 'text', label: 'Text', icon: <Type className="w-5 h-5" />, show: true },
    { id: 'date', label: 'Date', icon: <CalendarDays className="w-5 h-5" />, show: mode === 'sign' },
    { id: 'whiteout', label: 'White-out', icon: <Eraser className="w-5 h-5" />, show: mode === 'edit' },
    { id: 'highlight', label: 'Highlight', icon: <Highlighter className="w-5 h-5" />, show: mode === 'edit' },
    { id: 'box', label: 'Box', icon: <Square className="w-5 h-5" />, show: mode === 'edit' },
    { id: 'image', label: 'Image', icon: <ImagePlus className="w-5 h-5" />, show: true },
  ];

  const hint =
    tool === 'select'
      ? 'Tap an item to select it. Drag to move, use the corner handle to resize.'
      : tool === 'signature'
        ? signature
          ? 'Tap the page where you want to sign. Tap Select when done.'
          : 'Create your signature first.'
        : tool === 'image'
          ? 'Tap the page to place the image.'
          : tool === 'date'
            ? "Tap the page to add today's date."
            : 'Tap the page where you want to add it.';

  /* ---------- render ---------- */
  return (
    <div className="pb-28 sm:pb-0">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="Choose an image to insert"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            setPendingImage(await normalizeImage(f));
            setTool('image');
            setSelectedId(null);
          } catch {
            onError('Could not read that image. Use a JPG, PNG or WebP file.');
          }
        }}
      />

      {/* Toolbar: bottom of the screen on phones, sticky on top for larger screens */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] sm:sticky sm:top-16 sm:z-30 sm:shadow-sm sm:border sm:rounded-xl sm:mb-3">
        <div className="flex items-center gap-1 px-2 py-2">
        <div className="flex flex-1 min-w-0 items-center gap-1 overflow-x-auto sm:flex-wrap" role="toolbar" aria-label="Editing tools">
          {toolButtons
            .filter((b) => b.show)
            .map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => chooseTool(b.id)}
                aria-pressed={tool === b.id}
                className={`shrink-0 min-w-[60px] min-h-[52px] px-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                  tool === b.id ? 'bg-brand text-white' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span aria-hidden="true">{b.icon}</span>
                {b.label}
              </button>
            ))}
          <span className="w-px h-8 bg-gray-200 mx-1 shrink-0" aria-hidden="true" />
          <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" className="shrink-0 min-w-[44px] min-h-[52px] rounded-xl inline-flex items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-35">
            <Undo2 className="w-5 h-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" className="shrink-0 min-w-[44px] min-h-[52px] rounded-xl inline-flex items-center justify-center text-gray-700 hover:bg-gray-100 disabled:opacity-35">
            <Redo2 className="w-5 h-5" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} aria-label="Zoom out" className="shrink-0 min-w-[44px] min-h-[52px] rounded-xl inline-flex items-center justify-center text-gray-700 hover:bg-gray-100">
            <ZoomOut className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="shrink-0 text-xs font-semibold text-gray-600 tabular-nums w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} aria-label="Zoom in" className="shrink-0 min-w-[44px] min-h-[52px] rounded-xl inline-flex items-center justify-center text-gray-700 hover:bg-gray-100">
            <ZoomIn className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading && pages.length === 0}
            className="shrink-0 min-h-[48px] px-3.5 sm:px-4 rounded-xl bg-brand text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-brand-hover disabled:opacity-50 shadow-sm"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span className="whitespace-nowrap">{saveLabel}</span>
          </button>
        </div>
      </div>

      {/* Context panel */}
      <div className="mb-3 min-h-[48px] rounded-xl bg-gray-50 border border-gray-200 px-3 py-2 flex flex-wrap items-center gap-2 text-sm">
        {!selected && (
          <p className="text-gray-600" aria-live="polite">
            {hint}
            {mode === 'sign' && signature && (
              <button type="button" onClick={() => setPadOpen(true)} className="ml-2 font-semibold text-brand hover:underline">
                Change signature
              </button>
            )}
          </p>
        )}
        {selected?.kind === 'text' && (
          <>
            <label className="inline-flex items-center gap-1.5 text-gray-700">
              <span className="text-xs font-semibold">Size</span>
              <input
                type="number"
                min={6}
                max={96}
                value={selected.fontSize}
                onChange={(e) => {
                  const v = Math.min(96, Math.max(6, Number(e.target.value) || 6));
                  updateItem(selected.id, { fontSize: v });
                }}
                className="w-16 min-h-[38px] px-2 rounded-lg border border-gray-300 tabular-nums"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 text-gray-700">
              <span className="text-xs font-semibold">Color</span>
              <input type="color" value={selected.color} onChange={(e) => updateItem(selected.id, { color: e.target.value })} className="w-10 h-9 rounded border border-gray-300 bg-white" />
            </label>
            <button type="button" aria-pressed={selected.bold} aria-label="Bold" onClick={() => updateItem(selected.id, { bold: !selected.bold })} className={`min-h-[38px] min-w-[38px] rounded-lg border inline-flex items-center justify-center ${selected.bold ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-300 bg-white'}`}>
              <Bold className="w-4 h-4" aria-hidden="true" />
            </button>
            {(['left', 'center', 'right'] as const).map((a) => (
              <button key={a} type="button" aria-pressed={selected.align === a} aria-label={`Align ${a}`} onClick={() => updateItem(selected.id, { align: a })} className={`min-h-[38px] min-w-[38px] rounded-lg border inline-flex items-center justify-center ${selected.align === a ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-300 bg-white'}`}>
                {a === 'left' ? <AlignLeft className="w-4 h-4" /> : a === 'center' ? <AlignCenter className="w-4 h-4" /> : <AlignRight className="w-4 h-4" />}
              </button>
            ))}
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
              <input type="checkbox" checked={selected.background !== null} onChange={(e) => updateItem(selected.id, { background: e.target.checked ? '#FFFFFF' : null })} className="w-4 h-4" />
              White background
            </label>
          </>
        )}
        {selected?.kind === 'rect' && (
          <label className="inline-flex items-center gap-1.5 text-gray-700">
            <span className="text-xs font-semibold">Color</span>
            <input type="color" value={selected.color} onChange={(e) => updateItem(selected.id, { color: e.target.value })} className="w-10 h-9 rounded border border-gray-300 bg-white" />
          </label>
        )}
        {selected && (
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={() => duplicateItem(selected.id)} className="min-h-[38px] px-3 rounded-lg border border-gray-300 bg-white inline-flex items-center gap-1.5 text-gray-700 hover:bg-gray-50">
              <Copy className="w-4 h-4" aria-hidden="true" /> Duplicate
            </button>
            <button type="button" onClick={() => removeItem(selected.id)} className="min-h-[38px] px-3 rounded-lg border border-red-200 bg-red-50 inline-flex items-center gap-1.5 text-red-700 hover:bg-red-100">
              <Trash2 className="w-4 h-4" aria-hidden="true" /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Pages */}
      <div ref={containerRef} className="w-full overflow-x-auto rounded-xl bg-gray-100 border border-gray-200 p-0">
        <div className="flex flex-col items-center gap-4 py-4" style={{ minWidth: zoom > 1 ? maxPageWidth * scale + 2 : undefined }}>
          {pages.map((page) => (
            <div key={page.index} className="relative">
              <p className="text-[11px] font-semibold text-gray-500 mb-1">
                Page {page.index + 1} of {totalPages}
              </p>
              <div
                data-page-surface="1"
                onPointerDown={(e) => onPagePointerDown(e, page.index)}
                className={`relative bg-white shadow-sm select-none touch-pan-y ${tool === 'select' ? 'cursor-default' : 'cursor-crosshair'}`}
                style={{
                  width: page.width * scale,
                  height: page.height * scale,
                  backgroundImage: `url(${page.dataUrl})`,
                  backgroundSize: '100% 100%',
                }}
              >
                {items
                  .filter((it) => it.page === page.index)
                  .map((it) => {
                    const isSel = it.id === selectedId;
                    const box: React.CSSProperties = {
                      left: it.x * scale,
                      top: it.y * scale,
                      width: it.w * scale,
                      height: it.h * scale,
                    };
                    if (it.kind === 'text') {
                      const textStyle: React.CSSProperties = {
                        fontFamily: EDITOR_FONT_STACK,
                        fontSize: it.fontSize * scale,
                        lineHeight: TEXT_LINE_HEIGHT,
                        fontWeight: it.bold ? 700 : 400,
                        color: it.color,
                        textAlign: it.align,
                        background: it.background ?? 'transparent',
                        whiteSpace: 'pre',
                      };
                      return (
                        <div key={it.id} className={`absolute ${isSel ? 'outline outline-2 outline-blue-500' : 'hover:outline hover:outline-1 hover:outline-blue-300'}`} style={box}>
                          {isSel ? (
                            <>
                              <textarea
                                ref={(el) => {
                                  if (el && !it.text && document.activeElement !== el) {
                                    requestAnimationFrame(() => el.focus({ preventScroll: true }));
                                  }
                                }}
                                autoFocus={!it.text}
                                value={it.text}
                                placeholder="Type here"
                                aria-label="Text"
                                spellCheck={false}
                                onFocus={() => pushHistory(itemsRef.current)}
                                onChange={(e) => updateItem(it.id, { text: e.target.value }, false)}
                                onBlur={() => {
                                  if (!itemsRef.current.find((x) => x.id === it.id && x.kind === 'text' && x.text.trim())) {
                                    setItems((prev) => prev.filter((x) => x.id !== it.id));
                                  }
                                }}
                                className="block w-full h-full p-0 m-0 border-0 outline-none resize-none overflow-hidden placeholder:text-gray-400"
                                style={textStyle}
                              />
                              <button
                                type="button"
                                aria-label="Move text"
                                onPointerDown={(e) => startDrag(e, it, 'move')}
                                className="absolute -top-8 left-0 h-7 px-2 rounded-md bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-move touch-none"
                              >
                                <Move className="w-3.5 h-3.5" aria-hidden="true" /> Move
                              </button>
                            </>
                          ) : (
                            <div onPointerDown={(e) => startDrag(e, it, 'move')} className="w-full h-full cursor-move touch-none overflow-hidden" style={textStyle}>
                              {it.text}
                            </div>
                          )}
                        </div>
                      );
                    }
                    return (
                      <div
                        key={it.id}
                        onPointerDown={(e) => startDrag(e, it, 'move')}
                        className={`absolute cursor-move touch-none ${isSel ? 'outline outline-2 outline-blue-500' : 'hover:outline hover:outline-1 hover:outline-blue-300'}`}
                        style={box}
                      >
                        {it.kind === 'rect' && (
                          <div
                            className="w-full h-full"
                            style={
                              it.variant === 'box'
                                ? { border: `${Math.max(1, 1.5 * scale)}px solid ${it.color}` }
                                : { background: it.color, opacity: it.variant === 'highlight' ? 0.35 : 1 }
                            }
                          />
                        )}
                        {it.kind === 'image' && <img src={it.dataUrl} alt="" draggable={false} className="w-full h-full pointer-events-none" />}
                        {isSel && (
                          <span
                            role="button"
                            aria-label="Resize"
                            onPointerDown={(e) => startDrag(e, it, 'resize')}
                            className="absolute -right-3 -bottom-3 w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow cursor-nwse-resize touch-none"
                          />
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-sm text-gray-600 py-10" role="status">
              <Loader2 className="w-5 h-5 animate-spin text-brand" aria-hidden="true" />
              {pages.length === 0 ? 'Opening your PDF...' : `Loading page ${pages.length + 1} of ${totalPages}...`}
            </div>
          )}
          {!loading && totalPages > pages.length && (
            <p className="text-xs text-gray-500 pb-2">Showing the first {pages.length} pages. Edits on these pages are saved normally.</p>
          )}
        </div>
      </div>

      <SignaturePad
        open={padOpen}
        onClose={() => setPadOpen(false)}
        onDone={(sig: SignatureResult) => {
          setSignature(sig);
          setPadOpen(false);
          setTool('signature');
          setSelectedId(null);
        }}
      />
    </div>
  );
}
