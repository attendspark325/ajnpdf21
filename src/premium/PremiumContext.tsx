import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isPremiumActive, readPremiumCache, writePremiumCache } from './limits';
import type { PremiumUser } from './signin';

export type PlanId = 'month' | 'year';

export interface Grant {
  paymentId: string;
  plan: PlanId;
  paidAt: number;
  refunded?: boolean;
  amountPaise: number;
}

export interface Entitlement {
  premium: boolean;
  until: number | null;
  plan: PlanId | null;
  grants: Grant[];
}

export interface BillingConfig {
  enabled: boolean;
  plans: Array<{ id: PlanId; name: string; amountPaise: number; days: number }>;
}

type BuyResult = { ok: true } | { ok: false; message: string } | { ok: false; dismissed: true };

interface PremiumState {
  /** True once the page has hydrated; before that everything shows the free plan. */
  ready: boolean;
  authAvailable: boolean;
  /** Payments switched on on the server (Razorpay keys set). */
  paymentsEnabled: boolean | null;
  user: PremiumUser | null;
  authLoading: boolean;
  entitlement: Entitlement | null;
  premium: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  buy: (plan: PlanId) => Promise<BuyResult>;
  error: string | null;
}

const SIGNED_IN_MARKER = 'ajn_signed_in';

/** Hides ads already on the page (for example auto ads) as soon as a pass becomes active. */
function syncAdClass() {
  const active = isPremiumActive();
  document.documentElement.classList.toggle('ajn-premium', active);
  const queue = (window.adsbygoogle = window.adsbygoogle || []) as unknown[] & { pauseAdRequests?: number };
  // Stop new ad requests while Premium is active; resume when it ends.
  if (active) queue.pauseAdRequests = 1;
  else if (queue.pauseAdRequests === 1) queue.pauseAdRequests = 0;
}
const PremiumCtx = createContext<PremiumState | null>(null);

const FREE_STATE: PremiumState = {
  ready: false,
  authAvailable: false,
  paymentsEnabled: null,
  user: null,
  authLoading: false,
  entitlement: null,
  premium: false,
  signIn: async () => undefined,
  signOut: async () => undefined,
  refresh: async () => undefined,
  buy: async () => ({ ok: false, message: 'Not ready yet.' }),
  error: null,
};

const marker = {
  get: () => {
    try {
      return localStorage.getItem(SIGNED_IN_MARKER) === '1';
    } catch {
      return false;
    }
  },
  set: (on: boolean) => {
    try {
      if (on) localStorage.setItem(SIGNED_IN_MARKER, '1');
      else localStorage.removeItem(SIGNED_IN_MARKER);
    } catch {
      /* ignore */
    }
  },
};

/** Pages that need sign-in loaded right away; elsewhere Firebase loads only for returning signed-in visitors. */
const AUTH_PAGES = ['/pricing', '/account'];

async function api<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, ...rest } = init;
  const response = await fetch(path, {
    ...rest,
    credentials: 'same-origin',
    headers: {
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
  return data;
}

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<PremiumUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [cachedPremium, setCachedPremium] = useState(false);
  const [paymentsEnabled, setPaymentsEnabled] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authAvailable, setAuthAvailable] = useState(false);
  const firebaseUser = useRef<import('firebase/auth').User | null>(null);
  const started = useRef(false);

  const applyEntitlement = useCallback((uid: string, ent: Entitlement) => {
    setEntitlement(ent);
    writePremiumCache(ent.premium ? { uid, until: ent.until, checkedAt: Date.now() } : null);
    setCachedPremium(isPremiumActive());
    syncAdClass();
  }, []);

  const refresh = useCallback(async () => {
    const current = firebaseUser.current;
    if (!current) return;
    try {
      const token = await current.getIdToken();
      const data = await api<{ configured: boolean; entitlement: Entitlement }>('/api/billing/me', { token });
      applyEntitlement(current.uid, data.entitlement);
    } catch (e) {
      // Offline or server down: keep the cached status until it expires.
      setError(e instanceof Error ? e.message : 'Could not check your plan.');
    }
  }, [applyEntitlement]);

  const startAuth = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    let mod: typeof import('./signin');
    try {
      mod = await import('./signin');
    } catch {
      started.current = false;
      return;
    }
    const { authConfigured, onUserChange, toPremiumUser } = mod;
    if (!authConfigured) return;
    setAuthLoading(true);
    try {
      await onUserChange((next) => {
        firebaseUser.current = next;
        setUser(next ? toPremiumUser(next) : null);
        setAuthLoading(false);
        marker.set(Boolean(next));
        if (next) {
          const cache = readPremiumCache();
          if (cache && cache.uid !== next.uid) writePremiumCache(null);
          void refresh();
        } else {
          setEntitlement(null);
          writePremiumCache(null);
          setCachedPremium(false);
          syncAdClass();
        }
      });
    } catch (e) {
      started.current = false;
      setAuthLoading(false);
      setError(e instanceof Error ? e.message : 'Sign-in could not load.');
    }
  }, [refresh]);

  // After hydration: read the cached plan, and load sign-in where it is needed.
  useEffect(() => {
    setReady(true);
    setCachedPremium(isPremiumActive());
    // A blocked or offline chunk just leaves sign-in unavailable; the tools still work.
    import('./signin')
      .then(({ authConfigured }) => setAuthAvailable(authConfigured))
      .catch(() => setAuthAvailable(false));
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (marker.get() || AUTH_PAGES.includes(location.pathname)) void startAuth();
    if (AUTH_PAGES.includes(location.pathname) && paymentsEnabled === null) {
      api<BillingConfig>('/api/billing/config')
        .then((config) => setPaymentsEnabled(Boolean(config.enabled)))
        .catch(() => setPaymentsEnabled(false));
    }
  }, [ready, location.pathname, startAuth, paymentsEnabled]);

  // Re-check when a pass may have just expired.
  useEffect(() => {
    const until = entitlement?.until;
    if (!until || until < Date.now()) return;
    const delay = Math.min(until - Date.now() + 1000, 2 ** 31 - 1);
    const timer = window.setTimeout(() => {
      setCachedPremium(isPremiumActive());
      syncAdClass();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [entitlement?.until]);

  const signIn = useCallback(async () => {
    setError(null);
    await startAuth();
    try {
      const { signInWithGoogle } = await import('./signin');
      await signInWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed. Please try again.');
    }
  }, [startAuth]);

  const signOut = useCallback(async () => {
    try {
      const { signOutUser } = await import('./signin');
      await signOutUser();
    } catch {
      /* already signed out or sign-in unavailable */
    }
  }, []);

  const buy = useCallback(
    async (plan: PlanId): Promise<BuyResult> => {
      setError(null);
      const current = firebaseUser.current;
      if (!current) return { ok: false, message: 'Sign in with Google first.' };
      try {
        const token = await current.getIdToken();
        const order = await api<import('./checkout').CreatedOrder>('/api/billing/order', { method: 'POST', token, body: JSON.stringify({ plan }) });
        const { openCheckout } = await import('./checkout');
        const outcome = await openCheckout(order, current.displayName);
        if (outcome.status === 'dismissed') return { ok: false, dismissed: true };
        if (outcome.status === 'failed') return { ok: false, message: outcome.message };
        const fresh = await current.getIdToken();
        const verified = await api<{ ok: boolean; entitlement: Entitlement }>('/api/billing/verify', {
          method: 'POST',
          token: fresh,
          body: JSON.stringify({
            orderId: outcome.response.razorpay_order_id,
            paymentId: outcome.response.razorpay_payment_id,
            signature: outcome.response.razorpay_signature,
          }),
        });
        applyEntitlement(current.uid, verified.entitlement);
        return { ok: true };
      } catch (e) {
        // The webhook may still grant the pass; check again shortly.
        window.setTimeout(() => void refresh(), 8000);
        return { ok: false, message: e instanceof Error ? e.message : 'Something went wrong.' };
      }
    },
    [applyEntitlement, refresh],
  );

  const value = useMemo<PremiumState>(
    () => ({
      ready,
      authAvailable,
      paymentsEnabled,
      user,
      authLoading,
      entitlement,
      premium: ready && (entitlement ? entitlement.premium && (entitlement.until ?? 0) > Date.now() : cachedPremium),
      signIn,
      signOut,
      refresh,
      buy,
      error,
    }),
    [ready, authAvailable, paymentsEnabled, user, authLoading, entitlement, cachedPremium, signIn, signOut, refresh, buy, error],
  );

  return <PremiumCtx.Provider value={value}>{children}</PremiumCtx.Provider>;
}

export function usePremium(): PremiumState {
  return useContext(PremiumCtx) ?? FREE_STATE;
}

export const formatInr = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
