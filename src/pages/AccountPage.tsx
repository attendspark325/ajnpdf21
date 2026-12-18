import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { formatInr, usePremium } from '../premium/PremiumContext';
import { SITE_CONFIG } from '../config/site';

const dateFmt = (ms: number) => new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export default function AccountPage() {
  const { ready, authAvailable, user, authLoading, entitlement, premium, signIn, signOut, refresh, error } = usePremium();
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Account', path: '/account' },
  ];

  return (
    <>
      <SeoHead title="Your account | AJN PDF" description="Your AJN PDF Premium status and payments." path="/account" breadcrumbs={breadcrumbs} noindex />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-6">Your account</h1>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 text-gray-700">
          {!ready || authLoading ? (
            <p className="inline-flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> Loading…
            </p>
          ) : !authAvailable ? (
            <p className="text-sm">Accounts are not open yet. Every tool works without one.</p>
          ) : !user ? (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed">
                You don't need an account to use AJN PDF. Sign in only to buy or use Premium. Signing in shares your Google
                name, email address and profile picture with us; it never gives us access to your files.
              </p>
              <button
                type="button"
                onClick={() => void signIn()}
                className="min-h-[44px] px-5 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover transition-colors"
              >
                Sign in with Google
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                {user.photoUrl && <img src={user.photoUrl} alt="" width={44} height={44} referrerPolicy="no-referrer" className="w-11 h-11 rounded-full" />}
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{user.name ?? 'Signed in'}</p>
                  <p className="text-sm text-gray-500 truncate">{user.email}</p>
                </div>
              </div>

              <section aria-labelledby="plan-heading">
                <h2 id="plan-heading" className="text-lg font-bold text-gray-900 mb-2">Plan</h2>
                {premium && entitlement?.until ? (
                  <p className="text-sm">
                    <span className="inline-block rounded-lg bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-bold text-amber-800 mr-2">Premium</span>
                    Active until <strong>{dateFmt(entitlement.until)}</strong>. It does not renew automatically.
                  </p>
                ) : (
                  <p className="text-sm">
                    Free plan. <Link to="/pricing" className="font-semibold text-brand hover:underline">See Premium</Link>
                  </p>
                )}
                {premium && (
                  <p className="text-sm mt-2">
                    Priority support: email <a href={`mailto:${SITE_CONFIG.email}?subject=Premium%20support`} className="text-brand hover:underline">{SITE_CONFIG.email}</a> from {user.email} with “Premium” in the subject.
                  </p>
                )}
              </section>

              <section aria-labelledby="payments-heading">
                <h2 id="payments-heading" className="text-lg font-bold text-gray-900 mb-2">Payments</h2>
                {entitlement && entitlement.grants.length > 0 ? (
                  <ul className="divide-y divide-gray-100 text-sm">
                    {[...entitlement.grants]
                      .sort((a, b) => b.paidAt - a.paidAt)
                      .map((grant) => (
                        <li key={grant.paymentId} className="py-2 flex flex-wrap justify-between gap-2">
                          <span>
                            {grant.plan === 'year' ? '365-day pass' : '30-day pass'} · {dateFmt(grant.paidAt)}
                          </span>
                          <span className={grant.refunded ? 'text-gray-400 line-through' : 'text-gray-900'}>
                            {formatInr(grant.amountPaise)}
                            {grant.refunded && <span className="no-underline ml-1">(refunded)</span>}
                          </span>
                          <span className="w-full text-xs text-gray-400 font-mono">{grant.paymentId}</span>
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">No payments yet.</p>
                )}
              </section>

              {error && <p className="text-sm text-red-700" role="alert">{error}</p>}

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void refresh()} className="min-h-[40px] px-4 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50">
                  Refresh status
                </button>
                <button type="button" onClick={() => void signOut()} className="min-h-[40px] px-4 rounded-xl border border-gray-200 text-sm font-medium hover:bg-gray-50">
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
