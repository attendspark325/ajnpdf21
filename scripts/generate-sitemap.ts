import fs from 'node:fs/promises';
import path from 'node:path';
import { CANONICAL_ORIGIN, SITE_CONFIG, TOOLS_LIST, toCanonicalUrl } from '../src/config/site';
import { SIZE_PAGES } from '../src/data/sizePages';
import { BLOG_POSTS } from '../src/data/blogPosts';

interface SitemapEntrySpec {
  path: string;
  lastmod: string;
  changefreq: 'weekly' | 'monthly';
  priority: string;
}

const STATIC_COMPANY_AND_LEGAL_ENTRIES: SitemapEntrySpec[] = [
  { path: '/about', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.6' },
  { path: '/privacy-policy', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.5' },
  { path: '/terms-of-service', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.5' },
  { path: '/disclaimer', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.5' },
  { path: '/cookie-policy', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.5' },
  { path: '/editorial-policy', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.5' },
  { path: '/sitemap', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'weekly', priority: '0.5' },
  { path: '/pricing', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.6' },
  { path: '/refund-policy', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'monthly', priority: '0.4' },
];

async function generateSitemap() {
  if (SITE_CONFIG.url !== 'https://www.ajnpdf.com' || CANONICAL_ORIGIN !== 'https://www.ajnpdf.com') {
    throw new Error(`Expected canonical origin https://www.ajnpdf.com, got ${SITE_CONFIG.url}`);
  }

  const entries: SitemapEntrySpec[] = [
    { path: '/', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'weekly', priority: '1.0' },
    { path: '/tools', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'weekly', priority: '0.9' },
    ...TOOLS_LIST.map((tool) => ({
      path: tool.path,
      lastmod: SITE_CONFIG.lastUpdatedIso,
      changefreq: 'weekly' as const,
      priority: '0.9',
    })),
    ...SIZE_PAGES.map((page) => ({
      path: page.path,
      lastmod: SITE_CONFIG.lastUpdatedIso,
      changefreq: 'monthly' as const,
      priority: '0.8',
    })),
    { path: '/blog', lastmod: SITE_CONFIG.lastUpdatedIso, changefreq: 'weekly', priority: '0.8' },
    ...BLOG_POSTS.map((post) => ({
      path: `/blog/${post.slug}`,
      lastmod: post.modifiedIso || SITE_CONFIG.lastUpdatedIso,
      changefreq: 'monthly' as const,
      priority: '0.7',
    })),
    ...STATIC_COMPANY_AND_LEGAL_ENTRIES,
  ];

  const seenUrls = new Set<string>();
  const urlBlocks = entries.map((entry) => {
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
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlBlocks,
    '</urlset>',
    '',
  ].join('\n');

  if (/https?:\/\/ajnpdf\.com/i.test(xml)) {
    throw new Error('Non-www URL detected in generated sitemap.xml');
  }

  const outputPath = path.resolve(process.cwd(), 'public', 'sitemap.xml');
  await fs.writeFile(outputPath, xml, 'utf-8');
  console.log(`Generated public/sitemap.xml with ${entries.length} canonical www URLs.`);
}

generateSitemap().catch((err) => {
  console.error('generate-sitemap failed:', err);
  process.exit(1);
});
