import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BLOG_POSTS } from '../data/blogPosts';
import { SITE_CONFIG, toCanonicalUrl } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { AdSlot } from '../components/AdSlot';

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <>
        <SeoHead
          title="Article Not Found | AJN PDF"
          description="The requested article could not be found on AJN PDF."
          path={`/blog/${slug ?? ''}`}
          noindex
        />
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Article not found</h1>
          <p className="text-gray-600 mb-6">
            We could not find the article you were looking for. Browse all guides on our blog.
          </p>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-medium hover:bg-brand-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Blog
          </Link>
        </div>
      </>
    );
  }

  const path = `/blog/${post.slug}`;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
    { name: post.title, path },
  ];

  const articleUrl = toCanonicalUrl(path);

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seoDescription,
    image: toCanonicalUrl('/og-image.png'),
    url: articleUrl,
    articleSection: post.category,
    datePublished: post.publishedIso,
    dateModified: post.modifiedIso,
    author: {
      '@type': 'Person',
      name: post.author,
      url: toCanonicalUrl('/about'),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: toCanonicalUrl('/'),
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
  };

  const relatedPosts = post.relatedSlugs
    .map((relSlug) => BLOG_POSTS.find((p) => p.slug === relSlug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <>
      <SeoHead
        title={post.seoTitle}
        description={post.seoDescription}
        path={path}
        type="article"
        breadcrumbs={breadcrumbs}
        jsonLd={articleSchema}
      />

      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-gray-500 mb-3">
            <Link
              to={`/blog?category=${encodeURIComponent(post.category)}`}
              className="font-semibold text-brand-hover bg-brand-tint px-2.5 py-0.5 rounded-md hover:bg-brand-tint-border/50 transition-colors"
            >
              {post.category}
            </Link>
            <span aria-hidden="true">·</span>
            <span>
              By{' '}
              <Link
                to="/about"
                className="font-medium text-gray-800 hover:text-brand hover:underline"
              >
                {post.author}
              </Link>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Published <time dateTime={post.publishedIso}>{post.publishedAt}</time>
            </span>
            {post.modifiedIso && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Updated <time dateTime={post.modifiedIso}>{post.modifiedAt}</time>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{post.readTime}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 leading-tight [text-wrap:balance]">
            {post.title}
          </h1>
          <p className="mt-3 text-lg text-gray-600 leading-relaxed">{post.excerpt}</p>
        </header>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-8">
          {post.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3">
                {section.heading}
              </h2>
              <div className="space-y-4 text-gray-700 leading-relaxed">
                {section.paragraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Author Identity Box */}
        <aside
          aria-label="About the author"
          className="mt-8 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1">Written and verified by</p>
            <h2 className="text-base font-bold text-gray-900">
              <Link to="/about" className="hover:text-brand hover:underline">
                {post.author}
              </Link>
            </h2>
            <p className="text-sm text-gray-600 mt-1 leading-relaxed">
              Creator and maintainer of {SITE_CONFIG.name} ({SITE_CONFIG.ownerLocation}). Every
              workflow, limit, and troubleshooting step in this guide is tested directly against our
              live client-side PDF engine.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0 text-sm font-medium">
            <Link to="/about" className="text-brand hover:text-brand-hover hover:underline">
              About author
            </Link>
            <span className="text-gray-300" aria-hidden="true">
              ·
            </span>
            <Link
              to="/editorial-policy"
              className="text-brand hover:text-brand-hover hover:underline"
            >
              Editorial policy
            </Link>
          </div>
        </aside>

        <AdSlot id={`blog-post-${post.slug}-in-article`} placement="blog-in-article" />

        {/* Call to Action linking to relevant tool */}
        <div className="mt-8 bg-brand-tint border border-brand-tint-border rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Try it in your browser now</h2>
            <p className="text-sm text-gray-700 mt-0.5">
              Free and client-side—your files never leave your device.
            </p>
          </div>
          <Link
            to={post.relatedToolPath}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-hover active:bg-brand-pressed transition-colors whitespace-nowrap shrink-0"
          >
            <span>{post.relatedToolName}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* 2 Related Posts */}
        {relatedPosts.length > 0 && (
          <section className="mt-12">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Related articles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {relatedPosts.map((other) => (
                <Link
                  key={other.slug}
                  to={`/blog/${other.slug}`}
                  className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 hover:border-brand-tint-border transition-colors flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs text-gray-500 mb-1.5">
                      {other.category} · {other.publishedAt} · {other.readTime}
                    </p>
                    <h3 className="text-base font-semibold text-gray-900 mb-2 leading-snug">
                      {other.title}
                    </h3>
                  </div>
                  <span className="text-sm font-medium text-brand inline-flex items-center gap-1">
                    <span>Read article</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}
