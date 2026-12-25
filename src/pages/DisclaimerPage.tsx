import { formatUpdated, pageUpdatedIso } from '../config/pageDates';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const TOC_ITEMS = [
  { id: 'as-is-results', label: '1. Tools and results provided as-is' },
  { id: 'no-professional-advice', label: '2. Not legal or professional advice' },
  { id: 'output-quality', label: '3. No guarantee of output quality' },
  { id: 'third-party-links-ads', label: '4. Third-party links and advertisements' },
  { id: 'contact', label: '5. Questions or corrections' },
];

export default function DisclaimerPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Disclaimer', path: '/disclaimer' },
  ];

  return (
    <>
      <SeoHead
        title="Disclaimer | AJN PDF"
        description="Read the AJN PDF disclaimer covering as-is client-side results, no professional advice, output quality limits, and third-party ads."
        path="/disclaimer"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
          Disclaimer
        </h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {formatUpdated(pageUpdatedIso('/disclaimer'))}</p>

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
          <section id="as-is-results" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              1. Tools and results provided as-is
            </h2>
            <p>
              All PDF utilities, guides, and information on {SITE_CONFIG.name} ({SITE_CONFIG.domain})
              are provided on an “as-is” and “as-available” basis. Because our tools execute directly
              inside your web browser without server-side processing, performance and success depend
              on your device’s available memory, operating system, and browser capabilities. Always
              retain an untouched backup copy of important original files.
            </p>
          </section>

          <section id="no-professional-advice" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              2. Not legal or professional advice
            </h2>
            <p>
              The articles, privacy checklists, and tutorials published on {SITE_CONFIG.name} are
              intended strictly for general informational and educational purposes. Nothing on this
              website constitutes legal, compliance, cybersecurity, financial, or professional advice.
              If you handle regulated documents under specific industry or legal rules (such as
              healthcare, legal, or banking mandates), consult a qualified professional before
              relying on any online tool.
            </p>
          </section>

          <section id="output-quality" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              3. No guarantee of output quality
            </h2>
            <p className="mb-3">
              We do not guarantee that every PDF or image file will convert, merge, split, or
              compress without visual differences or errors. Complex PDF features—such as custom
              embedded fonts, interactive form scripts, digital signatures, or damaged file
              structures—may render differently across browsers.
            </p>
            <p>
              In particular, our Compress PDF tool converts pages into JPEG images inside a rebuilt
              PDF container, which means text inside compressed output is no longer selectable
              or searchable, and image clarity depends on the preset selected. Always review
              downloaded files before submitting them to portals, clients, or printers.
            </p>
          </section>

          <section id="third-party-links-ads" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              4. Third-party links and advertisements
            </h2>
            <p>
              When ads are enabled on this site, {SITE_CONFIG.name} may display third-party
              advertisements through Google AdSense and may link to external websites for reference.
              We do not endorse, control, or assume responsibility for the accuracy, products,
              services, or privacy practices of any advertiser or external website. Clicking an ad
              or external link is entirely at your own discretion.
            </p>
          </section>

          <section id="contact" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">5. Questions or corrections</h2>
            <p>
              If you notice an inaccuracy or have questions about this Disclaimer, please email{' '}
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
