import {
  BLOG_CATEGORIES,
  BLOG_POSTS_PART_1,
  type BlogCategory,
  type BlogPost,
} from './blogPostsPart1.js';
import { BLOG_POSTS_PART_2 } from './blogPostsPart2.js';
import { GENERATED_CMS_POSTS } from './generatedCmsPosts.js';

export { BLOG_CATEGORIES, type BlogCategory, type BlogPost };

function mergeBlogPosts(): BlogPost[] {
  const staticPosts: BlogPost[] = [...BLOG_POSTS_PART_1, ...BLOG_POSTS_PART_2];
  if (GENERATED_CMS_POSTS.length === 0) {
    return staticPosts;
  }

  const bySlug = new Map<string, BlogPost>();
  for (const post of staticPosts) {
    bySlug.set(post.slug, post);
  }
  for (const cmsPost of GENERATED_CMS_POSTS) {
    bySlug.set(cmsPost.slug, cmsPost);
  }
  return Array.from(bySlug.values());
}

export const BLOG_POSTS: BlogPost[] = mergeBlogPosts();
