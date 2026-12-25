import { formatUpdated, pageUpdatedIso } from '../config/pageDates';
import { Link } from 'react-router-dom';
import { SITE_CONFIG } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

const TOC_ITEMS = [
  { id: 'how-guides-are-written', label: '1. How our guides and documentation are written' },
  { id: 'technical-verification', label: '2. Technical verification against our live code' },
  { id: 'accuracy-and-honest-limits', label: '3. Accuracy, no fake claims, and honest limits' },
  { id: 'corrections-and-updates', label: '4. How we handle corrections and updates' },
  { id: 'advertising-independence', label: '5. Advertising separation and placement policy' },
];

export default function EditorialPolicyPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Editorial Policy', path: '/editorial-policy' },
  ];

  return (
    <>
      <SeoHead
        title="Editorial Policy | AJN PDF"
        description="Read how AJN PDF writes and verifies PDF guides against actual tool behavior, handles corrections, and separates advertising from content."
        path="/editorial-policy"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-2">
          Editorial Policy
        </h1>
        <p className="text-sm text-gray-500 mb-6">Last updated: {formatUpdated(pageUpdatedIso('/editorial-policy'))}</p>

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
            At {SITE_CONFIG.name} ({SITE_CONFIG.domain}), every tool page and blog tutorial is
            written to help readers solve practical document tasks—merging packets, extracting page
            ranges, shrinking file sizes for email or online portals, converting between PDFs and
            images, and turning plain text into clean PDFs. This Editorial Policy explains how
            content on {SITE_CONFIG.name} is written, checked against our actual codebase, updated
            when errors are reported, and kept independent from advertising.
          </p>

          <section id="how-guides-are-written" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              1. How our guides and documentation are written
            </h2>
            <p className="mb-3">
              All articles, step-by-step instructions, and troubleshooting guides on{' '}
              {SITE_CONFIG.name} are produced and reviewed by <strong>{SITE_CONFIG.ownerName}</strong>{' '}
              ({SITE_CONFIG.ownerLocation}), who also builds and maintains the site’s client-side
              PDF tools. Writing the documentation alongside the software ensures that every guide
              reflects how the tools actually behave in a real browser on desktop and mobile
              devices.
            </p>
            <p>
              We write for everyday people dealing with real administrative tasks—job applications,
              university submissions, expense reports, lease agreements, and mobile scans—using
              plain English rather than vague marketing slogans. We never copy paragraphs from other
              websites or pad articles with repetitive filler text.
            </p>
          </section>

          <section id="technical-verification" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              2. Technical verification against our live code
            </h2>
            <p className="mb-3">
              Before any tool instruction or blog guide is published, every technical statement is
              checked directly against the parameters in our PDF processing engine:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Exact preset and limit disclosure:</strong> When we describe compression or
                conversion behavior, we cite the exact scales, JPEG quality levels, pixel caps (such
                as the 4096-pixel maximum canvas side or 3000-pixel image downscale threshold),
                thumbnail preview limits (48 pages in Split PDF), and file size limits (100 MB per
                file) implemented in our code.
              </li>
              <li>
                <strong>No invented benchmarks or external promises:</strong> When an external
                service rule varies by provider—such as email attachment size limits or application
                portal upload limits—we instruct readers to verify their provider’s or portal’s
                current stated limit rather than quoting unverified numbers.
              </li>
              <li>
                <strong>Browser and device testing:</strong> Workflows for iOS Safari, Android
                Chrome, and desktop browsers are tested against standard system file pickers and
                Downloads folders so step-by-step directions match what users see on screen.
              </li>
            </ul>
          </section>

          <section id="accuracy-and-honest-limits" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              3. Accuracy, no fake claims, and honest limits
            </h2>
            <p className="mb-3">
              We prohibit unverifiable superlatives, fabricated user counts, fake testimonials,
              invented case studies, or synthetic star ratings anywhere on {SITE_CONFIG.name}. We
              only state what our code verifiably does.
            </p>
            <p>
              Just as importantly, every tool page and tutorial explicitly documents what the tool{' '}
              <em>cannot</em> do. For example, we clearly inform readers before and after
              compression that our browser-based compressor renders pages into JPEG images—making
              text inside the compressed PDF non-selectable—and that password-protected PDFs must be
              unlocked by the user before they can be merged, split, compressed, or converted.
            </p>
          </section>

          <section id="corrections-and-updates" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              4. How we handle corrections and updates
            </h2>
            <p className="mb-3">
              Browser APIs, mobile operating systems, and open-source PDF libraries evolve over
              time. Whenever we change a tool’s behavior, adjust a limit, or discover an outdated or
              unclear instruction in an article, we update the affected page promptly and revise its
              displayed “Last updated” or “Updated” date.
            </p>
            <p>
              If you spot a factual error, broken link, typo, or confusing instruction on any page
              of {SITE_CONFIG.name}, please report it by emailing{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>{' '}
              or submitting a message on our{' '}
              <Link to="/contact" className="text-brand font-medium hover:underline">
                Contact page
              </Link>
              . We review all correction reports and usually reply within 2 business days.
            </p>
          </section>

          <section id="advertising-independence" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              5. Advertising separation and placement policy
            </h2>
            <p className="mb-3">
              To keep {SITE_CONFIG.name} free to use without subscriptions, paywalls, or account
              signups, the site may display advertisements through Google AdSense when enabled. Our
              editorial content and tool behavior are strictly independent of advertising:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong>Clear labeling and separation:</strong> Every advertisement container is
                visibly labeled “Advertisement” and placed inside a reserved minimum-height frame so
                it never shifts page layout or masquerades as an action button.
              </li>
              <li>
                <strong>Never placed on interactive tool screens:</strong> Advertisements are never
                shown inside file upload dropzones, processing progress screens, download result
                cards, or error banners, and are always kept well away from Download or Start over
                buttons.
              </li>
              <li>
                <strong>Never placed on low-content or legal pages:</strong> We do not place
                advertisements on our 404 page, Contact page, About page, or legal policy pages.
              </li>
            </ul>
          </section>

          <div className="pt-6 border-t border-gray-200 text-sm text-gray-600 flex flex-wrap gap-x-5 gap-y-2">
            <span>Related pages:</span>
            <Link to="/about" className="text-brand font-medium hover:underline">
              About
            </Link>
            <Link to="/contact" className="text-brand font-medium hover:underline">
              Contact
            </Link>
            <Link to="/privacy-policy" className="text-brand font-medium hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="text-brand font-medium hover:underline">
              Terms of Service
            </Link>
            <Link to="/disclaimer" className="text-brand font-medium hover:underline">
              Disclaimer
            </Link>
            <Link to="/cookie-policy" className="text-brand font-medium hover:underline">
              Cookie Policy
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
