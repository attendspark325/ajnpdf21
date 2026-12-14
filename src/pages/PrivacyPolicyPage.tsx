import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const TOC_ITEMS = [
  { id: 'local-processing', label: '1. Local browser processing (no file uploads)' },
  { id: 'data-collected', label: '2. Information we collect' },
  { id: 'google-adsense', label: '3. Google AdSense and the DoubleClick cookie' },
  { id: 'third-party-vendors', label: '4. Third-party vendors and service providers' },
  { id: 'gdpr-rights', label: '5. Your rights under GDPR (EEA & UK)' },
  { id: 'ccpa-rights', label: '6. Your rights under CCPA / CPRA (California)' },
  { id: 'childrens-privacy', label: '7. Children’s privacy' },
  { id: 'data-retention', label: '8. Data retention' },
  { id: 'policy-changes', label: '9. Changes to this Privacy Policy' },
  { id: 'contact-us', label: '10. How to contact us' },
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
        description="Read how AJN PDF processes PDF files locally with zero uploads, and how cookies and future advertising or analytics work."
        path="/privacy-policy"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
          Privacy Policy
        </h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {SITE_CONFIG.lastUpdated}</p>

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
            our website, how our free browser-based PDF tools treat your documents, and how
            advertising or analytics cookies work when enabled.
          </p>

          <section id="local-processing" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              1. Local browser processing (no file uploads)
            </h2>
            <p className="mb-3">
              Every PDF and image tool on {SITE_CONFIG.name}—including Merge PDF, Split PDF,
              Compress PDF, JPG to PDF, PDF to JPG, and Text to PDF—runs completely locally inside
              your web browser on your own computer, tablet, or phone.
            </p>
            <p>
              <strong>Your PDF and image files are never uploaded, transmitted, or stored</strong>{' '}
              on our servers or any third-party cloud storage. When you select a file, your browser
              reads it straight from your device memory, performs the edit locally, and returns the
              result directly to your Downloads folder. Because we never receive your files, we
              cannot view, copy, share, or recover any document you process.
            </p>
          </section>

          <section id="data-collected" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">2. Information we collect</h2>
            <p className="mb-3">
              While your document contents stay strictly on your device, visiting a public website
              involves standard technical data:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Log data:</strong> Like most websites, our hosting provider automatically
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
                <strong>Analytics:</strong> We do not currently run third-party analytics tracking on
                this site. We may add privacy-friendly analytics in the future and will update this
                policy before doing so. Any future analytics will never inspect your PDF or image
                files.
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
              Ads are not currently active on {SITE_CONFIG.name}. To help keep the tools free
              without registration or paywalls, we plan to use Google AdSense. When ads are enabled
              on this site, advertisements may appear in designated editorial areas (never on file
              upload, processing, result, or error screens):
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                When ads are enabled on this site, third-party vendors, including Google, may use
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
              Apart from our web hosting infrastructure and, when ads are enabled on this site,
              Google AdSense (and any Google-certified ad partners enabled through AdSense), we do
              not sell, rent, or trade personal information to third parties. External ad networks
              are governed by their own privacy policies and may only set optional cookies according
              to your consent settings.
            </p>
          </section>

          <section id="gdpr-rights" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              5. Your rights under GDPR (EEA &amp; UK residents)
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
              6. Your rights under CCPA / CPRA (California residents)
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
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">7. Children’s privacy</h2>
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
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">8. Data retention</h2>
            <p>
              Because PDF and image files are processed solely in your browser, we retain zero
              uploaded document copies. Standard server security logs are rotated automatically by
              our hosting provider on a short operational schedule. Any email support
              correspondence you send us is kept only as long as needed to resolve your request.
            </p>
          </section>

          <section id="policy-changes" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              9. Changes to this Privacy Policy
            </h2>
            <p>
              We may update this Privacy Policy from time to time as we add features or comply with
              updated legal requirements. Whenever we make changes, we will post the revised version
              on this page and update the “Last updated” date at the top. Continued use of{' '}
              {SITE_CONFIG.name} after updates take effect means you accept the revised policy.
            </p>
          </section>

          <section id="contact-us" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">10. How to contact us</h2>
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
