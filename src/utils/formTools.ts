/**
 * Read and fill interactive PDF forms (AcroForm) in the browser with pdf-lib.
 */
import type { PDFDocument, PDFField, PDFWidgetAnnotation } from 'pdf-lib';
import { AppError, classifyError, getPdfLib, throwIfAborted, validatePdfFile } from './pdfEngine';
import { normalizeRotation, type PageGeometry, type ProgressFn } from './pdfTools';

export interface WidgetBox {
  page: number;
  /** Display-space box in points (top-left origin, after page rotation). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** For radio buttons: the option this particular widget selects. */
  option?: string;
}

interface BaseField {
  name: string;
  label: string;
  widgets: WidgetBox[];
  readOnly: boolean;
}

export type FormField =
  | (BaseField & { kind: 'text'; value: string; multiline: boolean; maxLength?: number })
  | (BaseField & { kind: 'checkbox'; value: boolean })
  | (BaseField & { kind: 'radio'; value: string; options: string[] })
  | (BaseField & { kind: 'dropdown'; value: string; options: string[] })
  | (BaseField & { kind: 'list'; value: string; options: string[] });

export type FormValue = string | boolean;

export function pdfToDisplay(g: PageGeometry, X: number, Y: number): { x: number; y: number } {
  switch (g.rotation) {
    case 90:
      return { x: Y - g.y0, y: X - g.x0 };
    case 180:
      return { x: g.x0 + g.width - X, y: Y - g.y0 };
    case 270:
      return { x: g.y0 + g.height - Y, y: g.x0 + g.width - X };
    default:
      return { x: X - g.x0, y: g.y0 + g.height - Y };
  }
}

function humanize(name: string): string {
  const last = name.split('.').pop() || name;
  const cleaned = last
    .replace(/\[\d+\]$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : name;
}

async function loadForm(file: File): Promise<PDFDocument> {
  await validatePdfFile(file);
  const { PDFDocument } = await getPdfLib();
  try {
    return await PDFDocument.load(new Uint8Array(await file.arrayBuffer()));
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('encrypt')) {
      throw new AppError('PARSE_PDF', 'PASSWORD', 'This PDF is password protected. Unlock it first with Unlock PDF.', err);
    }
    throw err;
  }
}

export async function readFormFields(file: File): Promise<FormField[]> {
  try {
    const doc = await loadForm(file);
    const lib = await getPdfLib();
    const { PDFName, PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, PDFOptionList, PDFString, PDFHexString } = lib;
    const form = doc.getForm();
    const pages = doc.getPages();

    // Map each widget annotation reference to its page index.
    const refToPage = new Map<string, number>();
    pages.forEach((page, idx) => {
      const annots = page.node.Annots();
      annots?.asArray().forEach((ref) => refToPage.set(ref.toString(), idx));
    });
    const geometry: PageGeometry[] = pages.map((p) => {
      const box = p.getCropBox();
      return { x0: box.x, y0: box.y, width: box.width, height: box.height, rotation: normalizeRotation(p.getRotation().angle) };
    });

    const widgetBox = (widget: PDFWidgetAnnotation): WidgetBox | null => {
      const ref = doc.context.getObjectRef(widget.dict);
      let pageIdx = ref ? refToPage.get(ref.toString()) : undefined;
      if (pageIdx === undefined) {
        const pRef = widget.P();
        if (pRef) pageIdx = pages.findIndex((pg) => pg.ref.toString() === pRef.toString());
      }
      if (pageIdx === undefined || pageIdx < 0) return null;
      const r = widget.getRectangle();
      const g = geometry[pageIdx];
      const a = pdfToDisplay(g, r.x, r.y);
      const b = pdfToDisplay(g, r.x + r.width, r.y + r.height);
      return { page: pageIdx, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
    };

    const labelOf = (field: PDFField): string => {
      const tu = field.acroField.dict.get(PDFName.of('TU'));
      if (tu instanceof PDFString || tu instanceof PDFHexString) {
        const text = tu.decodeText().trim();
        if (text) return text;
      }
      return humanize(field.getName());
    };

    const out: FormField[] = [];
    for (const field of form.getFields()) {
      const widgets = field.acroField.getWidgets();
      const base = { name: field.getName(), label: labelOf(field), readOnly: field.isReadOnly() };
      const boxes = (opts?: (w: PDFWidgetAnnotation) => string | undefined) =>
        widgets
          .map((w) => {
            const box = widgetBox(w);
            if (box && opts) box.option = opts(w);
            return box;
          })
          .filter((b): b is WidgetBox => b !== null && b.w > 0 && b.h > 0);

      if (field instanceof PDFTextField) {
        out.push({
          ...base,
          kind: 'text',
          value: field.getText() ?? '',
          multiline: field.isMultiline(),
          maxLength: field.getMaxLength(),
          widgets: boxes(),
        });
      } else if (field instanceof PDFCheckBox) {
        out.push({ ...base, kind: 'checkbox', value: field.isChecked(), widgets: boxes() });
      } else if (field instanceof PDFRadioGroup) {
        // getOptions() returns the readable /Opt names when a form has them; those
        // line up with the widgets in order. Otherwise fall back to each widget's on-value.
        const options = field.getOptions();
        const useOpt = options.length === widgets.length;
        out.push({
          ...base,
          kind: 'radio',
          value: field.getSelected() ?? '',
          options,
          widgets: boxes((w) => {
            if (useOpt) return options[widgets.indexOf(w)];
            const on = w.getOnValue();
            return on ? on.decodeText() : undefined;
          }),
        });
      } else if (field instanceof PDFDropdown) {
        out.push({ ...base, kind: 'dropdown', value: field.getSelected()[0] ?? '', options: field.getOptions(), widgets: boxes() });
      } else if (field instanceof PDFOptionList) {
        out.push({ ...base, kind: 'list', value: field.getSelected()[0] ?? '', options: field.getOptions(), widgets: boxes() });
      }
    }
    // Reading order: page, then top to bottom, then left to right.
    out.sort((a, b) => {
      const wa = a.widgets[0];
      const wb = b.widgets[0];
      if (!wa || !wb) return wa ? -1 : wb ? 1 : 0;
      return wa.page - wb.page || Math.round(wa.y - wb.y) || wa.x - wb.x;
    });
    return out;
  } catch (err) {
    throw classifyError('readFormFields', 'PARSE_PDF', err);
  }
}

export async function fillPdfForm(
  file: File,
  values: Record<string, FormValue>,
  flatten: boolean,
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  try {
    onProgress(10, 'Opening the form...');
    const doc = await loadForm(file);
    const { PDFTextField, PDFCheckBox, PDFRadioGroup, PDFDropdown, PDFOptionList, StandardFonts } = await getPdfLib();
    const form = doc.getForm();
    const font = await doc.embedFont(StandardFonts.Helvetica);

    onProgress(35, 'Filling fields...');
    for (const field of form.getFields()) {
      throwIfAborted(signal);
      const name = field.getName();
      if (!(name in values)) continue;
      const v = values[name];
      if (field instanceof PDFTextField) {
        const text = String(v ?? '');
        try {
          font.encodeText(text);
        } catch {
          throw new AppError(
            'BUILD_OUTPUT',
            'UNSUPPORTED_TYPE',
            `The field "${name}" contains characters this form cannot store (such as Hindi or emoji). Use Edit PDF to type that text onto the page instead.`
          );
        }
        field.setText(text || undefined);
      } else if (field instanceof PDFCheckBox) {
        if (v) field.check();
        else field.uncheck();
      } else if (field instanceof PDFRadioGroup) {
        if (typeof v === 'string' && v) field.select(v);
        else field.clear();
      } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
        if (typeof v === 'string' && v) field.select(v);
        else field.clear();
      }
    }

    onProgress(70, 'Drawing filled values...');
    form.updateFieldAppearances(font);
    if (flatten) {
      onProgress(80, 'Flattening the form...');
      form.flatten();
    }
    onProgress(92, 'Saving...');
    const bytes = await doc.save();
    onProgress(100, 'Complete');
    return bytes;
  } catch (err) {
    throw classifyError('fillPdfForm', 'BUILD_OUTPUT', err);
  }
}
