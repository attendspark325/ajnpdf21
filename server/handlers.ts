import { BLOG_POSTS } from '../src/data/blogPosts.js';
import { TOOLS_LIST, toCanonicalUrl } from '../src/config/site.js';
import {
  aggregateDailyToolRuns,
  aggregateDailyViews,
  aggregateToolStats,
  aggregateViewsByPage,
  fetchAnalyticsData,
  isLikelyBotUserAgent,
  parseDateRange,
  recordTrackEvent,
  validateTrackPayload,
} from './analyticsService.js';
import {
  createCmsPost,
  deleteCmsPost,
  listAllCmsPosts,
  listRecentActivity,
  logAdminActivity,
  triggerVercelDeployHook,
  updateCmsPost,
  type CmsMutationPayload,
} from './blogService.js';
import { verifyAdminCredentials } from './crypto.js';
import {
  getAdminCredentials,
  getServerConfigStatus,
  getSessionSecret,
  isAdminAuthConfigured,
  logMissingAdminAuthConfig,
} from './env.js';
import { checkFirestoreAdminConnectivity } from './firestoreAdmin.js';
import {
  checkLoginRateLimit,
  checkTrackRateLimit,
  clearLoginRateLimit,
  recordFailedLoginAttempt,
} from './rateLimit.js';
import {
  PRE_CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  buildExpiredCookieHeader,
  createAdminSession,
  isSecureRequest,
  issuePreLoginCsrf,
  revokeAdminSession,
  verifyAdminSession,
  verifyPreLoginCsrf,
  verifySameOrigin,
  verifySessionCsrf,
  type AdminSession,
} from './session.js';
import { buildAdminShellHtml, isMatchingAdminPath, readPublic404Html } from './adminShell.js';

export interface UnifiedRequest {
  method: string;
  url: string;
  path?: string;
  headers: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  remoteAddress?: string;
}

export interface UnifiedResponse {
  status: number;
  headers: Record<string, string | string[]>;
  body?: unknown;
  html?: string;
}

export const ADMIN_NOINDEX_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
};

const GENERIC_AUTH_UNAVAILABLE_MESSAGE = 'Sign-in is currently unavailable.';
const GENERIC_RATE_LIMIT_MESSAGE = 'Too many attempts. Please try again later.';
const GENERIC_INVALID_CREDENTIALS_MESSAGE = 'Invalid credentials.';

function getHeader(headers: Record<string, string | string[] | undefined>, name: string): string | undefined {
  const val = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(val)) return val[0];
  return val;
}

function getClientIdentifier(req: UnifiedRequest): string {
  const vercelForwarded = getHeader(req.headers, 'x-vercel-forwarded-for');
  if (vercelForwarded) {
    return vercelForwarded.split(',')[0].trim();
  }
  const realIp = getHeader(req.headers, 'x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  const forwarded = getHeader(req.headers, 'x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.remoteAddress || 'unknown';
}

function normalizeQuery(req: UnifiedRequest): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  if (req.query) {
    for (const [k, v] of Object.entries(req.query)) {
      out[k] = Array.isArray(v) ? v[0] : v;
    }
  }
  try {
    const u = new URL(req.url, 'https://www.ajnpdf.com');
    u.searchParams.forEach((v, k) => {
      if (out[k] === undefined) out[k] = v;
    });
  } catch {
    // ignore
  }
  return out;
}

function parseJsonBody(body: unknown): Record<string, unknown> | null {
  if (!body) return null;
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
  if (typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return null;
}

function jsonResponse(
  status: number,
  body: unknown,
  extraHeaders: Record<string, string | string[]> = {}
): UnifiedResponse {
  return {
    status,
    headers: {
      ...ADMIN_NOINDEX_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
    body,
  };
}

async function requireAuthenticatedAdmin(
  req: UnifiedRequest,
  requireCsrf: boolean
): Promise<{ session: AdminSession } | { errorResponse: UnifiedResponse }> {
  const session = await verifyAdminSession(getHeader(req.headers, 'cookie'));
  if (!session) {
    return {
      errorResponse: jsonResponse(401, { error: 'Authentication required.' }),
    };
  }
  if (requireCsrf && !verifySessionCsrf(session, req.headers)) {
    return {
      errorResponse: jsonResponse(403, { error: 'Invalid or missing security token.' }),
    };
  }
  return { session };
}

export async function handleGate(
  req: UnifiedRequest,
  rootDir: string,
  useDevEntry = false
): Promise<UnifiedResponse> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const query = normalizeQuery(req);
  const rawCandidate = query.path || req.path || req.url.split('?')[0] || '/';
  const candidatePath = rawCandidate.replace(/\/+/g, '/');

  if (isMatchingAdminPath(candidatePath)) {
    return {
      status: 200,
      headers: {
        ...ADMIN_NOINDEX_HEADERS,
        'Content-Type': 'text/html; charset=utf-8',
      },
      html: buildAdminShellHtml(rootDir, useDevEntry),
    };
  }

  return {
    status: 404,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
    },
    html: readPublic404Html(rootDir),
  };
}

export async function handleTrack(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  if (isLikelyBotUserAgent(getHeader(req.headers, 'user-agent'))) {
    return jsonResponse(204, null);
  }

  const rateLimit = await checkTrackRateLimit(getClientIdentifier(req));
  if (!rateLimit.allowed) {
    return jsonResponse(
      429,
      { error: 'Rate limit exceeded.' },
      { 'Retry-After': String(rateLimit.retryAfterSeconds) }
    );
  }

  const parsedBody = parseJsonBody(req.body);
  const validation = validateTrackPayload(parsedBody);
  if ('error' in validation) {
    return jsonResponse(400, { error: validation.error });
  }

  const result = await recordTrackEvent(validation.event);
  return jsonResponse(202, {
    accepted: true,
    stored: result.stored,
  });
}

export async function handleAdminSession(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const secure = isSecureRequest(req.headers);
  const authConfigured = isAdminAuthConfigured();
  if (!authConfigured) {
    logMissingAdminAuthConfig();
  }

  const session = await verifyAdminSession(getHeader(req.headers, 'cookie'));

  if (session) {
    return jsonResponse(200, {
      authenticated: true,
      username: session.username,
      authMethod: session.authMethod,
      expiresAt: new Date(session.exp * 1000).toISOString(),
      csrfToken: session.csrfToken,
      authConfigured,
    });
  }

  const preCsrf = authConfigured ? issuePreLoginCsrf(secure, req.headers) : null;
  return jsonResponse(
    200,
    {
      authenticated: false,
      csrfToken: preCsrf?.csrfToken || null,
      authConfigured,
    },
    preCsrf ? { 'Set-Cookie': preCsrf.setCookie } : {}
  );
}

export async function handleAdminLogin(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  if (!verifySameOrigin(req.headers)) {
    return jsonResponse(403, { error: 'Cross-origin request rejected.' });
  }

  const creds = getAdminCredentials();
  if (!creds || !getSessionSecret()) {
    logMissingAdminAuthConfig();
    return jsonResponse(503, {
      error: GENERIC_AUTH_UNAVAILABLE_MESSAGE,
    });
  }

  const csrfHeader = getHeader(req.headers, 'x-csrf-token');
  if (!verifyPreLoginCsrf(getHeader(req.headers, 'cookie'), csrfHeader, req.headers)) {
    return jsonResponse(403, { error: 'Invalid or expired security token. Reload and try again.' });
  }

  const clientId = getClientIdentifier(req);
  const limitCheck = await checkLoginRateLimit(clientId);
  if (!limitCheck.allowed) {
    return jsonResponse(
      429,
      {
        error: GENERIC_RATE_LIMIT_MESSAGE,
        retryAfterSeconds: limitCheck.retryAfterSeconds,
      },
      { 'Retry-After': String(limitCheck.retryAfterSeconds) }
    );
  }

  const body = parseJsonBody(req.body);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!username || !password || username.length > 120 || password.length > 256) {
    const nextLimit = await recordFailedLoginAttempt(clientId);
    if (!nextLimit.allowed) {
      return jsonResponse(
        429,
        {
          error: GENERIC_RATE_LIMIT_MESSAGE,
          retryAfterSeconds: nextLimit.retryAfterSeconds,
        },
        { 'Retry-After': String(nextLimit.retryAfterSeconds) }
      );
    }
    return jsonResponse(401, { error: GENERIC_INVALID_CREDENTIALS_MESSAGE });
  }

  const valid = await verifyAdminCredentials(username, password, creds.username, creds.passwordHash);
  if (!valid) {
    const nextLimit = await recordFailedLoginAttempt(clientId);
    if (!nextLimit.allowed) {
      return jsonResponse(
        429,
        {
          error: GENERIC_RATE_LIMIT_MESSAGE,
          retryAfterSeconds: nextLimit.retryAfterSeconds,
        },
        { 'Retry-After': String(nextLimit.retryAfterSeconds) }
      );
    }
    return jsonResponse(401, { error: GENERIC_INVALID_CREDENTIALS_MESSAGE });
  }

  await clearLoginRateLimit(clientId);
  const secure = isSecureRequest(req.headers);
  const created = await createAdminSession(creds.username, secure, req.headers);
  if (!created) {
    logMissingAdminAuthConfig();
    return jsonResponse(503, { error: GENERIC_AUTH_UNAVAILABLE_MESSAGE });
  }

  await logAdminActivity('admin_login', 'session', null, 'Admin signed in', creds.username);

  return jsonResponse(
    200,
    {
      authenticated: true,
      username: created.session.username,
      authMethod: 'password',
      expiresAt: new Date(created.session.exp * 1000).toISOString(),
      csrfToken: created.session.csrfToken,
    },
    {
      'Set-Cookie': [
        created.setCookie,
        buildExpiredCookieHeader(PRE_CSRF_COOKIE_NAME, secure, req.headers),
      ],
    }
  );
}

export async function handleAdminLogout(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, true);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  await revokeAdminSession(auth.session);
  await logAdminActivity('admin_logout', 'session', null, 'Admin signed out', auth.session.username);

  const secure = isSecureRequest(req.headers);
  return jsonResponse(
    200,
    { authenticated: false },
    {
      'Set-Cookie': [
        buildExpiredCookieHeader(SESSION_COOKIE_NAME, secure, req.headers),
        buildExpiredCookieHeader(PRE_CSRF_COOKIE_NAME, secure, req.headers),
      ],
    }
  );
}

export async function handleAdminDeployHook(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, true);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const body = parseJsonBody(req.body);
  const summary = typeof body?.summary === 'string' ? body.summary.slice(0, 180) : 'Triggered site rebuild';
  await logAdminActivity('deploy_hook', 'cms', null, summary, auth.session.username);
  const deploy = await triggerVercelDeployHook();
  return jsonResponse(200, { deploy });
}

export async function handleAdminOverview(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, false);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { from, to, range } = parseDateRange(normalizeQuery(req));
  const [analytics, postsResult, recentActivity] = await Promise.all([
    fetchAnalyticsData(from, to),
    listAllCmsPosts(),
    listRecentActivity(10),
  ]);

  const publishedPosts = postsResult.posts.filter((p) => p.status === 'published');
  const draftPosts = postsResult.posts.filter((p) => p.status === 'draft');
  const recentPublished = [...publishedPosts]
    .sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''))
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      category: p.category,
      publishedAt: p.published_at,
      modifiedAt: p.modified_at,
      wordCount: p.wordCount,
    }));

  const hasAnalyticsData =
    analytics.dailyStats.length > 0 ||
    analytics.toolStats.length > 0 ||
    analytics.allTimeTotals.totalViews > 0 ||
    analytics.allTimeTotals.totalToolRuns > 0;

  return jsonResponse(200, {
    range: { range, from, to },
    databaseConfigured: postsResult.configured || analytics.configured,
    analyticsError: analytics.error,
    hasAnalyticsData,
    staticBaselineSlugs: BLOG_POSTS.map((p) => p.slug),
    metrics: {
      totalPageViews: analytics.allTimeTotals.totalViews,
      pageViewsToday: analytics.allTimeTotals.viewsToday,
      pageViewsLast7Days: analytics.allTimeTotals.viewsLast7Days,
      pageViewsLast30Days: analytics.allTimeTotals.viewsLast30Days,
      totalPdfToolRuns: analytics.allTimeTotals.totalToolRuns,
      toolRunsToday: analytics.allTimeTotals.toolRunsToday,
      blogPostsPublished: publishedPosts.length,
      draftPosts: draftPosts.length,
    },
    dailyTraffic: aggregateDailyViews(analytics.dailyStats, from, to),
    toolUsage: aggregateToolStats(analytics.toolStats),
    topPages: aggregateViewsByPage(analytics.dailyStats).slice(0, 8),
    recentPublished,
    recentActivity,
  });
}

export async function handleAdminAnalytics(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, false);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { from, to, range } = parseDateRange(normalizeQuery(req));
  const analytics = await fetchAnalyticsData(from, to);

  const byTool = aggregateToolStats(analytics.toolStats);
  const totalFilesProcessed = byTool.reduce((sum, t) => sum + t.filesCount, 0);
  const totalPagesProcessed = byTool.reduce((sum, t) => sum + t.pagesCount, 0);
  const totalRunsInRange = byTool.reduce((sum, t) => sum + t.runs, 0);
  const totalViewsInRange = analytics.dailyStats.reduce((sum, r) => sum + r.views, 0);

  return jsonResponse(200, {
    range: { range, from, to },
    databaseConfigured: analytics.configured,
    error: analytics.error,
    hasData: analytics.dailyStats.length > 0 || analytics.toolStats.length > 0,
    summary: {
      totalViewsInRange,
      totalRunsInRange,
      totalFilesProcessed,
      totalPagesProcessed,
    },
    viewsByDay: aggregateDailyViews(analytics.dailyStats, from, to),
    viewsByPage: aggregateViewsByPage(analytics.dailyStats),
    toolUsageByTool: byTool,
    toolRunsByDay: aggregateDailyToolRuns(analytics.toolStats, from, to),
  });
}

export async function handleAdminPages(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, false);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { from, to, range } = parseDateRange(normalizeQuery(req));
  const [analytics, postsResult] = await Promise.all([
    fetchAnalyticsData(from, to),
    listAllCmsPosts(),
  ]);

  const viewsMap = new Map(aggregateViewsByPage(analytics.dailyStats).map((x) => [x.page, x.views]));

  const staticCatalog: Array<{ path: string; title: string; group: 'Core' | 'Tool' | 'Policy' }> = [
    { path: '/', title: 'Homepage', group: 'Core' },
    ...TOOLS_LIST.map((t) => ({ path: t.path, title: t.name, group: 'Tool' as const })),
    { path: '/blog', title: 'Blog Index', group: 'Core' },
    { path: '/about', title: 'About AJN PDF', group: 'Core' },
    { path: '/contact', title: 'Contact Us', group: 'Core' },
    { path: '/privacy-policy', title: 'Privacy Policy', group: 'Policy' },
    { path: '/terms-of-service', title: 'Terms of Service', group: 'Policy' },
    { path: '/disclaimer', title: 'Disclaimer', group: 'Policy' },
    { path: '/cookie-policy', title: 'Cookie Policy', group: 'Policy' },
    { path: '/editorial-policy', title: 'Editorial Policy', group: 'Policy' },
    { path: '/sitemap', title: 'HTML Sitemap', group: 'Core' },
    { path: '/pricing', title: 'Premium & Pricing', group: 'Core' },
    { path: '/refund-policy', title: 'Refund Policy', group: 'Policy' },
  ];

  const publishedBlogPages = postsResult.posts
    .filter((p) => p.status === 'published')
    .map((p) => ({
      path: `/blog/${p.slug}`,
      title: p.title,
      group: 'Blog' as const,
      canonicalUrl: toCanonicalUrl(`/blog/${p.slug}`),
      views: viewsMap.get(`/blog/${p.slug}`) || 0,
    }));

  const pages = [
    ...staticCatalog.map((item) => ({
      ...item,
      canonicalUrl: toCanonicalUrl(item.path),
      views: viewsMap.get(item.path) || 0,
    })),
    ...publishedBlogPages,
  ].sort((a, b) => b.views - a.views);

  return jsonResponse(200, {
    range: { range, from, to },
    databaseConfigured: postsResult.configured || analytics.configured,
    totalPublicPages: pages.length,
    staticBaselineSlugs: BLOG_POSTS.map((p) => p.slug),
    pages,
  });
}

export async function handleAdminTools(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, false);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { from, to, range } = parseDateRange(normalizeQuery(req));
  const analytics = await fetchAnalyticsData(from, to);
  const aggregated = aggregateToolStats(analytics.toolStats);
  const byToolMap = new Map(aggregated.map((item) => [item.tool, item]));

  const tools = TOOLS_LIST.map((tool) => {
    const key = tool.path.replace(/^\//, '') as (typeof aggregated)[number]['tool'];
    const stats = byToolMap.get(key) || { tool: key, runs: 0, filesCount: 0, pagesCount: 0 };
    return {
      id: key,
      name: tool.name,
      path: tool.path,
      canonicalUrl: toCanonicalUrl(tool.path),
      runs: stats.runs,
      filesCount: stats.filesCount,
      pagesCount: stats.pagesCount,
    };
  });

  return jsonResponse(200, {
    range: { range, from, to },
    databaseConfigured: analytics.configured,
    hasData: analytics.toolStats.length > 0,
    tools,
    dailyRuns: aggregateDailyToolRuns(analytics.toolStats, from, to),
  });
}

export async function handleAdminPostsCollection(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method === 'GET') {
    const auth = await requireAuthenticatedAdmin(req, false);
    if ('errorResponse' in auth) return auth.errorResponse;

    const result = await listAllCmsPosts();
    return jsonResponse(200, {
      databaseConfigured: result.configured,
      error: result.error,
      staticBaselineCount: BLOG_POSTS.length,
      posts: result.posts,
    });
  }

  if (req.method === 'POST') {
    const auth = await requireAuthenticatedAdmin(req, true);
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = parseJsonBody(req.body);
    if (!body) {
      return jsonResponse(400, { error: 'Invalid request payload.' });
    }

    const created = await createCmsPost(body as CmsMutationPayload, auth.session.username);
    if ('error' in created) {
      return jsonResponse(created.status, {
        error: created.error,
        seoReport: created.seoReport,
      });
    }

    const deploy = created.post.status === 'published' ? await triggerVercelDeployHook() : null;
    return jsonResponse(201, {
      post: created.post,
      seoReport: created.seoReport,
      deploy,
    });
  }

  return jsonResponse(405, { error: 'Method not allowed.' });
}

export async function handleAdminPostItem(req: UnifiedRequest, id: string): Promise<UnifiedResponse> {
  if (!id || id.length > 160) {
    return jsonResponse(400, { error: 'Invalid post ID.' });
  }

  if (req.method === 'GET') {
    const auth = await requireAuthenticatedAdmin(req, false);
    if ('errorResponse' in auth) return auth.errorResponse;

    const all = await listAllCmsPosts();
    const post = all.posts.find((p) => p.id === id);
    if (!post) {
      return jsonResponse(404, { error: 'Post not found.' });
    }
    return jsonResponse(200, { post });
  }

  if (req.method === 'PUT' || req.method === 'PATCH') {
    const auth = await requireAuthenticatedAdmin(req, true);
    if ('errorResponse' in auth) return auth.errorResponse;

    const body = parseJsonBody(req.body);
    if (!body) {
      return jsonResponse(400, { error: 'Invalid request payload.' });
    }

    const updated = await updateCmsPost(id, body as CmsMutationPayload, auth.session.username);
    if ('error' in updated) {
      return jsonResponse(updated.status, {
        error: updated.error,
        seoReport: updated.seoReport,
      });
    }

    const deploy = updated.requiresRebuild ? await triggerVercelDeployHook() : null;
    return jsonResponse(200, {
      post: updated.post,
      seoReport: updated.seoReport,
      deploy,
    });
  }

  if (req.method === 'DELETE') {
    const auth = await requireAuthenticatedAdmin(req, true);
    if ('errorResponse' in auth) return auth.errorResponse;

    const deleted = await deleteCmsPost(id, auth.session.username);
    if ('error' in deleted) {
      return jsonResponse(deleted.status, { error: deleted.error });
    }

    const deploy = deleted.wasPublished ? await triggerVercelDeployHook() : null;
    return jsonResponse(200, {
      deletedId: deleted.deletedId,
      deploy,
    });
  }

  return jsonResponse(405, { error: 'Method not allowed.' });
}

export async function handleAdminSettings(req: UnifiedRequest): Promise<UnifiedResponse> {
  if (req.method !== 'GET') {
    return jsonResponse(405, { error: 'Method not allowed.' });
  }

  const auth = await requireAuthenticatedAdmin(req, false);
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const status = getServerConfigStatus();
  const fsHealth = await checkFirestoreAdminConnectivity();

  return jsonResponse(200, {
    account: {
      username: auth.session.username,
      authorIdentity: 'Anjan Kumar',
      credentialsSource: 'Server-managed credentials',
    },
    session: {
      issuedAt: new Date(auth.session.iat * 1000).toISOString(),
      expiresAt: new Date(auth.session.exp * 1000).toISOString(),
      ttlSeconds: 7200,
      cookieFlags: 'HttpOnly; SameSite=Strict; Secure (production)',
      csrfProtected: true,
      sessionStoreBackend: status.sessionStoreBackend,
      rateLimiterBackend: status.rateLimiterBackend,
    },
    integrations: {
      adminPathConfigured: status.adminPathConfigured,
      sessionSecretConfigured: status.sessionSecretConfigured,
      databaseConfigured: status.firebaseConfigured,
      databaseConnected: fsHealth.connected,
      redisConfigured: status.redisConfigured,
      deployHookConfigured: status.deployHookConfigured,
      analyticsClientFlagEnabled: status.analyticsFlagEnabled,
    },
  });
}
