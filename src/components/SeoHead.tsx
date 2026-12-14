import { Helmet } from 'react-helmet-async';
import { SITE_CONFIG, toCanonicalUrl } from '../config/site';

export interface BreadcrumbItem {
  name: string;
  path: string;
}

interface SeoHeadProps {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  breadcrumbs?: BreadcrumbItem[];
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export function SeoHead({
  title,
  description,
  path,
  type = 'website',
  noindex = false,
  breadcrumbs,
  jsonLd,
}: SeoHeadProps) {
  const canonicalUrl = toCanonicalUrl(path);
  const ogImageUrl = toCanonicalUrl('/og-image.png');
  const publisherId = SITE_CONFIG.adsensePublisherId.trim();

  const breadcrumbSchema =
    breadcrumbs && breadcrumbs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs.map((item, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: item.name,
            item: toCanonicalUrl(item.path),
          })),
        }
      : null;

  const extraSchemas = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  const allSchemas = breadcrumbSchema ? [...extraSchemas, breadcrumbSchema] : extraSchemas;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      {noindex && <meta name="robots" content="noindex" />}

      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content={SITE_CONFIG.name} />
      <meta property="og:image" content={ogImageUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImageUrl} />

      {/*
        When adsensePublisherId is configured, output the verification meta tag and load
        the AdSense script in <head> for all visitors (never gated by the custom cookie banner)
        so Google's crawler can verify site ownership and review pages.
      */}
      {publisherId !== '' && <meta name="google-adsense-account" content={publisherId} />}
      {publisherId !== '' && (
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
          crossOrigin="anonymous"
        />
      )}

      {allSchemas.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
