import { Link } from 'react-router-dom';
import { SITE_CONFIG, TOOLS_LIST, toCanonicalUrl } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { TrustStrip } from '../components/TrustStrip';

export default function AboutPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
  ];

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `About ${SITE_CONFIG.name}`,
    url: toCanonicalUrl('/about'),
    description:
      'Learn about AJN PDF’s mission, who builds and maintains the six client-side PDF tools, browser processing, and technical limits.',
    mainEntity: {
      '@type': 'Person',
      name: SITE_CONFIG.ownerName,
      url: toCanonicalUrl('/about'),
      worksFor: {
        '@type': 'Organization',
        name: SITE_CONFIG.name,
        url: toCanonicalUrl('/'),
      },
    },
  };

  return (
    <>
      <SeoHead
        title="About AJN PDF – Private Browser PDF Toolkit"
        description="AJN PDF is a free set of PDF tools that run inside your browser. Learn who builds it, how files stay on your device and how the site is funded."
        path="/about"
        breadcrumbs={breadcrumbs}
        jsonLd={pageSchema}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-4">
          About AJN PDF
        </h1>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-7 text-gray-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">Purpose and mission</h2>
            <p>
              {SITE_CONFIG.name} exists to make everyday PDF tasks—merging packets, extracting
              pages, reducing attachment sizes, converting between images and PDFs, and turning
              plain text into clean PDFs—simple and private. Many online PDF utilities lock basic
              features behind mandatory accounts, stamp watermarks across pages, or upload
              confidential contracts, bank statements, and tax forms to remote servers.{' '}
              {SITE_CONFIG.name} was created so anyone on a laptop, tablet, or smartphone can
              complete routine PDF jobs in their browser without handing over personal files or
              installing desktop software.
            </p>
          </section>

          <section id="author" className="scroll-mt-24">
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">Who runs AJN PDF</h2>
            <p className="mb-3">
              {SITE_CONFIG.name} is independently built, written, and maintained by{' '}
              <strong>{SITE_CONFIG.ownerName}</strong> in <strong>{SITE_CONFIG.ownerLocation}</strong>.
              The project was built out of a practical need for a lightweight, honest set of six
              core PDF tools that run directly inside modern web browsers without server upload
              queues, registration walls, or dark-pattern download screens.
            </p>
            <p>
              You can reach {SITE_CONFIG.ownerName} directly with bug reports, feature suggestions,
              or editorial corrections by emailing{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>{' '}
              or visiting the{' '}
              <Link to="/contact" className="text-brand font-medium hover:underline">
                Contact page
              </Link>
              . To read how our tutorials and documentation are written and maintained, see our{' '}
              <Link to="/editorial-policy" className="text-brand font-medium hover:underline">
                Editorial Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              How the tools work privately in your browser
            </h2>
            <p>
              Unlike server-based web converters that transmit documents across the internet to a
              backend queue, {SITE_CONFIG.name} executes every operation inside your own web browser
              tab. When you open a tool and select a PDF or photo, your browser reads the binary
              data straight from local disk or your camera roll into temporary tab memory. Merging,
              page extraction, image-to-PDF assembly, and plain text-to-PDF conversion run through{' '}
              <code>pdf-lib</code>, while page thumbnails, JPG exports, and canvas compression run
              through Mozilla’s <code>pdf.js</code> engine and HTML5 Canvas. Once you click
              download, your browser hands back a fresh local file—and when you clear the workspace
              or close the tab, temporary memory is released. Zero document bytes ever cross the
              network.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">What makes AJN PDF different</h2>
            <p className="mb-4">
              {SITE_CONFIG.name} focuses on six core PDF tools—Merge PDF, Split PDF, Compress PDF,
              JPG to PDF, PDF to JPG, and Text to PDF—rather than cluttering the screen with dozens
              of unrelated widgets. There are no account walls, no daily task caps, no watermarks,
              and no server upload queues. Every interface is designed for both desktop and mobile
              screens with keyboard-accessible controls and explicit error messages.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {TOOLS_LIST.map((tool) => (
                <li key={tool.id}>
                  <Link
                    to={tool.path}
                    className="block rounded-xl border border-gray-200 p-4 hover:border-brand-tint-border transition-colors"
                  >
                    <span className="font-semibold text-gray-900 block">{tool.name}</span>
                    <span className="text-sm text-gray-600">{tool.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">
              Honest limits and trade-offs
            </h2>
            <p>
              Because everything runs on your own hardware instead of a remote server cluster,
              processing speed depends on your device’s available RAM and processor. To keep browser
              tabs stable, all tools enforce a 100 MB per-file limit. On older smartphones or
              low-memory laptops, rendering dozens of high-resolution pages at once in PDF to JPG or
              Compress PDF can take extra seconds or approach browser memory ceilings—splitting very
              long documents into smaller sections first helps avoid slowdowns. Additionally,
              client-side compression rasterizes pages as JPEG images to achieve file size
              reductions (using Best Quality at 1.5x / 88%, Balanced at 1.0x / 72%, Maximum at
              0.7x / 50%, or a Manual KB/MB target), meaning text in compressed PDFs becomes
              non-selectable, and password-protected PDFs must be unlocked by you before editing.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 mb-2.5">Questions or feedback</h2>
            <p>
              If you run into a file that behaves unexpectedly or want to suggest an improvement,
              please visit the{' '}
              <Link to="/contact" className="text-brand font-medium hover:underline">
                Contact page
              </Link>{' '}
              or write to{' '}
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="text-brand font-medium hover:underline"
              >
                {SITE_CONFIG.email}
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-8">
          <TrustStrip />
        </div>
      </div>
    </>
  );
}
