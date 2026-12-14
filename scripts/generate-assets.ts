import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const FAVICON_PATH = path.join(PUBLIC_DIR, 'favicon.svg');

async function generateAssets() {
  const faviconSvg = await fs.readFile(FAVICON_PATH);

  const iconTargets = [
    { filename: 'apple-touch-icon.png', size: 180 },
    { filename: 'icon-192.png', size: 192 },
    { filename: 'icon-512.png', size: 512 },
  ];

  for (const target of iconTargets) {
    await sharp(faviconSvg, { density: 384 })
      .resize(target.size, target.size)
      .png({ compressionLevel: 9 })
      .toFile(path.join(PUBLIC_DIR, target.filename));
  }

  // Generate 1200x630 Open Graph banner on clean white background
  const ogSvg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
      <rect width="1200" height="630" fill="#FFFFFF" />
      <rect x="36" y="36" width="1128" height="558" rx="32" fill="#FFFFFF" stroke="#FECACA" stroke-width="3" />
      <rect x="36" y="36" width="1128" height="14" rx="7" fill="#DC2626" />

      <g transform="translate(520, 128)">
        <rect width="160" height="160" rx="40" fill="#DC2626" />
        <path d="M50 35h40l25 25v65a10 10 0 0 1-10 10H50a10 10 0 0 1-10-10V45a10 10 0 0 1 10-10z" fill="#FFFFFF" />
        <path d="M90 35v25h25" fill="#FECACA" />
        <rect x="55" y="77.5" width="50" height="8.75" rx="4.375" fill="#DC2626" />
        <rect x="55" y="95" width="35" height="8.75" rx="4.375" fill="#B91C1C" />
      </g>

      <text
        x="600"
        y="366"
        text-anchor="middle"
        font-family="Inter, DejaVu Sans, Liberation Sans, Arial, sans-serif"
        font-size="60"
        font-weight="700"
        fill="#111827"
      >AJN PDF - Free Online PDF Tools</text>

      <text
        x="600"
        y="432"
        text-anchor="middle"
        font-family="Inter, DejaVu Sans, Liberation Sans, Arial, sans-serif"
        font-size="30"
        font-weight="500"
        fill="#4B5563"
      >Merge, split, compress, and convert PDFs privately in your browser</text>

      <rect x="310" y="484" width="580" height="52" rx="14" fill="#FEF2F2" stroke="#FECACA" stroke-width="2" />
      <text
        x="600"
        y="519"
        text-anchor="middle"
        font-family="Inter, DejaVu Sans, Liberation Sans, Arial, sans-serif"
        font-size="22"
        font-weight="600"
        fill="#B91C1C"
      >Files never leave your device · 100% Free</text>
    </svg>
  `;

  await sharp(Buffer.from(ogSvg))
    .png({ compressionLevel: 9 })
    .toFile(path.join(PUBLIC_DIR, 'og-image.png'));

  console.log('Generated apple-touch-icon.png, icon-192.png, icon-512.png, og-image.png');
}

generateAssets().catch(async (err) => {
  try {
    const icon192 = path.join(PUBLIC_DIR, 'icon-192.png');
    const ogImage = path.join(PUBLIC_DIR, 'og-image.png');
    await fs.access(icon192);
    await fs.access(ogImage);
    console.warn(
      'Warning: Sharp failed to regenerate PNG assets, using existing pre-generated assets:',
      err.message
    );
    process.exit(0);
  } catch {
    console.error('Failed to generate PNG assets and no pre-generated assets exist:', err);
    process.exit(1);
  }
});
