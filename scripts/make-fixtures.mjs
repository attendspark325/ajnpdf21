import fs from 'fs';
import path from 'path';
import { PDFDocument } from 'pdf-lib';
import sharp from 'sharp';

async function main() {
  const fixturesDir = path.resolve('tests/fixtures');
  if (!fs.existsSync(fixturesDir)) {
    fs.mkdirSync(fixturesDir, { recursive: true });
  }

  // 1. a-3pages.pdf
  const pdfA = await PDFDocument.create();
  for (let i = 0; i < 3; i++) {
    const page = pdfA.addPage([600, 800]);
    page.drawText(`Fixture A Page ${i + 1}`);
  }
  const bytesA = await pdfA.save();
  fs.writeFileSync(path.join(fixturesDir, 'a-3pages.pdf'), bytesA);

  // 2. b-2pages.pdf
  const pdfB = await PDFDocument.create();
  for (let i = 0; i < 2; i++) {
    const page = pdfB.addPage([600, 800]);
    page.drawText(`Fixture B Page ${i + 1}`);
  }
  const bytesB = await pdfB.save();
  fs.writeFileSync(path.join(fixturesDir, 'b-2pages.pdf'), bytesB);

  // 3. fake.pdf
  fs.writeFileSync(path.join(fixturesDir, 'fake.pdf'), Buffer.from('This is not a pdf file content random text string'));

  // 4. test.jpg
  const jpgBuffer = await sharp({
    create: {
      width: 400,
      height: 300,
      channels: 3,
      background: { r: 255, g: 0, b: 0 }
    }
  }).jpeg().toBuffer();
  fs.writeFileSync(path.join(fixturesDir, 'test.jpg'), jpgBuffer);

  // 5. test.png
  const pngBuffer = await sharp({
    create: {
      width: 400,
      height: 300,
      channels: 4,
      background: { r: 0, g: 255, b: 0, alpha: 1 }
    }
  }).png().toBuffer();
  fs.writeFileSync(path.join(fixturesDir, 'test.png'), pngBuffer);

  console.log('Fixtures generated successfully in tests/fixtures');
}

main().catch((err) => {
  console.error('Failed to generate fixtures:', err);
  process.exit(1);
});
