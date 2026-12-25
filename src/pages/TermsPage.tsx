import { formatUpdated, pageUpdatedIso } from '../config/pageDates';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const TOC_ITEMS = [
  { id: 'acceptance', label: '1. Acceptance of these terms' },
  { id: 'acceptable-use', label: '2. Acceptable use' },
  { id: 'user-responsibility', label: '3. User responsibility & copyright' },
  { id: 'no-warranty', label: '4. No warranty' },
  { id: 'limitation-of-liability', label: '5. Limitation of liability' },
  { id: 'service-changes', label: '6. Changes to the service' },
  { id: 'premium', label: '7. Premium passes' },
  { id: 'intellectual-property', label: '8. Intellectual property' },
  { id: 'governing-law', label: '9. Governing law (India)' },
  { id: 'contact', label: '10. Contact us' },
];

export default function TermsPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Terms of Service', path: '/terms-of-service' },
  ];

  return (
    <>
      <SeoHead
        title="Terms of Service | AJN PDF"
        description="Read the Terms of Service governing acceptable use, intellectual property, liability, and Indian governing law for AJN PDF."
        path="/terms-of-service"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
          Terms of Service
        </h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {formatUpdated(pageUpdatedIso('/terms-of-service'))}</p>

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
          <section id="acceptance" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              1. Acceptance of these terms
            </h2>
            <p>
              By accessing or using {SITE_CONFIG.name} ({SITE_CONFIG.domain}), you agree to follow
              these Terms of Service as well as our{' '}
              <Link to="/privacy-policy" className="text-brand font-medium hover:underline">
                Privacy Policy
              </Link>
              ,{' '}
              <Link to="/disclaimer" className="text-brand font-medium hover:underline">
                Disclaimer
              </Link>
              , and{' '}
              <Link to="/cookie-policy" className="text-brand font-medium hover:underline">
                Cookie Policy
              </Link>
              . If you do not agree with any part of these terms, please stop using the website.
            </p>
          </section>

          <section id="acceptable-use" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">2. Acceptable use</h2>
            <p className="mb-3">
              {SITE_CONFIG.name} provides free, browser-based PDF and image utilities for lawful
              personal, educational, and business tasks. You agree not to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Use the website for any unlawful, fraudulent, or harmful purpose.</li>
              <li>
                Attempt to interfere with, overload, scrape, or disrupt the website’s hosting,
                scripts, or security controls.
              </li>
              <li>
                Bypass or tamper with advertisements or consent mechanisms in violation of
                applicable laws.
              </li>
              <li>
                Repackage, mirror, or resell {SITE_CONFIG.name} as a competing commercial service
                without prior written permission.
              </li>
            </ul>
          </section>

          <section id="user-responsibility" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              3. User responsibility &amp; copyright
            </h2>
            <p className="mb-3">
              All document processing happens locally on your own device; we never receive or inspect
              your files. You are solely responsible for the PDFs, photos, and other files you
              choose to process using our tools.
            </p>
            <p>
              By using {SITE_CONFIG.name}, you confirm that you own the rights to the files you
              process—or have legal authorization from the copyright owner—and that processing them
              does not infringe any copyright, trademark, confidentiality obligation, or third-party
              right. Always keep original backup copies of important documents before modifying them.
            </p>
          </section>

          <section id="no-warranty" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">4. No warranty</h2>
            <p>
              {SITE_CONFIG.name} is offered completely free of charge on an “as-is” and
              “as-available” basis. To the fullest extent permitted by law, we make no express or
              implied warranties regarding uninterrupted uptime, browser compatibility, exact visual
              rendering, compression ratios, or fitness for any specific purpose.
            </p>
          </section>

          <section id="limitation-of-liability" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">5. Limitation of liability</h2>
            <p>
              To the maximum extent permitted by applicable law, {SITE_CONFIG.name} and its operator
              shall not be liable for any direct, indirect, incidental, consequential, or special
              damages—including loss of data, lost profits, missed deadlines, or corrupted
              files—arising out of your use of or inability to use the website, even if advised of
              the possibility of such damages.
            </p>
          </section>

          <section id="service-changes" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">6. Changes to the service</h2>
            <p>
              We may add, modify, update, or discontinue any tool, feature, file-size limit, or
              section of {SITE_CONFIG.name} at any time without prior notice. We may also revise
              these Terms of Service periodically by updating the “Last updated” date at the top of
              this page.
            </p>
          </section>

          <section id="premium" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">7. Premium passes</h2>
            <p>
              Premium is optional. It is sold as a pass for 30 days (₹49) or 365 days (₹399), paid once
              through Razorpay, and linked to the Google account you sign in with. A pass does not
              renew automatically. If you buy a pass while another is active, the new one starts when
              the current one ends.
            </p>
            <ul className="list-disc pl-5 mt-3 space-y-1.5">
              <li>
                While a pass is active you get bigger file limits (up to 250 MB per file, 150 MB in
                Edit PDF), batches of up to 50 files, no ads on {SITE_CONFIG.name}, and priority email
                support.
              </li>
              <li>
                Files are still processed on your device, so very large files can fail on devices with
                little memory. Premium does not guarantee that every file can be processed.
              </li>
              <li>
                We will not reduce the benefits of a pass you have already paid for during its term. If
                we ever have to stop offering Premium, we will refund the unused part of active passes.
              </li>
              <li>
                Passes are for your own use. Sharing one account between people is not allowed.
              </li>
              <li>
                Refunds follow the <Link to="/refund-policy" className="text-brand hover:underline">Refund Policy</Link>.
              </li>
            </ul>
          </section>

          <section id="intellectual-property" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">8. Intellectual property</h2>
            <p>
              All original content on {SITE_CONFIG.name}—including the site design, text, blog
              guides, logo, and custom source code—is owned by {SITE_CONFIG.name} or licensed for
              use here, and is protected under applicable copyright and intellectual property laws.
              Open-source libraries used in the browser retain their respective licenses. We claim no
              ownership whatsoever over any documents or images you create or edit with our tools.
            </p>
          </section>

          <section id="governing-law" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">9. Governing law (India)</h2>
            <p>
              These Terms of Service are governed by and construed in accordance with the laws of
              India, without regard to conflict-of-law principles. Any disputes arising from or
              relating to the use of {SITE_CONFIG.name} shall be subject to the exclusive
              jurisdiction of the competent courts in India.
            </p>
          </section>

          <section id="contact" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">10. Contact us</h2>
            <p>
              If you have questions about these Terms of Service, please email{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>{' '}
              or reach us through our{' '}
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
