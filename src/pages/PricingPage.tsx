import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { FaqAccordion } from '../components/FaqAccordion';
import { FREE_LIMITS, PREMIUM_LIMITS } from '../premium/limits';
import { usePremium, type PlanId } from '../premium/PremiumContext';
import { PREMIUM_PUBLIC, SITE_CONFIG } from '../config/site';

const PLANS: Array<{ id: PlanId; name: string; price: string; period: string; note: string }> = [
  { id: 'month', name: '30-day pass', price: '₹49', period: 'for 30 days', note: 'One payment. Does not renew.' },
  { id: 'year', name: '365-day pass', price: '₹399', period: 'for 365 days', note: 'One payment. Does not renew. About ₹33 a month.' },
];

const ROWS: Array<{ label: string; free: string; premium: string }> = [
  { label: 'All PDF tools', free: 'Yes', premium: 'Yes' },
  { label: 'Files processed on your device', free: 'Yes', premium: 'Yes' },
  { label: 'File size per file', free: `${FREE_LIMITS.maxFileMb} MB`, premium: `${PREMIUM_LIMITS.maxFileMb} MB` },
  { label: 'Edit PDF file size', free: `${FREE_LIMITS.editorMaxMb} MB`, premium: `${PREMIUM_LIMITS.editorMaxMb} MB` },
  { label: 'Batch PDF', free: `${FREE_LIMITS.batchFiles} files, ${FREE_LIMITS.batchTotalMb} MB`, premium: `${PREMIUM_LIMITS.batchFiles} files, ${PREMIUM_LIMITS.batchTotalMb} MB` },
  { label: 'Ads', free: 'Shown', premium: 'None' },
  { label: 'Support', free: 'Email', premium: 'Priority email' },
];

const FAQS = [
  {
    question: 'Does Premium renew automatically?',
    answer: 'No. Each pass is a single payment for 30 or 365 days. Nothing is charged again. If you buy another pass while one is active, the new one starts when the current one ends.',
  },
  {
    question: 'Are my files uploaded when I use Premium?',
    answer: 'No. Premium changes limits, not where files are processed. Your PDFs are still processed in your browser on your device. Signing in only tells our server which Google account bought the pass.',
  },
  {
    question: 'Why are bigger files a Premium feature if they run on my device?',
    answer: 'Large files need a lot of memory, so the free limits are set to work on most phones and laptops. Premium raises them for people who need it. Very large files can still fail on devices with little memory.',
  },
  {
    question: 'How do I pay?',
    answer: 'Payments are handled by Razorpay. You can pay with UPI, cards, net banking or wallets, depending on what Razorpay offers for your account. AJN PDF never sees your card or bank details.',
  },
  {
    question: 'Can I get a refund?',
    answer: 'Yes, within 7 days of payment if you are not happy with Premium. See the refund policy for details.',
  },
  {
    question: 'Can I use Premium on more than one device?',
    answer: 'Yes. Sign in with the same Google account on each device.',
  },
];

export default function PricingPage() {
  const { ready, authAvailable, paymentsEnabled, user, authLoading, premium, entitlement, signIn, buy, error } = usePremium();
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Premium', path: '/pricing' },
  ];

  const available = ready && authAvailable && paymentsEnabled === true;
  const checking = ready && authAvailable && paymentsEnabled === null;

  const onBuy = async (plan: PlanId) => {
    setMessage(null);
    if (!user) {
      await signIn();
      return;
    }
    setBusy(plan);
    const result = await buy(plan);
    setBusy(null);
    if (result.ok) setMessage({ tone: 'ok', text: 'Payment received. Premium is active on this account.' });
    else if ('message' in result) setMessage({ tone: 'error', text: result.message });
  };

  return (
    <>
      <SeoHead
        title="AJN PDF Premium: Bigger Files, No Ads | Pricing"
        description="AJN PDF stays free. Premium passes (₹49 for 30 days, ₹399 for a year) add bigger files, bigger batches, no ads and priority support."
        path="/pricing"
        breadcrumbs={breadcrumbs}
        noindex={!PREMIUM_PUBLIC}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <div className="text-center max-w-2xl mx-auto mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-3">AJN PDF Premium</h1>
          <p className="text-gray-600 leading-relaxed">
            Every tool stays free. Premium is for people who work with large files or many files at once, and
            would rather not see ads. Pay once for 30 or 365 days. Nothing renews automatically.
          </p>
        </div>

        {premium && entitlement?.until && (
          <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800 text-center" role="status">
            Premium is active until {new Date(entitlement.until).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.
            A new pass would start after that date. <Link to="/account" className="font-semibold underline">View account</Link>
          </div>
        )}

        {ready && (!authAvailable || paymentsEnabled === false) && (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800 text-center" role="status">
            Premium is not open for purchase yet. All tools are free to use in the meantime.
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 max-w-3xl mx-auto">
          {PLANS.map((plan) => (
            <section key={plan.id} className={`bg-white rounded-2xl border shadow-sm p-6 flex flex-col ${plan.id === 'year' ? 'border-brand' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-lg font-bold text-gray-900">{plan.name}</h2>
                {plan.id === 'year' && <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-bold text-brand-hover">Best value</span>}
              </div>
              <p className="mb-1">
                <span className="text-4xl font-bold text-gray-900">{plan.price}</span>{' '}
                <span className="text-sm text-gray-500">{plan.period}</span>
              </p>
              <p className="text-xs text-gray-500 mb-5">{plan.note}</p>
              <ul className="space-y-2 text-sm text-gray-700 mb-6 flex-1">
                <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden />Files up to {PREMIUM_LIMITS.maxFileMb} MB (Edit PDF up to {PREMIUM_LIMITS.editorMaxMb} MB)</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden />Batch up to {PREMIUM_LIMITS.batchFiles} files at once</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden />No ads</li>
                <li className="flex gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden />Priority email support</li>
              </ul>
              <button
                type="button"
                disabled={!available || busy !== null || authLoading}
                onClick={() => void onBuy(plan.id)}
                className="min-h-[44px] rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors"
              >
                {(busy === plan.id || checking) && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                {!ready || checking ? `Buy ${plan.name}` : !available ? 'Not available yet' : user ? `Buy ${plan.name}` : 'Sign in with Google to buy'}
              </button>
            </section>
          ))}
        </div>

        {(message || error) && (
          <p
            className={`mt-5 text-center text-sm ${message?.tone === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}
            role={message?.tone === 'ok' ? 'status' : 'alert'}
          >
            {message?.text ?? error}
          </p>
        )}
        {user && (
          <p className="mt-3 text-center text-xs text-gray-500">
            Signed in as {user.email}. <Link to="/account" className="text-brand hover:underline">Account</Link>
          </p>
        )}

        <section className="mt-12 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto" aria-labelledby="compare-heading">
          <h2 id="compare-heading" className="text-xl font-bold text-gray-900 px-6 pt-6 pb-3">Free and Premium compared</h2>
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b border-gray-200 text-left text-gray-500">
                <th scope="col" className="px-6 py-3 font-medium">Feature</th>
                <th scope="col" className="px-6 py-3 font-medium">Free</th>
                <th scope="col" className="px-6 py-3 font-medium">Premium</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label} className="border-b border-gray-100 last:border-0">
                  <th scope="row" className="px-6 py-3 font-medium text-gray-900 text-left">{row.label}</th>
                  <td className="px-6 py-3 text-gray-700">{row.free}</td>
                  <td className="px-6 py-3 text-gray-900 font-semibold">{row.premium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-12" aria-labelledby="faq-heading">
          <h2 id="faq-heading" className="text-xl font-bold text-gray-900 mb-4">Questions</h2>
          <FaqAccordion faqs={FAQS} />
        </section>

        <p className="mt-8 text-center text-xs text-gray-500">
          By buying a pass you agree to the <Link to="/terms-of-service" className="text-brand hover:underline">Terms of Service</Link> and{' '}
          <Link to="/refund-policy" className="text-brand hover:underline">Refund Policy</Link>. Questions: {SITE_CONFIG.email}
        </p>
      </div>
    </>
  );
}
