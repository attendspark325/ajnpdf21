import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BLOG_CATEGORIES, BLOG_POSTS, type BlogCategory } from '../data/blogPosts';
import { SITE_CONFIG, toCanonicalUrl } from '../config/site';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { AdSlot } from '../components/AdSlot';

export default function BlogListPage() {
  const [searchParams] = useSearchParams();
  const rawCategory = searchParams.get('category');
  const activeCategory: BlogCategory | 'All' =
    rawCategory && (BLOG_CATEGORIES as readonly string[]).includes(rawCategory)
      ? (rawCategory as BlogCategory)
      : 'All';

  const filteredPosts =
    activeCategory === 'All'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((post) => post.category === activeCategory);

  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
  ];

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: `${SITE_CONFIG.name} Blog`,
    url: toCanonicalUrl('/blog'),
    description:
      'Practical guides on merging, splitting, compressing, and converting PDFs privately in your browser.',
  };

  return (
    <>
      <SeoHead
        title="PDF Guides & Privacy Tips Blog | AJN PDF"
        description="Practical guides to merging, splitting, compressing, converting and signing PDFs in your browser, with tips for phones and strict upload limits."
        path="/blog"
        breadcrumbs={breadcrumbs}
        jsonLd={blogSchema}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        <Breadcrumbs items={breadcrumbs} />

        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
            AJN PDF Blog
          </h1>
          <p className="mt-2 text-base sm:text-lg text-gray-600 max-w-2xl">
            Step-by-step PDF tutorials, mobile document tips, and browser privacy guides written for
            everyday workflows.
          </p>
        </div>

        {/* Category Filter Links */}
        <nav aria-label="Blog categories" className="mb-8 flex flex-wrap items-center gap-2">
          <Link
            to="/blog"
            aria-current={activeCategory === 'All' ? 'page' : undefined}
            className={`min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
              activeCategory === 'All'
                ? 'bg-brand text-white border-brand'
                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
            }`}
          >
            All ({BLOG_POSTS.length})
          </Link>
          {BLOG_CATEGORIES.map((category) => {
            const count = BLOG_POSTS.filter((p) => p.category === category).length;
            const isActive = activeCategory === category;
            return (
              <Link
                key={category}
                to={`/blog?category=${encodeURIComponent(category)}`}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[40px] inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  isActive
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                }`}
              >
                {category} ({count})
              </Link>
            );
          })}
        </nav>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post) => (
            <article
              key={post.slug}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-3">
                  <span className="font-semibold text-brand-hover bg-brand-tint px-2.5 py-0.5 rounded-md">
                    {post.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>By {post.author}</span>
                  <span aria-hidden="true">·</span>
                  <time dateTime={post.publishedIso}>{post.publishedAt}</time>
                  <span aria-hidden="true">·</span>
                  <span>{post.readTime}</span>
                </div>
                <h2 className="text-lg font-semibold text-gray-900 mb-2 leading-snug">
                  <Link
                    to={`/blog/${post.slug}`}
                    className="hover:text-brand transition-colors rounded"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="text-sm text-gray-600 leading-relaxed">{post.excerpt}</p>
              </div>
              <Link
                to={`/blog/${post.slug}`}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover rounded"
              >
                <span>Read article</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>

        <AdSlot id="blog-list-bottom" placement="between-sections" slotKey="blogList" />
      </div>
    </>
  );
}
