import fs from 'node:fs';
import path from 'node:path';
import { getAdminPathToken } from './env.js';
import { safeEqualStrings } from './crypto.js';

interface AdminAssetManifest {
  js: string;
  css: string[];
}

function loadAdminManifest(rootDir: string): AdminAssetManifest | null {
  const manifestPath = path.join(rootDir, 'server', 'admin-manifest.json');
  try {
    if (!fs.existsSync(manifestPath)) return null;
    const raw = fs.readFileSync(manifestPath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AdminAssetManifest>;
    if (parsed && typeof parsed.js === 'string' && parsed.js.startsWith('/assets/')) {
      return {
        js: parsed.js,
        css: Array.isArray(parsed.css)
          ? parsed.css.filter((c) => typeof c === 'string' && c.startsWith('/assets/'))
          : [],
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function isMatchingAdminPath(rawPath: string): boolean {
  const configuredToken = getAdminPathToken();
  if (!configuredToken) {
    return false;
  }
  const clean = rawPath.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '');
  if (!clean || clean.includes('/')) {
    return false;
  }
  return safeEqualStrings(clean, configuredToken);
}

export function buildAdminShellHtml(rootDir: string, useDevEntry = false): string {
  const manifest = useDevEntry ? null : loadAdminManifest(rootDir);
  const cssLinks = (manifest?.css || [])
    .map((href) => `<link rel="stylesheet" crossorigin href="${href}" />`)
    .join('\n    ');
  const scriptTag = manifest?.js
    ? `<script type="module" crossorigin src="${manifest.js}"></script>`
    : `<script type="module" src="/src/admin/main.tsx"></script>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex,nofollow" />
    <meta name="googlebot" content="noindex,nofollow" />
    <meta name="referrer" content="no-referrer" />
    <title>AJN PDF</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap"
      rel="stylesheet"
    />
    ${cssLinks}
  </head>
  <body class="bg-[#FAF9F6] text-[#1F2421] antialiased">
    <div id="admin-root"></div>
    ${scriptTag}
  </body>
</html>`;
}

export function readPublic404Html(rootDir: string): string {
  const candidates = [
    path.join(rootDir, 'dist', '404.html'),
    path.join(rootDir, 'dist', '404', 'index.html'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      return fs.readFileSync(file, 'utf-8');
    }
  }
  return '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="robots" content="noindex,nofollow"><title>404 Not Found | AJN PDF</title></head><body><h1>404 Not Found</h1><p>The page you requested could not be found.</p><a href="/">Back to Home</a></body></html>';
}
