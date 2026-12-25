import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRef, concatTransformationMatrix, degrees, popGraphicsState, pushGraphicsState } from "pdf-lib";

/**
 * Pages saved with a /Rotate value (scanned or printed landscape pages, or any
 * PDF turned with a rotate tool) store their text sideways in page space. The
 * editor finds, clicks, recognises and writes text in page space, so on such
 * pages existing text could not be selected and new text came out turned.
 *
 * This rewrites each rotated page so that it is upright with /Rotate 0: the
 * content is wrapped in one transformation, the boxes become the turned size,
 * and link and note rectangles move with it. The page looks exactly the same.
 * Pages with form fields are left alone, because their field appearances would
 * also need turning.
 */
type Matrix = [number, number, number, number, number, number];

const apply = (m: Matrix, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Maps old page coordinates to the upright page for a clockwise /Rotate of `rotation`. */
export function uprightMatrix(rotation: number, x0: number, y0: number, width: number, height: number): Matrix {
  switch (rotation) {
    case 90:
      return [0, -1, 1, 0, -y0, width + x0];
    case 180:
      return [-1, 0, 0, -1, x0 + width, y0 + height];
    case 270:
      return [0, 1, -1, 0, y0 + height, -x0];
    default:
      return [1, 0, 0, 1, -x0, -y0];
  }
}

function hasFormFields(doc: PDFDocument, annots: PDFArray | undefined): boolean {
  if (!annots) return false;
  for (let i = 0; i < annots.size(); i += 1) {
    const annot = doc.context.lookup(annots.get(i));
    if (annot instanceof PDFDict && annot.get(PDFName.of("Subtype"))?.toString() === "/Widget") return true;
  }
  return false;
}

function moveAnnotations(doc: PDFDocument, annots: PDFArray | undefined, m: Matrix) {
  if (!annots) return;
  for (let i = 0; i < annots.size(); i += 1) {
    const annot = doc.context.lookup(annots.get(i));
    if (!(annot instanceof PDFDict)) continue;
    const rect = annot.lookup(PDFName.of("Rect"));
    if (rect instanceof PDFArray && rect.size() === 4) {
      const [a, b, c, d] = [0, 1, 2, 3].map((k) => (rect.lookup(k) as PDFNumber).asNumber());
      const corners = [apply(m, a, b), apply(m, c, d), apply(m, a, d), apply(m, c, b)];
      const xs = corners.map((p) => p[0]);
      const ys = corners.map((p) => p[1]);
      annot.set(PDFName.of("Rect"), doc.context.obj([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]));
    }
    const quads = annot.lookup(PDFName.of("QuadPoints"));
    if (quads instanceof PDFArray && quads.size() % 2 === 0) {
      const values: number[] = [];
      for (let k = 0; k < quads.size(); k += 2) {
        const [x, y] = apply(m, (quads.lookup(k) as PDFNumber).asNumber(), (quads.lookup(k + 1) as PDFNumber).asNumber());
        values.push(x, y);
      }
      annot.set(PDFName.of("QuadPoints"), doc.context.obj(values));
    }
  }
}

/**
 * Rotated pages whose text reads upright on screen (its text runs turned in page
 * space). Pages whose text looks sideways on screen, and pages with no text
 * (scans, which the editor straightens for OCR separately), are left as they are.
 */
export async function pagesWithUprightTurnedText(pdf: { numPages: number; getPage(n: number): Promise<any> }): Promise<Set<number>> {
  const found = new Set<number>();
  for (let index = 0; index < pdf.numPages; index += 1) {
    const page = await pdf.getPage(index + 1);
    const rotation = (((page.rotate || 0) % 360) + 360) % 360;
    if (!rotation) continue;
    const content = await page.getTextContent();
    let turned = 0;
    let level = 0;
    for (const item of content.items as Array<{ str?: string; transform?: number[] }>) {
      if (!item.str?.trim() || !item.transform) continue;
      const [a, b] = item.transform;
      const angle = (((Math.round((Math.atan2(b, a) * 180) / Math.PI / 90) * 90) % 360) + 360) % 360;
      if (angle === rotation) turned += 1;
      else if (angle === 0) level += 1;
    }
    if (turned > level) found.add(index);
  }
  return found;
}

/** Returns upright bytes, or the same bytes when nothing needed turning (or the file cannot be rewritten). */
export async function straightenRotatedPages(bytes: ArrayBuffer, pageIndexes?: Set<number>): Promise<{ bytes: ArrayBuffer; straightened: number }> {
  if (pageIndexes && !pageIndexes.size) return { bytes, straightened: 0 };
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes.slice(0), { ignoreEncryption: false, updateMetadata: false });
  } catch {
    return { bytes, straightened: 0 };
  }
  let straightened = 0;
  for (const [index, page] of doc.getPages().entries()) {
    if (pageIndexes && !pageIndexes.has(index)) continue;
    const rotation = (((page.getRotation().angle || 0) % 360) + 360) % 360;
    if (!rotation || rotation % 90 !== 0) continue;
    const annots = page.node.Annots();
    if (hasFormFields(doc, annots)) continue;
    const contents = page.node.get(PDFName.of("Contents"));
    if (!contents) continue;
    const crop = page.getCropBox();
    const { x, y, width, height } = crop;
    const m = uprightMatrix(rotation, x, y, width, height);
    const pre = doc.context.register(doc.context.contentStream([pushGraphicsState(), concatTransformationMatrix(...m)]));
    const post = doc.context.register(doc.context.contentStream([popGraphicsState()]));
    const existing = doc.context.lookup(contents);
    const parts: PDFRef[] = [];
    if (existing instanceof PDFArray) {
      for (let i = 0; i < existing.size(); i += 1) {
        const item = existing.get(i);
        if (item instanceof PDFRef) parts.push(item);
      }
    } else if (contents instanceof PDFRef) {
      parts.push(contents);
    }
    if (!parts.length) continue;
    page.node.set(PDFName.of("Contents"), doc.context.obj([pre, ...parts, post]));
    const turned = rotation === 90 || rotation === 270;
    const newWidth = turned ? height : width;
    const newHeight = turned ? width : height;
    page.setMediaBox(0, 0, newWidth, newHeight);
    page.setCropBox(0, 0, newWidth, newHeight);
    for (const box of ["TrimBox", "BleedBox", "ArtBox"]) page.node.delete(PDFName.of(box));
    moveAnnotations(doc, annots, m);
    page.setRotation(degrees(0));
    straightened += 1;
  }
  if (!straightened) return { bytes, straightened: 0 };
  const saved = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  return { bytes: saved.buffer.slice(saved.byteOffset, saved.byteOffset + saved.byteLength) as ArrayBuffer, straightened };
}
