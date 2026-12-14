import type { CmsFaqItem, SeoValidationReport } from '../../server/seoValidation';

export type AdminNavSection =
  | 'overview'
  | 'analytics'
  | 'pages'
  | 'tools'
  | 'blog'
  | 'settings';

export type DateRangePreset = 'today' | '7d' | '30d' | 'custom';

export interface DateRangeFilter {
  range: DateRangePreset;
  from: string;
  to: string;
}

export interface SessionState {
  authenticated: boolean;
  username?: string;
  authMethod?: 'password';
  expiresAt?: string;
  csrfToken: string | null;
  authConfigured: boolean;
}

export interface OverviewResponse {
  range: { range: string; from: string; to: string };
  databaseConfigured: boolean;
  analyticsError: string | null;
  hasAnalyticsData: boolean;
  staticBaselineSlugs?: string[];
  metrics: {
    totalPageViews: number;
    pageViewsToday: number;
    pageViewsLast7Days: number;
    pageViewsLast30Days: number;
    totalPdfToolRuns: number;
    toolRunsToday: number;
    blogPostsPublished: number;
    draftPosts: number;
  };
  dailyTraffic: Array<{ date: string; views: number }>;
  toolUsage: Array<{
    tool: string;
    runs: number;
    filesCount: number;
    pagesCount: number;
  }>;
  topPages: Array<{ page: string; views: number }>;
  recentPublished: Array<{
    id: string;
    title: string;
    slug: string;
    category: string;
    publishedAt: string | null;
    modifiedAt: string;
    wordCount: number;
  }>;
  recentActivity: Array<{
    id: string | number;
    action: string;
    entity_type: string;
    entity_ref: string | null;
    summary: string;
    created_at: string;
  }>;
}

export interface AnalyticsResponse {
  range: { range: string; from: string; to: string };
  databaseConfigured: boolean;
  error: string | null;
  hasData: boolean;
  summary: {
    totalViewsInRange: number;
    totalRunsInRange: number;
    totalFilesProcessed: number;
    totalPagesProcessed: number;
  };
  viewsByDay: Array<{ date: string; views: number }>;
  viewsByPage: Array<{ page: string; views: number }>;
  toolUsageByTool: Array<{
    tool: string;
    runs: number;
    filesCount: number;
    pagesCount: number;
  }>;
  toolRunsByDay: Array<{
    date: string;
    runs: number;
    filesCount: number;
    pagesCount: number;
  }>;
}

export interface PagesResponse {
  range: { range: string; from: string; to: string };
  databaseConfigured: boolean;
  totalPublicPages: number;
  staticBaselineSlugs?: string[];
  pages: Array<{
    path: string;
    title: string;
    group: 'Core' | 'Tool' | 'Blog' | 'Policy';
    canonicalUrl: string;
    views: number;
  }>;
}

export interface ToolsResponse {
  range: { range: string; from: string; to: string };
  databaseConfigured: boolean;
  hasData: boolean;
  tools: Array<{
    id: string;
    name: string;
    path: string;
    canonicalUrl: string;
    runs: number;
    filesCount: number;
    pagesCount: number;
  }>;
  dailyRuns: Array<{
    date: string;
    runs: number;
    filesCount: number;
    pagesCount: number;
  }>;
}

export interface AdminPostItem {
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

export interface PostsListResponse {
  databaseConfigured: boolean;
  error: string | null;
  staticBaselineCount: number;
  posts: AdminPostItem[];
}

export interface PostMutationResponse {
  post?: AdminPostItem;
  deletedId?: string;
  seoReport?: SeoValidationReport;
  deploy?: { triggered: boolean; message: string } | null;
  error?: string;
}

export interface SettingsResponse {
  account: {
    username: string;
    authorIdentity: string;
    credentialsSource: string;
  };
  session: {
    issuedAt: string;
    expiresAt: string;
    ttlSeconds: number;
    cookieFlags: string;
    csrfProtected: boolean;
    sessionStoreBackend: string;
    rateLimiterBackend: string;
  };
  integrations: {
    adminPathConfigured: boolean;
    sessionSecretConfigured: boolean;
    databaseConfigured: boolean;
    databaseConnected: boolean;
    redisConfigured: boolean;
    deployHookConfigured: boolean;
    analyticsClientFlagEnabled: boolean;
  };
}
