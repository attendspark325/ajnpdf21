import { formatUpdated, pageUpdatedIso } from '../config/pageDates';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const TOC_ITEMS = [
  { id: 'what-are-cookies', label: '1. What cookies and local storage are' },
  { id: 'types-we-use', label: '2. Which types of cookies we use' },
  { id: 'manage-or-reject', label: '3. How to manage or reject cookies' },
  { id: 'updates-contact', label: '4. Updates and contact' },
];

export default function CookiePolicyPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Cookie Policy', path: '/cookie-policy' },
  ];

  return (
    <>
      <SeoHead
        title="Cookie Policy | AJN PDF"
        description="Learn what cookies and local storage AJN PDF uses and how to manage or reject optional advertising or analytics preferences anytime."
        path="/cookie-policy"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
          Cookie Policy
        </h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {formatUpdated(pageUpdatedIso('/cookie-policy'))}</p>

        {/* Table of Contents */}
        <nav
          aria-label="Table of contents"
          className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 sm:p-6 mb-6"
        >
          <h2 className="text-sm font-semibold text-gray-900 mb-3">Table of contents</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {TOC_ITEMS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="text-brand hover:text-brand-hover hover:underline rounded"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-8 text-gray-700 leading-relaxed">
          <section id="what-are-cookies" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              1. What cookies and local storage are
            </h2>
            <p>
              Cookies are small text files placed on your device by a website to remember settings,
              measure traffic, or support advertising. Modern browsers also provide{' '}
              <code>localStorage</code>, a small browser-based storage space used to remember
              preferences locally. Neither cookies nor <code>localStorage</code> ever access or read
              the PDF or image files you process on {SITE_CONFIG.name}.
            </p>
          </section>

          <section id="types-we-use" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              2. Which types of cookies we use
            </h2>
            <div className="space-y-4">
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4">
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  Necessary cookies &amp; storage
                </h3>
                <p className="text-sm text-gray-600">
                  Essential for core website behavior and remembering your cookie consent choice (
                  <code>ajn_pdf_cookie_consent</code> in <code>localStorage</code>) so the consent
                  banner respects your decision across page loads. These do not track you across
                  other websites.
                </p>
                <p className="text-sm text-gray-600 mt-2">Other items the site keeps in your browser, only for the features you use:</p>
                <ul className="text-sm text-gray-600 list-disc pl-5 mt-1 space-y-1">
                  <li>Edit PDF recovery copy (IndexedDB): the open document and your changes, so you can continue after a closed tab. Removed when you download, discard, or clear site data.</li>
                  <li><code>ajn_premium</code> and <code>ajn_signed_in</code> (localStorage): only if you sign in for Premium; remember your plan so ads stay off and limits stay raised.</li>
                  <li>Google sign-in session (IndexedDB, set by Firebase Authentication): only if you sign in for Premium; removed when you sign out.</li>
                </ul>
              </div>

              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4">
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  Analytics (no cookies)
                </h3>
                <p className="text-sm text-gray-600">
                  We use no analytics cookies. Our own visit counter saves only daily totals of page
                  views and tool uses, with no cookie or identifier. See the{' '}
                  <Link to="/privacy-policy" className="text-brand hover:underline">Privacy Policy</Link>.
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4">
                <h3 className="text-base font-semibold text-gray-900 mb-1">
                  Advertising cookies (Google AdSense)
                </h3>
                <p className="text-sm text-gray-600">
                  {SITE_CONFIG.name} shows ads from Google AdSense (not to Premium members). Google
                  AdSense and its partners may use cookies, including the DoubleClick
                  cookie—to serve relevant ads, cap how often you see an ad, and measure ad
                  performance, subject to your consent choices. Learn more in{' '}
                  <a
                    href="https://policies.google.com/technologies/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand font-medium hover:underline"
                  >
                    Google’s Advertising Policy
                  </a>
                  .
                </p>
              </div>
            </div>
          </section>

          <section id="manage-or-reject" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              3. How to manage or reject cookies
            </h2>
            <p className="mb-4">
              You are always in control of optional cookies on {SITE_CONFIG.name}:
            </p>
            {SITE_CONFIG.useGoogleCmp ? (
              <p className="mb-4 rounded-xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-700">
                Consent for advertising cookies on {SITE_CONFIG.name} is managed by Google’s
                certified consent message (Google AdSense Privacy &amp; messaging). You can review
                or withdraw your consent choices through the Google privacy and consent prompt or
                via Google Ads Settings below.
              </p>
            ) : null}
            <ul className="list-disc pl-5 space-y-2 mb-5">
              {!SITE_CONFIG.useGoogleCmp && (
                <li>
                  <strong>Use our consent banner:</strong> Click the button below anytime to reopen
                  the cookie consent bar, review your settings, accept optional categories, or
                  reject optional advertising and analytics cookies.
                </li>
              )}
              <li>
                <strong>Google Ads Settings:</strong> When ads are enabled on this site, you can
                manage or opt out of personalized Google ads directly at{' '}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand font-medium hover:underline"
                >
                  adssettings.google.com
                </a>
                .
              </li>
              <li>
                <strong>Browser controls:</strong> All major browsers (Chrome, Safari, Firefox,
                Edge) let you block or clear cookies and site storage in Settings or Privacy
                preferences. Note that clearing site data will reset your saved consent choice.
              </li>
            </ul>

            {!SITE_CONFIG.useGoogleCmp && (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('ajn-open-cookie-settings'));
                  }
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brand-hover active:bg-brand-pressed transition-colors"
              >
                Open cookie consent settings
              </button>
            )}
          </section>

          <section id="updates-contact" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">4. Updates and contact</h2>
            <p>
              We may revise this Cookie Policy as technologies or regulations evolve. If you have
              questions about how cookies work on {SITE_CONFIG.name}, email{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>{' '}
              or visit our{' '}
              <Link to="/contact" className="text-brand font-medium hover:underline">
                Contact page
              </Link>
              .
            </p>
          </section>

          <div className="pt-6 border-t border-gray-200 text-sm text-gray-600 flex flex-wrap gap-x-5 gap-y-2">
            <span>Related legal pages:</span>
            <Link to="/privacy-policy" className="text-brand font-medium hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="text-brand font-medium hover:underline">
              Terms of Service
            </Link>
            <Link to="/disclaimer" className="text-brand font-medium hover:underline">
              Disclaimer
            </Link>
            <Link to="/editorial-policy" className="text-brand font-medium hover:underline">
              Editorial Policy
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
