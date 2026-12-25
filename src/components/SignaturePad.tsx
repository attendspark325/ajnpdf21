import { useEffect, useRef, useState } from 'react';
import { X, Eraser, Upload } from 'lucide-react';

export interface SignatureResult {
  dataUrl: string;
  /** width / height of the trimmed signature */
  aspect: number;
}

type Tab = 'draw' | 'type' | 'upload';

const INK_COLORS = [
  { id: '#111827', label: 'Black' },
  { id: '#1D3A8A', label: 'Blue' },
];

const SCRIPT_FONTS = ['Dancing Script', 'Great Vibes', 'Caveat'] as const;
let scriptFontsRequested = false;

/** Signature fonts are served from this site (no Google Fonts request), loaded only when the pad opens. */
function ensureScriptFonts() {
  if (typeof document === 'undefined' || scriptFontsRequested) return;
  scriptFontsRequested = true;
  void Promise.all([
    import('@fontsource/dancing-script/latin-600.css'),
    import('@fontsource/great-vibes/latin-400.css'),
    import('@fontsource/caveat/latin-600.css'),
  ]).catch(() => {
    scriptFontsRequested = false;
  });
}

/** Crop transparent (or near-white, when makeWhiteTransparent) margins. */
function trimCanvas(src: HTMLCanvasElement, makeWhiteTransparent: boolean): SignatureResult | null {
  const ctx = src.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const { width, height } = src;
  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (makeWhiteTransparent) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        // Smooth ramp: paper (bright) -> transparent, ink (dark) -> opaque.
        const alpha = lum > 200 ? 0 : lum < 120 ? 255 : Math.round(((200 - lum) / 80) * 255);
        d[i + 3] = Math.min(d[i + 3], alpha);
      }
      if (d[i + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  if (makeWhiteTransparent) ctx.putImageData(img, 0, 0);
  const pad = 6;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d')?.drawImage(src, minX, minY, w, h, 0, 0, w, h);
  return { dataUrl: out.toDataURL('image/png'), aspect: w / h };
}

export function SignaturePad({
  open,
  onClose,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  onDone: (sig: SignatureResult) => void;
}) {
  const [tab, setTab] = useState<Tab>('draw');
  const [ink, setInk] = useState(INK_COLORS[0].id);
  const [typed, setTyped] = useState('');
  const [font, setFont] = useState<(typeof SCRIPT_FONTS)[number]>('Dancing Script');
  const [hasInk, setHasInk] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<{ active: boolean; last: { x: number; y: number } | null; mid: { x: number; y: number } | null }>({
    active: false,
    last: null,
    mid: null,
  });

  useEffect(() => {
    if (!open) return;
    ensureScriptFonts();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Size the drawing canvas for crisp lines on high-DPI screens.
  useEffect(() => {
    if (!open || tab !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(ratio, ratio);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    setHasInk(false);
  }, [open, tab]);

  if (!open) return null;

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    drawing.current = { active: true, last: p, mid: p };
    const ctx = e.currentTarget.getContext('2d');
    if (ctx) {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    setHasInk(true);
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const state = drawing.current;
    if (!state.active || !state.last || !state.mid) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const p = point(e);
    const mid = { x: (state.last.x + p.x) / 2, y: (state.last.y + p.y) / 2 };
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(state.mid.x, state.mid.y);
    ctx.quadraticCurveTo(state.last.x, state.last.y, mid.x, mid.y);
    ctx.stroke();
    drawing.current = { active: true, last: p, mid };
  };

  const onUp = () => {
    drawing.current = { active: false, last: null, mid: null };
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    setHasInk(false);
  };

  const finishDraw = () => {
    if (!canvasRef.current || !hasInk) return;
    const sig = trimCanvas(canvasRef.current, false);
    if (sig) onDone(sig);
  };

  const finishType = async () => {
    const name = typed.trim();
    if (!name) return;
    try {
      await document.fonts.load(`64px "${font}"`);
    } catch {
      // fall back to whatever cursive font is available
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = ink;
    ctx.font = `${font === 'Caveat' ? 150 : 130}px "${font}", cursive`;
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 30, 170, 1340);
    const sig = trimCanvas(canvas, false);
    if (sig) onDone(sig);
  };

  const onUpload = async (file: File | undefined) => {
    setUploadError('');
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const sig = trimCanvas(canvas, true);
      if (!sig) {
        setUploadError('No signature found. Use a photo of dark ink on white paper.');
        return;
      }
      onDone(sig);
    } catch {
      setUploadError('Could not read that image. Try a JPG or PNG photo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sigpad-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl shadow-xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 id="sigpad-title" className="text-lg font-bold text-gray-900">
            Create your signature
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg hover:bg-gray-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div role="tablist" aria-label="Signature method" className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 rounded-xl mb-4">
          {(['draw', 'type', 'upload'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`min-h-[40px] rounded-lg text-sm font-semibold capitalize transition-colors ${
                tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab !== 'upload' && (
          <div className="flex items-center gap-2 mb-3" role="radiogroup" aria-label="Ink color">
            <span className="text-xs font-medium text-gray-600">Ink:</span>
            {INK_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={ink === c.id}
                aria-label={c.label}
                onClick={() => setInk(c.id)}
                className={`w-8 h-8 rounded-full border-2 ${ink === c.id ? 'border-brand' : 'border-transparent'}`}
                style={{ background: c.id }}
              />
            ))}
          </div>
        )}

        {tab === 'draw' && (
          <div>
            <canvas
              ref={canvasRef}
              aria-label="Signature drawing area"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              className="w-full h-48 sm:h-52 rounded-xl border-2 border-dashed border-gray-300 bg-white touch-none cursor-crosshair"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={clear}
                className="min-h-[44px] px-4 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 inline-flex items-center gap-1.5 hover:bg-gray-50"
              >
                <Eraser className="w-4 h-4" aria-hidden="true" />
                Clear
              </button>
              <button
                type="button"
                onClick={finishDraw}
                disabled={!hasInk}
                className="min-h-[44px] px-6 rounded-xl bg-brand text-white text-sm font-semibold disabled:opacity-50 hover:bg-brand-hover"
              >
                Use signature
              </button>
            </div>
            <p className="mt-2 text-xs text-gray-500">Sign with your finger, stylus or mouse inside the box.</p>
          </div>
        )}

        {tab === 'type' && (
          <div>
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Type your full name"
              aria-label="Your name"
              maxLength={60}
              className="w-full min-h-[48px] px-4 rounded-xl border border-gray-300 text-base focus:border-brand focus:ring-2 focus:ring-brand-tint-border outline-none"
            />
            <div className="mt-3 grid grid-cols-1 gap-2" role="radiogroup" aria-label="Signature style">
              {SCRIPT_FONTS.map((f) => (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={font === f}
                  onClick={() => setFont(f)}
                  className={`min-h-[56px] px-4 rounded-xl border text-left text-3xl truncate ${
                    font === f ? 'border-brand bg-brand-tint' : 'border-gray-200 hover:border-gray-300'
                  }`}
                  style={{ fontFamily: `"${f}", cursive`, color: ink }}
                >
                  {typed.trim() || 'Your Name'}
                </button>
              ))}
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => void finishType()}
                disabled={!typed.trim()}
                className="min-h-[44px] px-6 rounded-xl bg-brand text-white text-sm font-semibold disabled:opacity-50 hover:bg-brand-hover"
              >
                Use signature
              </button>
            </div>
          </div>
        )}

        {tab === 'upload' && (
          <div>
            <label className="flex flex-col items-center justify-center gap-2 h-44 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 cursor-pointer hover:border-brand-tint-border">
              <Upload className="w-6 h-6 text-brand" aria-hidden="true" />
              <span className="text-sm font-semibold text-gray-800">Choose a photo of your signature</span>
              <span className="text-xs text-gray-500">Dark ink on white paper works best. The background is removed.</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  void onUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {uploadError && (
              <p role="alert" className="mt-2 text-sm text-error-text">
                {uploadError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
