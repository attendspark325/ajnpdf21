import { SITE_CONFIG } from './site';

/**
 * Date each page's own content last changed (ISO). Used for the visible
 * "Last updated" line and the sitemap <lastmod>. Update the entry when you
 * change a page's text; layout changes (header, footer) do not count.
 * Pages not listed fall back to TOOL_DEFAULT (tool pages) or the site date.
 */
export const PAGE_UPDATED: Record<string, string> = {
  '/': '2026-12-19',
  '/tools': '2026-12-19',
  '/blog': '2026-12-19',
  '/about': '2026-12-19',
  '/contact': '2026-12-19',
  '/privacy-policy': '2026-12-19',
  '/terms-of-service': '2026-12-19',
  '/refund-policy': '2026-12-19',
  '/pricing': '2026-12-19',
  '/disclaimer': '2026-12-14',
  '/cookie-policy': '2026-12-19',
  '/editorial-policy': '2026-12-14',
  '/sitemap': '2026-12-19',
  '/edit-pdf': '2026-12-19',
  '/merge-pdf': '2026-12-19',
  '/split-pdf': '2026-12-19',
  '/compress-pdf': '2026-12-19',
  '/jpg-to-pdf': '2026-12-19',
  '/resize-image-to-kb': '2026-12-19',
  '/fill-pdf-form': '2026-12-19',
  '/scan-to-pdf': '2026-12-19',
  '/protect-pdf': '2026-12-19',
  '/unlock-pdf': '2026-12-19',
  '/ocr-pdf': '2026-12-19',
  '/compare-pdf': '2026-12-19',
  '/repair-pdf': '2026-12-19',
  '/batch-pdf': '2026-12-19',
  '/translate-pdf': '2026-12-19',
};

/** Tool pages share their content files; their last change was 18 December 2026. */
const TOOL_DEFAULT = '2026-12-18';

/** Size pages (compress-pdf-to-…, resize-image-to-…) share one template, last changed 19 December 2026. */
const SIZE_PAGE_DATE = '2026-12-19';

export function pageUpdatedIso(path: string, isTool = false): string {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (PAGE_UPDATED[clean]) return PAGE_UPDATED[clean];
  if (/^\/(compress-pdf-to|resize-image-to)-\d+(kb|mb)$/.test(clean)) return SIZE_PAGE_DATE;
  return isTool ? TOOL_DEFAULT : SITE_CONFIG.lastUpdatedIso;
}

export function formatUpdated(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${months[month - 1]} ${day}, ${year}`;
}
