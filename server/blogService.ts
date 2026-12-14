import { BLOG_POSTS } from '../src/data/blogPosts.js';
import { getVercelDeployHookUrl } from './env.js';
import {
  deleteFirestorePostAdmin,
  getFirestorePostById,
  isFirestoreAdminConfigured,
  listFirestorePosts,
  listFirestoreRecentActivity,
  logFirestoreActivity,
  saveFirestorePostAdmin,
  type FirestorePostDocument,
} from './firestoreAdmin.js';
import {
  ALLOWED_BLOG_CATEGORIES,
  TOOL_ROUTE_OPTIONS,
  countMarkdownWords,
  slugifyTitle,
  validateBlogPostSeo,
  type CmsFaqItem,
  type SeoValidationReport,
} from './seoValidation.js';

export interface CmsPostRecord {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  meta_description: string;
  content: string;
  faq: CmsFaqItem[];
  related_tool_path: string;
  related_tool_name: string;
  status: 'draft' | 'published';
  author: string;
  published_at: string | null;
  modified_at: string;
  created_at: string;
  source: 'database' | 'static-bundle';
  wordCount: number;
}

export interface ActivityRecord {
  id: string | number;
  action: string;
  entity_type: string;
  entity_ref: string | null;
  summary: string;
  created_at: string;
}

export interface CmsMutationPayload {
  title?: unknown;
  slug?: unknown;
  category?: unknown;
  excerpt?: unknown;
  metaDescription?: unknown;
  meta_description?: unknown;
  content?: unknown;
  faq?: unknown;
  relatedToolPath?: unknown;
  related_tool_path?: unknown;
  relatedToolName?: unknown;
  related_tool_name?: unknown;
  status?: unknown;
}

const memoryActivity: ActivityRecord[] = [];
let activitySeq = 1;

function staticPostToCmsRecord(post: (typeof BLOG_POSTS)[number]): CmsPostRecord {
  const markdown = post.sections
    .map((s) => `## ${s.heading}\n\n${s.paragraphs.join('\n\n')}`)
    .join('\n\n');
  return {
    id: `static:${post.slug}`,
    title: post.title,
    slug: post.slug,
    category: post.category,
    excerpt: post.excerpt,
    meta_description: post.seoDescription,
    content: markdown,
    faq: [],
    related_tool_path: post.relatedToolPath,
    related_tool_name: post.relatedToolName,
    status: 'published',
    author: post.author,
    published_at: `${post.publishedIso}T00:00:00.000Z`,
    modified_at: `${post.modifiedIso}T00:00:00.000Z`,
    created_at: `${post.publishedIso}T00:00:00.000Z`,
    source: 'static-bundle',
    wordCount: countMarkdownWords(markdown),
  };
}

function firestorePostToCmsRecord(p: FirestorePostDocument): CmsPostRecord {
  return {
    id: p.id,
    title: p.title,
    slug: p.slug,
    category: p.category,
    excerpt: p.excerpt,
    meta_description: p.metaDescription,
    content: p.content,
    faq: p.faq,
    related_tool_path: p.relatedToolPath,
    related_tool_name: p.relatedToolName,
    status: p.status,
    author: p.author || 'Anjan Kumar',
    published_at: p.publishedAt,
    modified_at: p.modifiedAt,
    created_at: p.createdAt,
    source: 'database',
    wordCount: countMarkdownWords(p.content),
  };
}

function sanitizeFaqList(raw: unknown): CmsFaqItem[] {
  if (!Array.isArray(raw)) return [];
  const items: CmsFaqItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const question = typeof rec.question === 'string' ? rec.question.trim().slice(0, 240) : '';
    const answer = typeof rec.answer === 'string' ? rec.answer.trim().slice(0, 1200) : '';
    if (question || answer) {
      items.push({ question, answer });
    }
    if (items.length >= 20) break;
  }
  return items;
}

function normalizeMutationInput(
  body: CmsMutationPayload,
  existing?: FirestorePostDocument | null
): {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  metaDescription: string;
  content: string;
  faq: CmsFaqItem[];
  relatedToolPath: string;
  relatedToolName: string;
  status: 'draft' | 'published';
} {
  const title =
    typeof body.title === 'string'
      ? body.title.trim().slice(0, 180)
      : existing?.title || '';

  const rawSlug =
    typeof body.slug === 'string'
      ? body.slug.trim()
      : existing?.slug || title;
  const slug = existing ? existing.slug : slugifyTitle(rawSlug);

  const rawCategory =
    typeof body.category === 'string' ? body.category.trim() : existing?.category || 'Compression';
  const category = (ALLOWED_BLOG_CATEGORIES as readonly string[]).includes(rawCategory)
    ? rawCategory
    : 'Compression';

  const rawMeta =
    typeof body.metaDescription === 'string'
      ? body.metaDescription
      : typeof body.meta_description === 'string'
        ? body.meta_description
        : existing?.metaDescription || '';
  const metaDescription = rawMeta.trim().slice(0, 240);

  const rawExcerpt =
    typeof body.excerpt === 'string'
      ? body.excerpt.trim()
      : existing?.excerpt || '';
  const excerpt = (rawExcerpt || metaDescription).slice(0, 320);

  const content =
    typeof body.content === 'string'
      ? body.content.trim().slice(0, 100_000)
      : existing?.content || '';

  const faq = body.faq !== undefined ? sanitizeFaqList(body.faq) : existing?.faq || [];

  const rawToolPath =
    typeof body.relatedToolPath === 'string'
      ? body.relatedToolPath.trim()
      : typeof body.related_tool_path === 'string'
        ? body.related_tool_path.trim()
        : existing?.relatedToolPath || '/compress-pdf';
  const matchedTool = TOOL_ROUTE_OPTIONS.find((t) => t.path === rawToolPath) || TOOL_ROUTE_OPTIONS[2];

  const status: 'draft' | 'published' =
    body.status === 'published'
      ? 'published'
      : body.status === 'draft'
        ? 'draft'
        : existing?.status || 'draft';

  return {
    title,
    slug,
    category,
    excerpt,
    metaDescription,
    content,
    faq,
    relatedToolPath: matchedTool.path,
    relatedToolName: matchedTool.name,
    status,
  };
}

export async function logAdminActivity(
  action: string,
  entityType: string,
  entityRef: string | null,
  summary: string,
  actorUsername = 'admin'
): Promise<void> {
  const entry: ActivityRecord = {
    id: activitySeq++,
    action,
    entity_type: entityType,
    entity_ref: entityRef,
    summary,
    created_at: new Date().toISOString(),
  };
  memoryActivity.unshift(entry);
  if (memoryActivity.length > 50) {
    memoryActivity.length = 50;
  }

  await logFirestoreActivity(action, entityType, entityRef, summary, actorUsername);
}

export async function listRecentActivity(limit = 12): Promise<ActivityRecord[]> {
  const safeLimit = Math.min(50, Math.max(1, limit));
  const fsActivity = await listFirestoreRecentActivity(safeLimit);
  if (fsActivity && fsActivity.length > 0) {
    return fsActivity.map((item) => ({
      id: item.id,
      action: item.action,
      entity_type: item.entityType,
      entity_ref: item.entityRef,
      summary: item.summary,
      created_at: item.createdAt,
    }));
  }
  return memoryActivity.slice(0, safeLimit);
}

export async function listAllCmsPosts(): Promise<{
  configured: boolean;
  error: string | null;
  posts: CmsPostRecord[];
}> {
  const staticRecords = BLOG_POSTS.map(staticPostToCmsRecord);
  if (!isFirestoreAdminConfigured()) {
    return {
      configured: false,
      error: null,
      posts: staticRecords,
    };
  }

  const fsRes = await listFirestorePosts({ publishedOnly: false });
  if (fsRes.error) {
    return {
      configured: true,
      error: fsRes.error,
      posts: staticRecords,
    };
  }

  const dbPosts = fsRes.posts.map(firestorePostToCmsRecord);
  const dbSlugs = new Set(dbPosts.map((p) => p.slug));
  return {
    configured: true,
    error: null,
    posts: [...dbPosts, ...staticRecords.filter((sp) => !dbSlugs.has(sp.slug))],
  };
}

export async function createCmsPost(
  body: CmsMutationPayload,
  actorUsername: string
): Promise<
  | { ok: true; post: CmsPostRecord; seoReport: SeoValidationReport }
  | { ok: false; status: number; error: string; seoReport?: SeoValidationReport }
> {
  if (!isFirestoreAdminConfigured()) {
    console.error('[AJN CMS] Post creation requested while Firestore Admin SDK is not configured.');
    return { ok: false, status: 503, error: 'Content storage is currently unavailable.' };
  }

  const normalized = normalizeMutationInput(body, null);
  if (!normalized.title || normalized.title.length < 3) {
    return { ok: false, status: 400, error: 'A post title is required.' };
  }
  if (!normalized.slug || normalized.slug.length < 4 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized.slug)) {
    return { ok: false, status: 400, error: 'A valid URL slug is required.' };
  }

  const existingAll = await listAllCmsPosts();
  const existingForValidation = existingAll.posts.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
  }));

  if (existingAll.posts.some((p) => p.slug.toLowerCase() === normalized.slug.toLowerCase())) {
    return { ok: false, status: 409, error: 'A post with this URL slug already exists.' };
  }

  const seoReport = validateBlogPostSeo(
    {
      title: normalized.title,
      slug: normalized.slug,
      category: normalized.category,
      excerpt: normalized.excerpt,
      metaDescription: normalized.metaDescription,
      content: normalized.content,
      faq: normalized.faq,
      relatedToolPath: normalized.relatedToolPath,
      relatedToolName: normalized.relatedToolName,
    },
    existingForValidation
  );

  if (normalized.status === 'published' && !seoReport.canPublish) {
    return {
      ok: false,
      status: 422,
      error: 'Resolve required SEO validation errors before publishing.',
      seoReport,
    };
  }

  const saved = await saveFirestorePostAdmin({
    ...normalized,
    actorUsername,
  });
  if ('error' in saved) {
    return { ok: false, status: saved.status, error: saved.error };
  }

  const record = firestorePostToCmsRecord(saved.post);
  await logAdminActivity(
    normalized.status === 'published' ? 'post_publish' : 'post_create',
    'post',
    record.slug,
    `${normalized.status === 'published' ? 'Published' : 'Saved draft'} "${record.title}"`,
    actorUsername
  );

  return { ok: true, post: record, seoReport };
}

export async function updateCmsPost(
  id: string,
  body: CmsMutationPayload,
  actorUsername: string
): Promise<
  | {
      ok: true;
      post: CmsPostRecord;
      seoReport: SeoValidationReport;
      requiresRebuild: boolean;
    }
  | { ok: false; status: number; error: string; seoReport?: SeoValidationReport }
> {
  if (id.startsWith('static:')) {
    return { ok: false, status: 403, error: 'Baseline posts are read-only.' };
  }
  if (!isFirestoreAdminConfigured()) {
    console.error('[AJN CMS] Post update requested while Firestore Admin SDK is not configured.');
    return { ok: false, status: 503, error: 'Content storage is currently unavailable.' };
  }

  const existing = await getFirestorePostById(id);
  if (!existing) {
    return { ok: false, status: 404, error: 'Post not found.' };
  }

  const normalized = normalizeMutationInput(body, existing);
  if (!normalized.title || normalized.title.length < 3) {
    return { ok: false, status: 400, error: 'A post title is required.' };
  }

  const existingAll = await listAllCmsPosts();
  const existingForValidation = existingAll.posts.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
  }));

  const seoReport = validateBlogPostSeo(
    {
      id: existing.id,
      title: normalized.title,
      slug: normalized.slug,
      category: normalized.category,
      excerpt: normalized.excerpt,
      metaDescription: normalized.metaDescription,
      content: normalized.content,
      faq: normalized.faq,
      relatedToolPath: normalized.relatedToolPath,
      relatedToolName: normalized.relatedToolName,
    },
    existingForValidation
  );

  if (normalized.status === 'published' && !seoReport.canPublish) {
    return {
      ok: false,
      status: 422,
      error: 'Resolve required SEO validation errors before publishing.',
      seoReport,
    };
  }

  const saved = await saveFirestorePostAdmin({
    existingId: existing.id,
    ...normalized,
    actorUsername,
  });
  if ('error' in saved) {
    return { ok: false, status: saved.status, error: saved.error };
  }

  const record = firestorePostToCmsRecord(saved.post);
  const requiresRebuild = existing.status === 'published' || record.status === 'published';

  await logAdminActivity(
    record.status === 'published' ? 'post_publish' : 'post_update',
    'post',
    record.slug,
    `${record.status === 'published' ? 'Updated published post' : 'Updated draft'} "${record.title}"`,
    actorUsername
  );

  return { ok: true, post: record, seoReport, requiresRebuild };
}

export async function deleteCmsPost(
  id: string,
  actorUsername: string
): Promise<
  | { ok: true; deletedId: string; wasPublished: boolean }
  | { ok: false; status: number; error: string }
> {
  if (id.startsWith('static:')) {
    return { ok: false, status: 403, error: 'Baseline posts are read-only.' };
  }
  if (!isFirestoreAdminConfigured()) {
    console.error('[AJN CMS] Post deletion requested while Firestore Admin SDK is not configured.');
    return { ok: false, status: 503, error: 'Content storage is currently unavailable.' };
  }

  const deleted = await deleteFirestorePostAdmin(id);
  if ('error' in deleted) {
    return { ok: false, status: deleted.status, error: deleted.error };
  }

  await logAdminActivity(
    'post_delete',
    'post',
    id,
    `Deleted post "${deleted.deletedTitle}"`,
    actorUsername
  );

  return { ok: true, deletedId: id, wasPublished: deleted.wasPublished };
}

export async function triggerVercelDeployHook(): Promise<{
  triggered: boolean;
  message: string;
}> {
  const hookUrl = getVercelDeployHookUrl();
  if (!hookUrl) {
    return {
      triggered: false,
      message: 'Automatic rebuild hook is not configured.',
    };
  }
  try {
    const res = await fetch(hookUrl, { method: 'POST' });
    if (!res.ok) {
      return {
        triggered: false,
        message: 'Rebuild trigger could not be completed.',
      };
    }
    return {
      triggered: true,
      message: 'Site rebuild triggered. Updated pages and sitemap will publish shortly.',
    };
  } catch {
    return {
      triggered: false,
      message: 'Unable to reach rebuild hook endpoint.',
    };
  }
}
