/**
 * Files shared to the installed app (Android "Share" menu) are parked by the
 * service worker in Cache Storage. These helpers read them back on the device.
 * Nothing here talks to a server.
 */
const SHARE_CACHE = 'ajn-share';
const SHARE_KEY = '/__shared-file';

export function hasSharedFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('shared') === '1';
}

export async function peekSharedFile(): Promise<File | null> {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(SHARE_CACHE);
    const res = await cache.match(SHARE_KEY);
    if (!res) return null;
    const blob = await res.blob();
    const name = decodeURIComponent(res.headers.get('X-File-Name') || 'shared-file');
    return new File([blob], name, { type: blob.type || res.headers.get('Content-Type') || '' });
  } catch {
    return null;
  }
}

export async function clearSharedFile(): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(SHARE_CACHE);
    await cache.delete(SHARE_KEY);
  } catch {
    // ignore
  }
}

/** Does a file match an <input accept> string? */
export function fileMatchesAccept(file: File, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return accept
    .split(',')
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

export function removeSharedFlagFromUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('shared');
  window.history.replaceState(window.history.state, '', url.pathname + (url.search ? url.search : '') + url.hash);
}

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;
  const register = () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
