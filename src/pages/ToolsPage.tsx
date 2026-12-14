import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Smartphone, WifiOff } from 'lucide-react';
import { SITE_CONFIG, TOOLS_LIST, TOOL_GROUPS, toCanonicalUrl } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { ToolIcon } from '../components/ToolIcon';
import { TrustStrip } from '../components/TrustStrip';
import { hasSharedFlag, peekSharedFile } from '../utils/sharedFile';
import { formatBytes } from '../utils/pdfEngine';

const GROUP_INTRO: Record<(typeof TOOL_GROUPS)[number], string> = {
  'Edit & Sign': 'Change what is on the page: type text, cover mistakes, sign, stamp and number pages.',
  Organize: 'Put pages in the right order, combine files, take pages out and fix sideways scans.',
  Optimize: 'Make files and photos small enough for email, WhatsApp and online application forms.',
  Convert: 'Turn images, photos of paper and text into PDFs, and PDF pages into images.',
  Security: 'Add or remove PDF passwords with real AES-256 encryption, without uploading anything.',
};

const PDF_TOOL_IDS = ['edit', 'sign', 'fill-form', 'compress', 'organize', 'merge', 'split', 'rotate', 'watermark', 'page-numbers', 'protect', 'unlock', 'ocr', 'pdf-to-jpg'];
const IMAGE_TOOL_IDS = ['resize-image', 'jpg-to-pdf', 'ocr'];

function SharedFileBanner() {
  const [shared, setShared] = useState<File | null>(null);
  useEffect(() => {
    if (!hasSharedFlag()) return;
    void peekSharedFile().then(setShared);
  }, []);
  if (!shared) return null;
  const isPdf = shared.type === 'application/pdf' || shared.name.toLowerCase().endsWith('.pdf');
  const ids = isPdf ? PDF_TOOL_IDS : IMAGE_TOOL_IDS;
  const tools = ids.map((id) => TOOLS_LIST.find((t) => t.id === id)).filter((t): t is (typeof TOOLS_LIST)[number] => Boolean(t));
  return (
    <section aria-label="Shared file" className="mb-8 rounded-2xl border border-brand-tint-border bg-brand-tint p-5">
      <p className="text-sm font-semibold text-gray-900">
        You shared <span className="break-all">{shared.name}</span> ({formatBytes(shared.size)}). What do you want to do?
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {tools.map((tool) => (
          <Link
            key={tool.id}
            to={`${tool.path}?shared=1`}
            className="min-h-[44px] px-3.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold text-gray-800 inline-flex items-center gap-2 hover:border-brand"
          >
            <ToolIcon id={tool.id} className="w-4 h-4 text-brand" />
            {tool.name}
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function ToolsPage() {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'All PDF tools', path: '/tools' },
  ];

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${SITE_CONFIG.name} PDF tools`,
    itemListElement: TOOLS_LIST.map((tool, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: tool.name,
      url: toCanonicalUrl(tool.path),
    })),
  };

  return (
    <>
      <SeoHead
        title={`All ${TOOLS_LIST.length} Free PDF Tools – Edit, Sign, Merge, Compress | AJN PDF`}
        description={`Every AJN PDF tool in one place: edit, sign, merge, split, compress, organize, rotate, watermark and convert PDFs free in your browser. ${TOOLS_LIST.length} tools, no upload.`}
        path="/tools"
        breadcrumbs={breadcrumbs}
        jsonLd={itemList}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />
        <div className="max-w-3xl mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">All PDF tools</h1>
          <p className="mt-3 text-base sm:text-lg text-gray-600 leading-relaxed">
            {TOOLS_LIST.length} free tools for everyday PDF and photo jobs. Each one runs inside your browser, so your
            documents stay on your phone or computer the whole time. No account, no watermark, no waiting for uploads.
          </p>
        </div>

        <SharedFileBanner />

        {TOOL_GROUPS.map((group) => {
          const tools = TOOLS_LIST.filter((t) => t.group === group);
          if (tools.length === 0) return null;
          const headingId = `group-${group.toLowerCase().replace(/[^a-z]+/g, '-')}`;
          return (
            <section key={group} aria-labelledby={headingId} className="mb-10">
              <h2 id={headingId} className="text-xl sm:text-2xl font-bold text-gray-900">
                {group}
              </h2>
              <p className="mt-1 mb-4 text-sm sm:text-base text-gray-600">{GROUP_INTRO[group]}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {tools.map((tool) => (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    className="relative h-full bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md hover:border-brand-tint-border transition-all p-5 flex flex-col justify-between group"
                  >
                    {tool.isNew && (
                      <span className="absolute top-4 right-4 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        New
                      </span>
                    )}
                    <div>
                      <div className="w-11 h-11 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center mb-3">
                        <ToolIcon id={tool.id} className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 mb-1">{tool.name}</h3>
                      <p className="text-sm text-gray-600 leading-relaxed">{tool.description}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand group-hover:translate-x-0.5 transition-transform">
                      {tool.actionLabel}
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}

        <section aria-labelledby="how-tools-work" className="mt-4 bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
          <h2 id="how-tools-work" className="text-2xl font-bold text-gray-900 mb-4">
            How these tools keep your files private
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-gray-600 text-sm sm:text-base leading-relaxed">
            <div>
              <Lock className="w-5 h-5 text-emerald-600 mb-2" aria-hidden="true" />
              <p>
                <strong className="text-gray-900">Processed on your device.</strong> When you open a file, your browser reads it
                into memory and does the work with built-in code. The file is not sent to a server.
              </p>
            </div>
            <div>
              <Smartphone className="w-5 h-5 text-brand mb-2" aria-hidden="true" />
              <p>
                <strong className="text-gray-900">Made for phones.</strong> Large buttons, a bottom toolbar in the editor and
                one-tap sharing make quick fixes practical without a computer.
              </p>
            </div>
            <div>
              <WifiOff className="w-5 h-5 text-brand mb-2" aria-hidden="true" />
              <p>
                <strong className="text-gray-900">Install it like an app.</strong> Add AJN PDF to your home screen from your
                browser menu. Tools you have opened before keep working even with a weak connection.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-8">
          <TrustStrip />
        </div>
      </div>
    </>
  );
}
