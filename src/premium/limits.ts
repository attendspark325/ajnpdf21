/**
 * Free vs Premium limits. Files are processed on the device, so these limits
 * protect browser memory and mark what Premium adds; they are not a security
 * boundary (a technical user could change them in their own browser).
 * The Premium flag is cached from the server's answer to /api/billing/me.
 */
export const FREE_LIMITS = { maxFileMb: 100, editorMaxMb: 60, batchFiles: 5, batchTotalMb: 250 } as const;
export const PREMIUM_LIMITS = { maxFileMb: 250, editorMaxMb: 150, batchFiles: 50, batchTotalMb: 500 } as const;

const CACHE_KEY = 'ajn_premium';

export interface CachedPremium {
  uid: string;
  until: number | null;
  checkedAt: number;
}

export function readPremiumCache(): CachedPremium | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') as CachedPremium | null;
    return raw && typeof raw.uid === 'string' ? raw : null;
  } catch {
    return null;
  }
}

export function writePremiumCache(value: CachedPremium | null): void {
  try {
    if (value) localStorage.setItem(CACHE_KEY, JSON.stringify(value));
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    /* storage unavailable: premium simply is not remembered */
  }
}

export function isPremiumActive(now = Date.now()): boolean {
  const cache = readPremiumCache();
  return Boolean(cache?.until && cache.until > now);
}

export function currentLimits() {
  return isPremiumActive() ? PREMIUM_LIMITS : FREE_LIMITS;
}

export const mb = (n: number) => n * 1024 * 1024;
