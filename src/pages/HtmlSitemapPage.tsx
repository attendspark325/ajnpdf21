import { pageUpdatedIso } from '../config/pageDates';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  Search,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { SITE_CONFIG, TOOLS_LIST, toCanonicalUrl, PREMIUM_PUBLIC } from '../config/site';
import { BLOG_POSTS } from '../data/blogPosts';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

type SitemapCategory = 'all' | 'tools' | 'blog' | 'company' | 'legal';

interface SitemapEntry {
  label: string;
  path: string;
  description: string;
  category: Exclude<SitemapCategory, 'all'>;
  badge?: string;
  lastmod: string;
  changefreq: 'weekly' | 'monthly';
  priority: string;
}

const COMPANY_LINKS: SitemapEntry[] = [
  {
    label: 'Home',
    path: '/',
    description:
      'Main dashboard featuring all six client-side PDF tools, privacy overview, and latest tutorial guides.',
    category: 'company',
    badge: 'Landing Page',
    lastmod: pageUpdatedIso('/'),
    changefreq: 'weekly',
    priority: '1.0',
  },
  {
    label: 'About',
    path: '/about',
    description:
      'Who builds and maintains AJN PDF, how local browser processing works, and technical limits.',
    category: 'company',
    badge: 'Transparency',
    lastmod: pageUpdatedIso('/about'),
    changefreq: 'monthly',
    priority: '0.6',
  },
  {
    label: 'Contact',
    path: '/contact',
    description:
      'Reach us by email or contact form for technical support, bug reports, or guide corrections.',
    category: 'company',
    badge: 'Support',
    lastmod: pageUpdatedIso('/contact'),
    changefreq: 'monthly',
    priority: '0.6',
  },
  {
    label: 'Blog',
    path: '/blog',
    description:
      'Practical tutorials on PDF compression, mobile merging, image conversion, and document privacy.',
    category: 'company',
    badge: `${BLOG_POSTS.length} Guides`,
    lastmod: pageUpdatedIso('/blog'),
    changefreq: 'weekly',
    priority: '0.8',
  },
];

const LEGAL_LINKS: SitemapEntry[] = [
  {
    label: 'Privacy Policy',
    path: '/privacy-policy',
    description:
      'How local browser processing protects your files, server log data, cookies, and user privacy rights.',
    category: 'legal',
    badge: 'Policy',
    lastmod: pageUpdatedIso('/privacy-policy'),
    changefreq: 'monthly',
    priority: '0.5',
  },
  {
    label: 'Terms of Service',
    path: '/terms-of-service',
    description:
      'Acceptable use, copyright responsibility, local execution disclaimers, and governing law.',
    category: 'legal',
    badge: 'Terms',
    lastmod: pageUpdatedIso('/terms-of-service'),
    changefreq: 'monthly',
    priority: '0.5',
  },
  {
    label: 'Disclaimer',
    path: '/disclaimer',
    description:
      'As-is tool output, no professional legal advice, and document verification recommendations.',
    category: 'legal',
    badge: 'Notice',
    lastmod: pageUpdatedIso('/disclaimer'),
    changefreq: 'monthly',
    priority: '0.5',
  },
  {
    label: 'Cookie Policy',
    path: '/cookie-policy',
    description:
      'What the site stores in your browser, advertising cookies, and your consent choices.',
    category: 'legal',
    badge: 'Cookies',
    lastmod: pageUpdatedIso('/cookie-policy'),
    changefreq: 'monthly',
    priority: '0.5',
  },
  {
    label: 'Editorial Policy',
    path: '/editorial-policy',
    description:
      'How our guides are written, verified against our live tool code, corrected, and separated from ads.',
    category: 'legal',
    badge: 'Standards',
    lastmod: pageUpdatedIso('/editorial-policy'),
    changefreq: 'monthly',
    priority: '0.5',
  },
  {
    label: 'Refund Policy',
    path: '/refund-policy',
    description: 'How Premium passes are delivered, cancelled and refunded.',
    category: 'legal',
    badge: 'Payments',
    lastmod: pageUpdatedIso('/refund-policy'),
    changefreq: 'monthly',
    priority: '0.4',
  },
  ...(PREMIUM_PUBLIC
    ? [
        {
          label: 'Premium & Pricing',
          path: '/pricing',
          description: 'Optional passes for bigger files, bigger batches, no ads and priority support.',
          category: 'company',
          badge: 'Premium',
          lastmod: pageUpdatedIso('/pricing'),
          changefreq: 'monthly',
          priority: '0.6',
        } as SitemapEntry,
      ]
    : []),
  {
    label: 'HTML Sitemap',
    path: '/sitemap',
    description:
      'Complete interactive directory and XML feed index of all public pages on AJN PDF.',
    category: 'legal',
    badge: 'Index',
    lastmod: pageUpdatedIso('/sitemap'),
    changefreq: 'weekly',
    priority: '0.5',
  },
];

const TOOL_ENTRIES: SitemapEntry[] = TOOLS_LIST.map((tool) => ({
  label: tool.name,
  path: tool.path,
  description: tool.description,
  category: 'tools',
  badge: 'Client-Side Tool',
  lastmod: pageUpdatedIso(tool.path, true),
  changefreq: 'weekly',
  priority: '0.9',
}));

const BLOG_ENTRIES: SitemapEntry[] = BLOG_POSTS.map((post) => ({
  label: post.title,
  path: `/blog/${post.slug}`,
  description: post.excerpt,
  category: 'blog',
  badge: post.category,
  lastmod: post.modifiedIso,
  changefreq: 'monthly',
  priority: '0.7',
}));

const ALL_SITEMAP_ENTRIES: SitemapEntry[] = [
  ...COMPANY_LINKS.slice(0, 1),
  ...TOOL_ENTRIES,
  ...COMPANY_LINKS.slice(3, 4),
  ...BLOG_ENTRIES,
  ...COMPANY_LINKS.slice(1, 3),
  ...LEGAL_LINKS,
];

function buildXmlSitemapString(): string {
  const urlBlocks = ALL_SITEMAP_ENTRIES.map((entry) => {
    const loc = toCanonicalUrl(entry.path);
    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${entry.lastmod}</lastmod>`,
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlBlocks,
    '</urlset>',
  ].join('\n');
}

export default function HtmlSitemapPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<SitemapCategory>('all');
  const [showXmlPreview, setShowXmlPreview] = useState(false);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [copiedXml, setCopiedXml] = useState(false);

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Sitemap', path: '/sitemap' },
  ];

  const xmlSitemapContent = useMemo(() => buildXmlSitemapString(), []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesFilter = (entry: SitemapEntry): boolean => {
    if (activeCategory !== 'all' && entry.category !== activeCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      entry.label.toLowerCase().includes(normalizedQuery) ||
      entry.path.toLowerCase().includes(normalizedQuery) ||
      entry.description.toLowerCase().includes(normalizedQuery) ||
      (entry.badge && entry.badge.toLowerCase().includes(normalizedQuery)) ||
      false
    );
  };

  const filteredTools = TOOL_ENTRIES.filter(matchesFilter);
  const filteredCompany = COMPANY_LINKS.filter(matchesFilter);
  const filteredBlog = BLOG_ENTRIES.filter(matchesFilter);
  const filteredLegal = LEGAL_LINKS.filter(matchesFilter);

  const totalVisibleCount =
    filteredTools.length +
    filteredCompany.length +
    filteredBlog.length +
    filteredLegal.length;

  const handleCopyUrl = async (path: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    const fullUrl = toCanonicalUrl(path);
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPath(path);
      setTimeout(() => {
        setCopiedPath((prev) => (prev === path ? null : prev));
      }, 2000);
    } catch {
      // Clipboard permission denied
    }
  };

  const handleCopyXml = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(xmlSitemapContent);
      setCopiedXml(true);
      setTimeout(() => setCopiedXml(false), 2000);
    } catch {
      // Clipboard permission denied
    }
  };

  const handleDownloadXml = () => {
    if (typeof document === 'undefined') {
      return;
    }
    const blob = new Blob([xmlSitemapContent], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const categoryTabs: { id: SitemapCategory; label: string; count: number }[] = [
    { id: 'all', label: 'All Pages', count: ALL_SITEMAP_ENTRIES.length },
    { id: 'tools', label: 'PDF Tools', count: TOOL_ENTRIES.length },
    { id: 'blog', label: 'Blog Guides', count: BLOG_ENTRIES.length },
    { id: 'company', label: 'Company', count: COMPANY_LINKS.length },
    { id: 'legal', label: 'Legal & Policies', count: LEGAL_LINKS.length },
  ];

  return (
    <>
      <SeoHead
        title="Sitemap – All Tools, Guides & Policies | AJN PDF"
        description={`Every page on AJN PDF in one place: all ${TOOLS_LIST.length} free PDF tools, size presets, how-to guides from the blog, company information and legal policies.`}
        path="/sitemap"
        breadcrumbs={breadcrumbs}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${SITE_CONFIG.name} Sitemap`,
          url: toCanonicalUrl('/sitemap'),
          description:
            'Complete directory of all public PDF tools, guides, company pages, and legal policies on AJN PDF.',
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-14">
        <Breadcrumbs items={breadcrumbs} />

        {/* Header & Summary Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-brand-tint text-brand-hover text-xs font-semibold mb-3">
                <FolderTree className="w-3.5 h-3.5" aria-hidden="true" />
                <span>HTML &amp; XML Site Index</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
                Sitemap
              </h1>
              <p className="mt-2.5 text-base text-gray-600 max-w-2xl leading-relaxed">
                Complete directory of every public page on {SITE_CONFIG.name}, grouped by Tools,
                Blog, Company, and Legal policies. Every route listed below is statically
                prerendered and indexed in our machine-readable{' '}
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand font-semibold hover:text-brand-hover underline underline-offset-2"
                >
                  sitemap.xml
                </a>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowXmlPreview((prev) => !prev)}
                aria-expanded={showXmlPreview}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 text-sm font-medium transition-colors"
              >
                <Code2 className="w-4 h-4 text-brand" aria-hidden="true" />
                <span>{showXmlPreview ? 'Hide XML Sitemap' : 'Inspect XML Sitemap'}</span>
              </button>
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover active:bg-brand-active text-white text-sm font-medium transition-colors"
              >
                <span>Open sitemap.xml</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Metrics Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-gray-100">
            <div className="rounded-xl bg-gray-50 border border-gray-200/80 px-4 py-3">
              <div className="text-xs font-medium text-gray-500">Total Indexed URLs</div>
              <div className="text-xl font-bold text-gray-900 mt-0.5 tabular-nums">
                {ALL_SITEMAP_ENTRIES.length} Pages
              </div>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-200/80 px-4 py-3">
              <div className="text-xs font-medium text-gray-500">Client-Side PDF Tools</div>
              <div className="text-xl font-bold text-gray-900 mt-0.5 tabular-nums">
                {TOOL_ENTRIES.length} Tools
              </div>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-200/80 px-4 py-3">
              <div className="text-xs font-medium text-gray-500">In-Depth Guides</div>
              <div className="text-xl font-bold text-gray-900 mt-0.5 tabular-nums">
                {BLOG_ENTRIES.length} Articles
              </div>
            </div>
            <div className="rounded-xl bg-gray-50 border border-gray-200/80 px-4 py-3">
              <div className="text-xs font-medium text-gray-500">Last Synchronized</div>
              <div className="text-sm sm:text-base font-bold text-gray-900 mt-1">
                {SITE_CONFIG.lastUpdated}
              </div>
            </div>
          </div>

          {/* Interactive XML Sitemap Inspector Panel */}
          {showXmlPreview && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
                <div>
                  <h2 className="text-base font-bold text-gray-900">
                    XML Sitemap Feed (sitemap.xml)
                  </h2>
                  <p className="text-xs text-gray-500">
                    Standard sitemaps.org 0.9 protocol feed containing all {ALL_SITEMAP_ENTRIES.length}{' '}
                    canonical URLs for search engine crawlers.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyXml}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-medium text-gray-700 transition-colors"
                  >
                    {copiedXml ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        <span className="text-emerald-700">Copied XML</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-gray-500" aria-hidden="true" />
                        <span>Copy XML</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadXml}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-xs font-medium text-gray-700 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-gray-500" aria-hidden="true" />
                    <span>Download sitemap.xml</span>
                  </button>
                </div>
              </div>
              <pre className="bg-gray-900 text-gray-100 rounded-xl p-4 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed">
                <code>{xmlSitemapContent}</code>
              </pre>
            </div>
          )}
        </div>

        {/* Real-Time Search & Category Filter Controls */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 sm:p-5 mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter sitemap by page title, URL path (e.g. /compress-pdf), or topic..."
                aria-label="Filter sitemap pages"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-md"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter sitemap by section"
              className="flex flex-wrap items-center gap-1.5"
            >
              {categoryTabs.map((tab) => {
                const isActive = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveCategory(tab.id)}
                    aria-pressed={isActive}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-brand text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>
          </div>

          {(normalizedQuery || activeCategory !== 'all') && (
            <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
              <span>
                Showing <strong>{totalVisibleCount}</strong> of{' '}
                <strong>{ALL_SITEMAP_ENTRIES.length}</strong> indexed pages
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="text-brand font-medium hover:underline"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>

        {totalVisibleCount === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-10 text-center">
            <p className="text-base font-semibold text-gray-900">
              No pages match &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-sm text-gray-600 mt-1">
              Try searching for a tool name like Merge, Compress, Split, or reset the section filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('all');
              }}
              className="mt-4 inline-flex items-center px-4 py-2 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors"
            >
              Show all {ALL_SITEMAP_ENTRIES.length} pages
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Tools Section */}
            {filteredTools.length > 0 && (
              <section
                aria-labelledby="sitemap-tools-heading"
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
              >
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center">
                      <Wrench className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2 id="sitemap-tools-heading" className="text-xl font-bold text-gray-900">
                      Tools ({filteredTools.length})
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-gray-500">Priority 0.9 · Weekly</span>
                </div>
                <ul className="space-y-3.5">
                  {filteredTools.map((tool) => (
                    <li
                      key={tool.path}
                      className="rounded-xl border border-gray-200/80 p-3.5 hover:border-brand-tint-border transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={tool.path}
                          className="font-semibold text-brand hover:text-brand-hover hover:underline text-base"
                        >
                          {tool.label}
                        </Link>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <code className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                            {tool.path}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(tool.path)}
                            aria-label={`Copy full URL for ${tool.label}`}
                            title="Copy canonical URL"
                            className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            {copiedPath === tool.path ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                        {tool.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Company Section */}
            {filteredCompany.length > 0 && (
              <section
                aria-labelledby="sitemap-company-heading"
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6"
              >
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center">
                      <Globe className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2 id="sitemap-company-heading" className="text-xl font-bold text-gray-900">
                      Company ({filteredCompany.length})
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-gray-500">Core Navigation</span>
                </div>
                <ul className="space-y-3.5">
                  {filteredCompany.map((item) => (
                    <li
                      key={item.path}
                      className="rounded-xl border border-gray-200/80 p-3.5 hover:border-brand-tint-border transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={item.path}
                          className="font-semibold text-brand hover:text-brand-hover hover:underline text-base"
                        >
                          {item.label}
                        </Link>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <code className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                            {item.path}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(item.path)}
                            aria-label={`Copy full URL for ${item.label}`}
                            title="Copy canonical URL"
                            className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            {copiedPath === item.path ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Blog Section */}
            {filteredBlog.length > 0 && (
              <section
                aria-labelledby="sitemap-blog-heading"
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:col-span-2"
              >
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center">
                      <FileText className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2 id="sitemap-blog-heading" className="text-xl font-bold text-gray-900">
                      Blog ({filteredBlog.length} Articles)
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-gray-500">
                    Priority 0.7 · Updated {SITE_CONFIG.lastUpdated}
                  </span>
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredBlog.map((post) => (
                    <li
                      key={post.path}
                      className="rounded-xl border border-gray-200 p-4 hover:border-brand-tint-border transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-gray-500 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-brand-hover bg-brand-tint px-2 py-0.5 rounded-md">
                              {post.badge}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{post.lastmod}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(post.path)}
                            aria-label={`Copy full URL for ${post.label}`}
                            title="Copy canonical URL"
                            className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                          >
                            {copiedPath === post.path ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <Link
                          to={post.path}
                          className="font-semibold text-gray-900 hover:text-brand transition-colors block text-base leading-snug"
                        >
                          {post.label}
                        </Link>
                        <p className="text-sm text-gray-600 mt-1.5 leading-relaxed">
                          {post.description}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                        <code className="font-mono text-gray-600 truncate">{post.path}</code>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Legal Section */}
            {filteredLegal.length > 0 && (
              <section
                aria-labelledby="sitemap-legal-heading"
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 md:col-span-2"
              >
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-brand-tint text-brand-hover flex items-center justify-center">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <h2 id="sitemap-legal-heading" className="text-xl font-bold text-gray-900">
                      Legal ({filteredLegal.length})
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-gray-500">
                    Policies &amp; Disclosures · Updated {SITE_CONFIG.lastUpdated}
                  </span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredLegal.map((item) => (
                    <li
                      key={item.path}
                      className="rounded-xl border border-gray-200 p-4 hover:border-brand-tint-border transition-colors flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={item.path}
                            className="font-semibold text-brand hover:text-brand-hover hover:underline text-base"
                          >
                            {item.label}
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(item.path)}
                            aria-label={`Copy full URL for ${item.label}`}
                            title="Copy canonical URL"
                            className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors shrink-0"
                          >
                            {copiedPath === item.path ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-gray-100">
                        <code className="text-xs font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded">
                          {item.path}
                        </code>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}
