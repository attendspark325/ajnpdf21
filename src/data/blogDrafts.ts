import {
  BLOG_DRAFTS_PART_1,
  type BlogDraft,
  type BlogDraftFaq,
  type BlogDraftInternalLink,
} from './blogDraftsPart1.ts';
import { BLOG_DRAFTS_PART_2 } from './blogDraftsPart2.ts';

export { type BlogDraft, type BlogDraftFaq, type BlogDraftInternalLink };

/**
 * Unpublished blog drafts held out of public routes, BLOG_POSTS, and sitemap.xml.
 *
 * IMPORTANT:
 * - Do NOT import this file from src/data/blogPosts.ts, src/App.tsx, vite.config.ts,
 *   or scripts/check-sitemap.ts until a specific draft is manually reviewed and published.
 * - All drafts retain `status: 'draft'` and empty/null publication dates until published.
 */
export const BLOG_DRAFTS: BlogDraft[] = [...BLOG_DRAFTS_PART_1, ...BLOG_DRAFTS_PART_2];
