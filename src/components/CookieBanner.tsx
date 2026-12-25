import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

export const COOKIE_CONSENT_STORAGE_KEY = 'ajn_pdf_cookie_consent';

export type ConsentCategory = 'advertising' | 'analytics';

export interface CookieChoice {
  essential: true;
  advertising: boolean;
  analytics: boolean;
  updatedAt: string;
}

export function hasConsent(category: ConsentCategory): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<CookieChoice>;
    return Boolean(parsed[category]);
  } catch {
    return false;
  }
}

export function CookieBanner() {
  // Visible in the pre-built HTML so it paints with the page instead of after
  // the JavaScript loads; the head script in index.html hides it right away for
  // visitors who already chose, and the effect below removes it after loading.
  const [visible, setVisible] = useState(true);
  const [showManage, setShowManage] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    if (SITE_CONFIG.useGoogleCmp) {
      return;
    }

    try {
      const saved = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
      setVisible(!saved);
    } catch {
      setVisible(true);
    }

    const handleOpenPreferences = () => {
      try {
        const saved = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<CookieChoice>;
          setAdvertising(Boolean(parsed.advertising));
          setAnalytics(Boolean(parsed.analytics));
        } else {
          setAdvertising(false);
          setAnalytics(false);
        }
      } catch {
        setAdvertising(false);
        setAnalytics(false);
      }
      setShowManage(true);
      setVisible(true);
      document.documentElement.classList.remove('ajn-consented');
    };

    window.addEventListener('ajn-open-cookie-settings', handleOpenPreferences);
    return () => {
      window.removeEventListener('ajn-open-cookie-settings', handleOpenPreferences);
    };
  }, []);

  if (SITE_CONFIG.useGoogleCmp || !visible) {
    return null;
  }

  const saveChoice = (allowAdvertising: boolean, allowAnalytics: boolean) => {
    const choice: CookieChoice = {
      essential: true,
      advertising: allowAdvertising,
      analytics: allowAnalytics,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(choice));
    } catch {
      // ignore storage errors
    }
    // Apply the advertising choice to AdSense for every following ad request.
    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.requestNonPersonalizedAds = allowAdvertising ? 0 : 1;
    setAdvertising(allowAdvertising);
    setAnalytics(allowAnalytics);
    setShowManage(false);
    setVisible(false);
    document.documentElement.classList.add('ajn-consented');
  };

  return (
    <aside
      aria-label="Cookie preferences"
      data-cookie-banner=""
      className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 shadow-sm"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
        {!showManage ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-gray-600 leading-relaxed pr-2">
              <span className="font-semibold text-gray-900">Cookies: </span>
              We use local storage to save your consent choice. Your PDF files are processed in your
              browser and never uploaded. See our{' '}
              <Link
                to="/cookie-policy"
                className="text-brand font-medium underline underline-offset-2 hover:text-brand-hover"
              >
                Cookie Policy
              </Link>{' '}
              and{' '}
              <Link
                to="/privacy-policy"
                className="text-brand font-medium underline underline-offset-2 hover:text-brand-hover"
              >
                Privacy Policy
              </Link>
              .
            </p>
            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowManage(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors whitespace-nowrap"
              >
                Manage
              </button>
              <button
                type="button"
                onClick={() => saveChoice(false, false)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors whitespace-nowrap"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => saveChoice(true, true)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:bg-brand-hover active:bg-brand-pressed transition-colors whitespace-nowrap"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => saveChoice(false, false)}
                aria-label="Dismiss cookie bar"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="py-1.5">
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-xs font-semibold text-gray-900">Manage cookie preferences</p>
              <button
                type="button"
                onClick={() => setShowManage(false)}
                aria-label="Close cookie preferences"
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-gray-50 border border-gray-200">
                <span className="font-medium text-gray-900">Necessary storage</span>
                <span className="text-gray-500">Always active</span>
              </div>

              <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
                <div>
                  <span className="font-medium text-gray-900">Advertising</span>
                  <span className="text-gray-500 ml-1.5">(Not active yet)</span>
                </div>
                <input
                  type="checkbox"
                  checked={advertising}
                  onChange={(e) => setAdvertising(e.target.checked)}
                  className="w-4 h-4 rounded accent-brand shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
                <div>
                  <span className="font-medium text-gray-900">Analytics</span>
                  <span className="text-gray-500 ml-1.5">(Not active yet)</span>
                </div>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="w-4 h-4 rounded accent-brand shrink-0"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => saveChoice(false, false)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Reject optional
              </button>
              <button
                type="button"
                onClick={() => saveChoice(advertising, analytics)}
                className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-medium hover:bg-brand-hover active:bg-brand-pressed transition-colors"
              >
                Save preferences
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
