import { pageUpdatedIso } from '../src/config/pageDates';
import fs from 'node:fs/promises';
import path from 'node:path';
import { CANONICAL_ORIGIN, SITE_CONFIG, TOOLS_LIST, toCanonicalUrl, PREMIUM_PUBLIC } from '../src/config/site';
import { SIZE_PAGES } from '../src/data/sizePages';
import { BLOG_POSTS } from '../src/data/blogPosts';

interface SitemapEntrySpec {
  path: string;
  lastmod: string;
  changefreq: 'weekly' | 'monthly';
  priority: string;
}

const STATIC_COMPANY_AND_LEGAL_ENTRIES: SitemapEntrySpec[] = [
  { path: '/about', lastmod: pageUpdatedIso('/about'), changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', lastmod: pageUpdatedIso('/contact'), changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy-policy', lastmod: pageUpdatedIso('/privacy-policy'), changefreq: 'monthly', priority: '0.5' },
  { path: '/terms-of-service', lastmod: pageUpdatedIso('/terms-of-service'), changefreq: 'monthly', priority: '0.5' },
  { path: '/disclaimer', lastmod: pageUpdatedIso('/disclaimer'), changefreq: 'monthly', priority: '0.5' },
  { path: '/cookie-policy', lastmod: pageUpdatedIso('/cookie-policy'), changefreq: 'monthly', priority: '0.5' },
  { path: '/editorial-policy', lastmod: pageUpdatedIso('/editorial-policy'), changefreq: 'monthly', priority: '0.5' },
  { path: '/sitemap', lastmod: pageUpdatedIso('/sitemap'), changefreq: 'weekly', priority: '0.5' },
  ...(PREMIUM_PUBLIC ? [{ path: '/pricing', lastmod: pageUpdatedIso('/pricing'), changefreq: 'monthly' as const, priority: '0.6' }] : []),
  { path: '/refund-policy', lastmod: pageUpdatedIso('/refund-policy'), changefreq: 'monthly', priority: '0.4' },
];

async function generateSitemap() {
  if (SITE_CONFIG.url !== 'https://www.ajnpdf.com' || CANONICAL_ORIGIN !== 'https://www.ajnpdf.com') {
    throw new Error(`Expected canonical origin https://www.ajnpdf.com, got ${SITE_CONFIG.url}`);
  }

  const pageEntries: SitemapEntrySpec[] = [
    { path: '/', lastmod: pageUpdatedIso('/'), changefreq: 'weekly', priority: '1.0' },
    { path: '/tools', lastmod: pageUpdatedIso('/tools'), changefreq: 'weekly', priority: '0.9' },
    { path: '/blog', lastmod: pageUpdatedIso('/blog'), changefreq: 'weekly', priority: '0.8' },
    ...STATIC_COMPANY_AND_LEGAL_ENTRIES,
  ];
  const toolEntries: SitemapEntrySpec[] = [
    ...TOOLS_LIST.map((tool) => ({
      path: tool.path,
      lastmod: pageUpdatedIso(tool.path, true),
      changefreq: 'weekly' as const,
      priority: '0.9',
    })),
    ...SIZE_PAGES.filter((page) => page.indexable).map((page) => ({
      path: page.path,
      lastmod: pageUpdatedIso(page.path, true),
      changefreq: 'monthly' as const,
      priority: '0.8',
    })),
  ];
  const blogEntries: SitemapEntrySpec[] = [
    ...BLOG_POSTS.map((post) => ({
      path: `/blog/${post.slug}`,
      lastmod: post.modifiedIso || SITE_CONFIG.lastUpdatedIso,
      changefreq: 'monthly' as const,
      priority: '0.7',
    })),
  ];

  const seenUrls = new Set<string>();
  const block = (entry: SitemapEntrySpec) => {
    const loc = toCanonicalUrl(entry.path);
    if (!loc.startsWith('https://www.ajnpdf.com/')) {
      throw new Error(`Invalid non-www sitemap URL generated: ${loc}`);
    }
    if (loc.endsWith('/404') || loc.endsWith('/404.html')) {
      throw new Error(`404 URL must not be included in sitemap: ${loc}`);
    }
    if (seenUrls.has(loc)) {
      throw new Error(`Duplicate sitemap URL detected: ${loc}`);
    }
    seenUrls.add(loc);

    return [
      '  <url>',
      `    <loc>${loc}</loc>`,
      `    <lastmod>${entry.lastmod}</lastmod>`,
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    ].join('\n');
  };

  // sitemap.xml is an index of three group sitemaps, so Search Console reports
  // indexing separately for pages, tools and blog posts.
  const groups: Array<{ file: string; entries: SitemapEntrySpec[] }> = [
    { file: 'sitemap-pages.xml', entries: pageEntries },
    { file: 'sitemap-tools.xml', entries: toolEntries },
    { file: 'sitemap-blog.xml', entries: blogEntries },
  ];
  const indexBlocks: string[] = [];
  for (const group of groups) {
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...group.entries.map(block),
      '</urlset>',
      '',
    ].join('\n');
    if (/https?:\/\/ajnpdf\.com/i.test(xml)) throw new Error(`Non-www URL detected in ${group.file}`);
    await fs.writeFile(path.resolve(process.cwd(), 'public', group.file), xml, 'utf-8');
    const newest = group.entries.map((entry) => entry.lastmod).sort().at(-1);
    indexBlocks.push(['  <sitemap>', `    <loc>${toCanonicalUrl('/' + group.file)}</loc>`, `    <lastmod>${newest}</lastmod>`, '  </sitemap>'].join('\n'));
  }
  const index = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...indexBlocks,
    '</sitemapindex>',
    '',
  ].join('\n');
  await fs.writeFile(path.resolve(process.cwd(), 'public', 'sitemap.xml'), index, 'utf-8');
  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);
  console.log(`Generated public/sitemap.xml (index) with ${groups.length} sitemaps and ${total} canonical www URLs.`);
}

generateSitemap().catch((err) => {
  console.error('generate-sitemap failed:', err);
  process.exit(1);
});
