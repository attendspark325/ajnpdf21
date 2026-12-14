/**
 * Regression test for the editor's true text removal (src/editor/contentStream.ts).
 * Builds a PDF with several text styles, removes words inside boxes, and checks
 * that exactly those glyphs are gone and every other glyph is untouched.
 *
 * Run: npm run test:editor
 */
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { removeTextInBoxes } from '../src/editor/contentStream.ts';

let failures = 0;
const check = (name: string, ok: boolean, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures += 1;
};

const build = async () => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const helvetica = await doc.embedFont(StandardFonts.Helvetica);
  const times = await doc.embedFont(StandardFonts.TimesRomanBold);
  page.drawText('Invoice INV-2041 Total 12,450', { x: 72, y: 760, size: 14, font: helvetica });
  page.drawText('Payment Receipt', { x: 72, y: 720, size: 18, font: times });
  return { doc, helvetica, times };
};

const main = async () => {
  // The editor always works on pages loaded from a file, so do the same here.
  const built = await build();
  const { helvetica, times } = built;
  const doc = await PDFDocument.load(await built.doc.save());
  const page = doc.getPage(0);
  const before = helvetica.widthOfTextAtSize('Invoice ', 14);
  const word = helvetica.widthOfTextAtSize('INV-2041', 14);
  const receiptX = 72 + times.widthOfTextAtSize('Payment ', 18);
  const receiptW = times.widthOfTextAtSize('Receipt', 18);
  const boxes = [
    { x: 72 + before, y: 757, width: word, height: 14 },
    { x: receiptX, y: 716, width: receiptW, height: 18 },
  ];
  const report = removeTextInBoxes(page, boxes);
  check('content stream rewritten', report.changed);
  check('INV-2041 glyphs removed', report.removed[0] === 8, `${report.removed[0]} glyphs`);
  check('Receipt glyphs removed', report.removed[1] === 7, `${report.removed[1]} glyphs`);
  check('nothing blocked', report.blocked.every((n) => n === 0));

  // Running the same removal again must find nothing left inside the boxes.
  const saved = await PDFDocument.load(await doc.save());
  const again = removeTextInBoxes(saved.getPage(0), boxes);
  check('no glyphs left in the edited boxes', again.removed.every((n) => n === 0), again.removed.join(','));

  // Text outside the boxes is untouched: removing a box around "Total" still finds it.
  const totalX = 72 + helvetica.widthOfTextAtSize('Invoice INV-2041 ', 14);
  const totalW = helvetica.widthOfTextAtSize('Total', 14);
  const other = removeTextInBoxes(saved.getPage(0), [{ x: totalX, y: 757, width: totalW, height: 14 }]);
  check('neighboring words kept in place', other.removed[0] === 5, `${other.removed[0]} glyphs`);

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll text removal checks passed');
  process.exit(failures ? 1 : 0);
};

void main();
