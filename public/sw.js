/* AJN PDF service worker
 * - Offline: pages are network-first (fresh content, cached fallback);
 *   hashed build assets are cache-first (they never change).
 * - Share target: receives a PDF or image shared from another app
 *   (WhatsApp, Files, Gmail...) and hands it to the tools page.
 * Files people process are never cached or sent anywhere by this worker.
 */
const VERSION = 'ajn-v3';
const PAGE_CACHE = `${VERSION}-pages`;
const ASSET_CACHE = `${VERSION}-assets`;
const SHARE_CACHE = 'ajn-share';
const PRECACHE_PAGES = ['/', '/tools', '/manifest.json', '/favicon.svg', '/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) => cache.addAll(PRECACHE_PAGES))
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== PAGE_CACHE && k !== ASSET_CACHE && k !== SHARE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function handleShare(request) {
  try {
    const form = await request.formData();
    const file = form.getAll('file').find((f) => f && typeof f === 'object' && 'name' in f);
    if (file) {
      const cache = await caches.open(SHARE_CACHE);
      await cache.put(
        '/__shared-file',
        new Response(file, {
          headers: {
            'Content-Type': file.type || 'application/octet-stream',
            'X-File-Name': encodeURIComponent(file.name || 'shared-file'),
          },
        })
      );
      return Response.redirect('/tools?shared=1', 303);
    }
  } catch (err) {
    // fall through
  }
  return Response.redirect('/tools', 303);
}

async function networkFirst(request) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const response = await fetch(request);
    const robots = response.headers.get('X-Robots-Tag') || '';
    if (response.ok && response.type === 'basic' && !robots.includes('noindex')) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (await cache.match('/'));
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && (response.type === 'basic' || response.type === 'cors')) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share-target') {
    event.respondWith(handleShare(request));
    return;
  }
  if (request.method !== 'GET') return;

  // Never touch APIs, admin, analytics or ads.
  if (url.origin === self.location.origin && (url.pathname.startsWith('/api/') || url.pathname.includes('admin'))) return;

  const isFont = url.origin === 'https://fonts.gstatic.com' || url.origin === 'https://fonts.googleapis.com';
  if (url.origin !== self.location.origin && !isFont) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    return;
  }
  // Hashed build assets and the self-hosted OCR engine/language files never change in place.
  if (isFont || url.pathname.startsWith('/assets/') || url.pathname.startsWith('/ocr/') || url.pathname.startsWith('/pdfjs/')) {
    event.respondWith(cacheFirst(request));
  }
});
