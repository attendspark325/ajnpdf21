import { formatUpdated, pageUpdatedIso } from '../config/pageDates';
import { Link } from 'react-router-dom';
import { SITE_CONFIG, TOOLS_LIST } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const TOC_ITEMS = [
  { id: 'local-processing', label: '1. Local browser processing (no file uploads)' },
  { id: 'data-collected', label: '2. Information we collect' },
  { id: 'google-adsense', label: '3. Google AdSense and the DoubleClick cookie' },
  { id: 'third-party-vendors', label: '4. Third-party vendors and service providers' },
  { id: 'premium-accounts', label: '5. Premium: Google sign-in and Razorpay payments' },
  { id: 'gdpr-rights', label: '6. Your rights under GDPR (EEA & UK)' },
  { id: 'ccpa-rights', label: '7. Your rights under CCPA / CPRA (California)' },
  { id: 'childrens-privacy', label: '8. Children’s privacy' },
  { id: 'data-retention', label: '9. Data retention' },
  { id: 'policy-changes', label: '10. Changes to this Privacy Policy' },
  { id: 'contact-us', label: '11. How to contact us' },
];

export default function PrivacyPolicyPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Privacy Policy', path: '/privacy-policy' },
  ];

  return (
    <>
      <SeoHead
        title="Privacy Policy | AJN PDF"
        description="How AJN PDF processes your files in your browser without uploads, what the site stores on your device, and how ads, visit counts and Premium payments work."
        path="/privacy-policy"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
          Privacy Policy
        </h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {formatUpdated(pageUpdatedIso('/privacy-policy'))}</p>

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
          <p>
            Welcome to {SITE_CONFIG.name} ({SITE_CONFIG.domain}). Your privacy matters to us. This
            Privacy Policy explains in plain English what information is processed when you visit
            our website, how our browser-based PDF tools treat your documents, what is stored on
            your device, and how advertising, visit counts and optional Premium payments work.
          </p>

          <section id="local-processing" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              1. Local browser processing (no file uploads)
            </h2>
            <p className="mb-3">
              All {TOOLS_LIST.length} PDF and image tools on {SITE_CONFIG.name}, including Edit PDF,
              Sign PDF, Merge, Split, Compress, OCR, Batch PDF and Translate PDF, run inside your web
              browser on your own computer, tablet, or phone.
            </p>
            <p>
              <strong>Your PDF and image files are never uploaded, transmitted, or stored</strong>{' '}
              on our servers or any third-party cloud storage. When you select a file, your browser
              reads it straight from your device memory, performs the edit locally, and returns the
              result directly to your Downloads folder. Because we never receive your files, we
              cannot view, copy, share, or recover any document you process.
            </p>
            <ul className="list-disc pl-5 mt-3 space-y-2">
              <li>
                <strong>Edit PDF recovery copy:</strong> while you edit, Edit PDF keeps a copy of
                the open document and your changes in your browser&apos;s IndexedDB storage on your
                device, so you can continue after a crash or a closed tab. It never leaves your
                device. It is removed when you download the edited file, discard your changes, or
                clear this site&apos;s data in your browser settings.
              </li>
              <li>
                <strong>Translate PDF:</strong> uses the translator built into Google Chrome on
                your device. Chrome may download a language pack from Google the first time; the
                text you translate is not sent to us.
              </li>
              <li>
                <strong>OCR, fonts and other tool files:</strong> the text-recognition language
                data, fonts and program files the tools need are downloaded from our own website,
                like the pages themselves. No file of yours is sent with them.
              </li>
            </ul>
          </section>

          <section id="data-collected" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">2. Information we collect</h2>
            <p className="mb-3">
              While your document contents stay strictly on your device, visiting a public website
              involves standard technical data:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Log data:</strong> Like most websites, our hosting provider (Vercel) automatically
                records standard server log information when your browser requests a webpage, such
                as your IP address, browser type and version, operating system, referring URL, pages
                visited, and date/time stamps. Log data is used solely for security, abuse
                prevention, and uptime monitoring.
              </li>
              <li>
                <strong>Cookies and local storage:</strong> We store your cookie consent selection
                in your browser’s <code>localStorage</code> so your preference is remembered across
                visits. See our{' '}
                <Link to="/cookie-policy" className="text-brand font-medium hover:underline">
                  Cookie Policy
                </Link>{' '}
                for full details.
              </li>
              <li>
                <strong>Visit counts:</strong> We do not use third-party analytics such as Google
                Analytics. When switched on, our own counter records which page was opened and, when
                a tool finishes, the tool name and the number of files and pages processed. Only
                daily totals are saved, not who made them: no cookies, no IP address and nothing from
                your files. Your IP address is used briefly to block abuse and is not saved with the
                counts. The totals are kept for about 13 months in our Upstash Redis database and
                used only to see which tools people use.
              </li>
              <li>
                <strong>Contact inquiries:</strong> If you email us at{' '}
                <a
                  href={`mailto:${SITE_CONFIG.email}`}
                  className="text-brand font-medium hover:underline"
                >
                  {SITE_CONFIG.email}
                </a>
                , we receive the name, email address, and message you choose to send so we can reply
                to you.
              </li>
            </ul>
          </section>

          <section id="google-adsense" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              3. Google AdSense and the DoubleClick cookie
            </h2>
            <p className="mb-3">
              To keep the tools free without registration, {SITE_CONFIG.name} shows ads from Google
              AdSense. Ads appear in set areas of the pages, never on file upload, processing, result,
              or error screens. Premium members see no ads:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Third-party vendors, including Google, may use
                cookies—including the DoubleClick advertising cookie—to serve ads based on a user’s
                prior visits to this website or other websites on the internet.
              </li>
              <li>
                Google’s use of advertising cookies enables it and its partners to serve ads to you
                based on your visit to {SITE_CONFIG.domain} and/or other sites across the web.
              </li>
              <li>
                You can review how Google uses information from sites that use its services in the{' '}
                <a
                  href="https://policies.google.com/technologies/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand font-medium hover:underline"
                >
                  Google Advertising Privacy &amp; Terms
                </a>
                .
              </li>
              <li>
                You may opt out of personalized advertising at any time by visiting{' '}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand font-medium hover:underline"
                >
                  Google Ads Settings
                </a>
                , or by managing advertising cookies through our cookie consent controls.
              </li>
            </ul>
          </section>

          <section id="third-party-vendors" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              4. Third-party vendors and service providers
            </h2>
            <p>
              Apart from our web hosting provider (Vercel), our databases (Upstash Redis for visit
              totals; Google Cloud Firestore for Premium records) and, when ads are enabled on this site,
              Google AdSense (and any Google-certified ad partners enabled through AdSense), and,
              only for Premium buyers, Google Firebase Authentication and Razorpay (section 5), we do
              not sell, rent, or trade personal information to third parties. External ad networks
              are governed by their own privacy policies and may only set optional cookies according
              to your consent settings.
            </p>
          </section>

          <section id="premium-accounts" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              5. Premium: Google sign-in and Razorpay payments
            </h2>
            <p>
              You never need an account to use the tools. If you choose to buy Premium, you sign in
              with Google (through Google Firebase Authentication). We then receive your Google
              account ID, name, email address and profile picture. Signing in does not give us
              access to your files, which are still processed only in your browser.
            </p>
            <p className="mt-3">
              Payments are processed by Razorpay. You enter card, UPI or bank details in
              Razorpay&apos;s payment window, not on our pages, and we never receive them. We store
              the Razorpay order and payment IDs, the plan, the amount, the payment date and your
              Google account ID and email, so that we can turn Premium on, show your payment history
              and handle refunds. This record is kept in Google Cloud Firestore, which only our
              server can read. On your device we store a small note of your Premium status in local
              storage, so ads stay off and limits stay raised between visits.
            </p>
            <p className="mt-3">
              Razorpay and Google process this data under their own privacy policies. We keep payment
              records for as long as tax and accounting law requires, and you can ask us to delete
              your account details at any time by email; payment records we must keep by law are
              kept until that period ends.
            </p>
          </section>

          <section id="gdpr-rights" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              6. Your rights under GDPR (EEA &amp; UK residents)
            </h2>
            <p className="mb-3">
              If you live in the European Economic Area (EEA) or the United Kingdom, you have the
              following data protection rights under the General Data Protection Regulation (GDPR):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>The right to access personal data we hold about you (if any).</li>
              <li>The right to request correction of inaccurate information.</li>
              <li>The right to request deletion (“right to be forgotten”) of personal data.</li>
              <li>The right to restrict or object to certain processing activities.</li>
              <li>The right to data portability where applicable.</li>
              <li>
                The right to withdraw cookie consent at any time via our Cookie Settings control or
                your browser settings.
              </li>
            </ul>
          </section>

          <section id="ccpa-rights" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              7. Your rights under CCPA / CPRA (California residents)
            </h2>
            <p className="mb-3">
              If you are a California resident, the California Consumer Privacy Act (CCPA/CPRA)
              grants you specific rights regarding personal information:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                The right to know what categories of personal information are collected and how they
                are used.
              </li>
              <li>The right to request deletion of personal information collected from you.</li>
              <li>
                The right to opt out of the “sale” or “sharing” of personal information for
                cross-context behavioral advertising (which you can exercise anytime via our cookie
                consent controls or via Google Ads Settings).
              </li>
              <li>
                The right not to receive discriminatory treatment for exercising your privacy rights.
              </li>
            </ul>
          </section>

          <section id="childrens-privacy" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">8. Children’s privacy</h2>
            <p>
              {SITE_CONFIG.name} is not intended for children under the age of 13. We do not
              knowingly collect personal information from anyone under 13. If you believe a child
              has provided personal contact information to us, please email{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>{' '}
              and we will promptly delete it.
            </p>
          </section>

          <section id="data-retention" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">9. Data retention</h2>
            <p>
              Because PDF and image files are processed solely in your browser, we retain zero
              uploaded document copies. The Edit PDF recovery copy stays on your device only, as
              described in section 1. Standard server security logs are rotated automatically by
              our hosting provider on a short operational schedule. Any email support
              correspondence you send us is kept only as long as needed to resolve your request.
            </p>
          </section>

          <section id="policy-changes" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              10. Changes to this Privacy Policy
            </h2>
            <p>
              We may update this Privacy Policy from time to time as we add features or comply with
              updated legal requirements. Whenever we make changes, we will post the revised version
              on this page and update the “Last updated” date at the top. Continued use of{' '}
              {SITE_CONFIG.name} after updates take effect means you accept the revised policy.
            </p>
          </section>

          <section id="contact-us" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">11. How to contact us</h2>
            <p>
              If you have any questions about this Privacy Policy or wish to exercise your privacy
              rights, email{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>{' '}
              ({SITE_CONFIG.ownerName}, {SITE_CONFIG.ownerLocation}) or use our{' '}
              <Link to="/contact" className="text-brand font-medium hover:underline">
                Contact page
              </Link>
              .
            </p>
          </section>

          <div className="pt-6 border-t border-gray-200 text-sm text-gray-600 flex flex-wrap gap-x-5 gap-y-2">
            <span>Related legal pages:</span>
            <Link to="/terms-of-service" className="text-brand font-medium hover:underline">
              Terms of Service
            </Link>
            <Link to="/disclaimer" className="text-brand font-medium hover:underline">
              Disclaimer
            </Link>
            <Link to="/cookie-policy" className="text-brand font-medium hover:underline">
              Cookie Policy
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
