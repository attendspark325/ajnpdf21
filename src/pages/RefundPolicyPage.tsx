import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

/** Date of this policy's text; change it whenever the policy changes. */
const POLICY_DATE = 'December 18, 2026';

export default function RefundPolicyPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Refund Policy', path: '/refund-policy' },
  ];

  return (
    <>
      <SeoHead
        title="Refund and Cancellation Policy | AJN PDF"
        description="How AJN PDF Premium passes are delivered, how to cancel, and how to ask for a refund within 7 days of payment."
        path="/refund-policy"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">Refund and Cancellation Policy</h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {POLICY_DATE}</p>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-8 text-gray-700 leading-relaxed">
          <section id="what-you-buy" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">1. What you buy</h2>
            <p>
              {SITE_CONFIG.name} Premium is sold as a pass for 30 days (₹49) or 365 days (₹399). A pass raises file and batch
              limits, removes ads and gives priority email support. It is a single payment: it does not renew and nothing
              is charged again. All tools remain usable for free without a pass.
            </p>
          </section>

          <section id="delivery" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">2. Delivery</h2>
            <p>
              Premium is a digital service. Nothing is shipped. The pass is linked to the Google account you were signed in with
              and normally becomes active within a few minutes of a successful payment. If it has not appeared after 30
              minutes, open <Link to="/account" className="text-brand hover:underline">your account</Link> and select
              “Refresh status”, or email us with your Razorpay payment ID.
            </p>
          </section>

          <section id="cancellation" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">3. Cancellation</h2>
            <p>
              Because passes do not renew, there is nothing to cancel to stop future charges. If you no longer want an active
              pass, you can ask for a refund under section 4.
            </p>
          </section>

          <section id="refunds" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">4. Refunds</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>You can ask for a full refund within 7 days of payment, for any reason.</li>
              <li>After 7 days we look at requests case by case, for example if Premium did not work for you because of a fault on our side.</li>
              <li>If you were charged twice or charged without receiving the pass, we refund the extra payment in full.</li>
              <li>When a refund is issued, the pass it paid for ends.</li>
            </ul>
            <p className="mt-3">
              To ask for a refund, email <a href={`mailto:${SITE_CONFIG.email}?subject=Refund%20request`} className="text-brand hover:underline">{SITE_CONFIG.email}</a> from
              the email address of your Google account, with the Razorpay payment ID (it starts with “pay_” and is shown on your
              account page and in the Razorpay receipt). Approved refunds are sent back to the original payment method through
              Razorpay. Your bank or card issuer decides how long the money takes to arrive, usually 5 to 7 working days.
            </p>
          </section>

          <section id="failed-payments" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">5. Failed payments</h2>
            <p>
              If a payment fails but money was taken from your account, it is normally returned automatically by Razorpay or your
              bank. If it has not come back within 7 working days, email us with the details and we will help trace it.
            </p>
          </section>

          <section id="contact" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">6. Contact</h2>
            <p>
              Questions about payments: <a href={`mailto:${SITE_CONFIG.email}`} className="text-brand hover:underline">{SITE_CONFIG.email}</a>, or use the{' '}
              <Link to="/contact" className="text-brand hover:underline">contact page</Link>. See also the{' '}
              <Link to="/terms-of-service" className="text-brand hover:underline">Terms of Service</Link> and{' '}
              <Link to="/privacy-policy" className="text-brand hover:underline">Privacy Policy</Link>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
