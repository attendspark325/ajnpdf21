import fs from 'node:fs/promises';
import path from 'node:path';
import { JSDOM } from 'jsdom';

async function collectHtmlFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectHtmlFiles(full)));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results.sort();
}

function resolveInternalTarget(distDir: string, hrefPath: string): string[] {
  const clean = hrefPath.split('?')[0].split('#')[0];
  if (clean === '/' || clean === '') {
    return [path.join(distDir, 'index.html')];
  }
  const rel = clean.replace(/^\//, '').replace(/\/$/, '');
  return [
    path.join(distDir, rel),
    path.join(distDir, `${rel}.html`),
    path.join(distDir, rel, 'index.html'),
  ];
}

async function pathExists(p: string): Promise<boolean> {
  try {
    const stat = await fs.stat(p);
    return stat.isFile();
  } catch {
    return false;
  }
}

async function checkLinksAndHtmlQuality() {
  const distDir = path.resolve(process.cwd(), 'dist');
  const htmlFiles = await collectHtmlFiles(distDir);

  if (htmlFiles.length === 0) {
    console.error('No HTML files found in dist/. Did the build run?');
    process.exit(1);
  }

  const errors: string[] = [];
  let totalLinksChecked = 0;
  let totalImagesChecked = 0;

  const forbiddenPatterns: { label: string; regex: RegExp }[] = [
    { label: 'lorem', regex: /\blorem\b/i },
    { label: 'coming soon', regex: /\bcoming\s+soon\b/i },
    { label: 'TODO', regex: /\bTODO\b/ },
    { label: 'undefined', regex: /\bundefined\b/ },
    { label: 'NaN', regex: /\bNaN\b/ },
    { label: 'Adobe brand mention', regex: /\bAdobe\b/i },
    { label: 'iLovePDF brand mention', regex: /\biLovePDF\b/i },
    { label: 'Smallpdf brand mention', regex: /\bSmallpdf\b/i },
  ];

  for (const file of htmlFiles) {
    const relFile = path.relative(distDir, file);
    const rawHtml = await fs.readFile(file, 'utf-8');
    const dom = new JSDOM(rawHtml);
    const doc = dom.window.document;

    // 1. Check <h1> count === 1
    const h1s = doc.querySelectorAll('h1');
    if (h1s.length !== 1) {
      errors.push(`[${relFile}] Expected exactly 1 <h1>, found ${h1s.length}`);
    }

    // 2. Check heading hierarchy (no skipped levels like h2 -> h4)
    const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6')) as Element[];
    let prevLevel = 0;
    for (const h of headings) {
      const level = Number(h.tagName.slice(1));
      if (prevLevel > 0 && level > prevLevel + 1) {
        errors.push(
          `[${relFile}] Skipped heading level from <h${prevLevel}> to <h${level}> ("${h.textContent?.trim()}")`
        );
      }
      prevLevel = level;
    }

    // 3. Check all <a href> values
    const anchors = Array.from(doc.querySelectorAll('a')) as Element[];
    for (const a of anchors) {
      totalLinksChecked++;
      const href = a.getAttribute('href');
      if (href === null || href.trim() === '' || href.trim() === '#') {
        errors.push(
          `[${relFile}] Invalid empty or "#" href on <a> ("${a.textContent?.trim()}")`
        );
        continue;
      }

      const trimmed = href.trim();
      if (trimmed.startsWith('#')) {
        const targetId = trimmed.slice(1);
        if (!targetId || !doc.getElementById(targetId)) {
          errors.push(`[${relFile}] Broken same-page anchor href="${trimmed}"`);
        }
        continue;
      }

      if (
        trimmed.startsWith('mailto:') ||
        trimmed.startsWith('tel:') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://')
      ) {
        continue;
      }

      if (trimmed.startsWith('/')) {
        const candidates = resolveInternalTarget(distDir, trimmed);
        let found = false;
        for (const c of candidates) {
          if (await pathExists(c)) {
            found = true;
            break;
          }
        }
        if (!found) {
          errors.push(`[${relFile}] Broken internal link href="${trimmed}"`);
        }
      }
    }

    // 4. Check all <img> tags for alt, width, height, and no external images
    const images = Array.from(doc.querySelectorAll('img')) as Element[];
    for (const img of images) {
      totalImagesChecked++;
      const alt = img.getAttribute('alt');
      const src = img.getAttribute('src') || '';
      if (alt === null || alt.trim() === '') {
        errors.push(`[${relFile}] <img> missing non-empty alt attribute (src="${src}")`);
      }
      if (/^https?:\/\//i.test(src)) {
        errors.push(`[${relFile}] External image URL is not allowed (src="${src}")`);
      }
      if (!img.getAttribute('width') || !img.getAttribute('height')) {
        errors.push(`[${relFile}] <img> missing width or height attribute (src="${src}")`);
      }
    }

    // 5. Check forbidden text strings ("lorem", "coming soon", "TODO", "undefined", "NaN", brand misuse)
    const visibleClone = doc.body.cloneNode(true) as Element;
    visibleClone.querySelectorAll('script, style').forEach((el: Element) => el.remove());
    const visibleText = visibleClone.textContent || '';
    const titleAndMetaText = [
      doc.querySelector('title')?.textContent || '',
      ...Array.from(doc.querySelectorAll('meta')).map(
        (m: Element) => m.getAttribute('content') || ''
      ),
    ].join(' ');
    const combinedScanText = `${titleAndMetaText}\n${visibleText}`;

    for (const pattern of forbiddenPatterns) {
      if (pattern.regex.test(combinedScanText)) {
        errors.push(`[${relFile}] Found forbidden string "${pattern.label}" in rendered HTML`);
      }
    }

    // 6. Check 404 page has <meta name="robots" content="noindex">
    if (relFile === '404.html' || relFile === path.join('404', 'index.html')) {
      const robotsMeta = doc
        .querySelector('meta[name="robots"]')
        ?.getAttribute('content')
        ?.toLowerCase();
      if (!robotsMeta || !robotsMeta.includes('noindex')) {
        errors.push(`[${relFile}] Missing <meta name="robots" content="noindex"> on 404 page`);
      }
    }
  }

  // 7. Verify public/robots.txt does not block Mediapartners-Google or Googlebot
  const robotsPath = path.resolve(process.cwd(), 'public', 'robots.txt');
  const robotsTxt = await fs.readFile(robotsPath, 'utf-8');
  if (/Disallow:\s*\/$/m.test(robotsTxt)) {
    errors.push('[public/robots.txt] Disallows root path "/"');
  }

  if (errors.length > 0) {
    console.error('\ncheck-links failed with the following issues:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `check-links passed: crawled ${htmlFiles.length} HTML files, verified ${totalLinksChecked} links, ${totalImagesChecked} images, 1 <h1> per page, valid heading hierarchy, 404 noindex, and 0 forbidden strings.`
  );
}

checkLinksAndHtmlQuality().catch((err) => {
  console.error('check-links crashed:', err);
  process.exit(1);
});
