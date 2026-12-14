import fs from 'node:fs/promises';
import path from 'node:path';
import { SITE_CONFIG } from '../src/config/site';

async function generateAdsTxt() {
  const adsTxtPath = path.resolve(process.cwd(), 'public', 'ads.txt');
  const rawId = SITE_CONFIG.adsensePublisherId.trim();

  if (!rawId) {
    await fs.writeFile(adsTxtPath, '# Add the Google AdSense line here after approval.\n', 'utf-8');
    console.log('Generated public/ads.txt (placeholder comment; adsensePublisherId is empty).');
    return;
  }

  const pubId = rawId.replace(/^ca-/i, '');
  const line = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
  await fs.writeFile(adsTxtPath, line, 'utf-8');
  console.log(`Generated public/ads.txt for ${pubId}.`);
}

generateAdsTxt().catch((err) => {
  console.error('generate-ads-txt failed:', err);
  process.exit(1);
});
