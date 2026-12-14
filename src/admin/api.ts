import type {
  AnalyticsResponse,
  DateRangeFilter,
  OverviewResponse,
  PagesResponse,
  PostMutationResponse,
  PostsListResponse,
  SessionState,
  SettingsResponse,
  ToolsResponse,
} from './types';

let activeCsrfToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function hasAdminCsrfToken(): boolean {
  return Boolean(activeCsrfToken);
}

export function setAdminCsrfToken(token: string | null): void {
  activeCsrfToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedCallback = handler;
}

export class AdminApiError extends Error {
  status: number;
  retryAfterSeconds?: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.data = data;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function buildRangeQuery(filter: DateRangeFilter): string {
  const params = new URLSearchParams();
  params.set('range', filter.range);
  if (filter.range === 'custom' && filter.from && filter.to) {
    params.set('from', filter.from);
    params.set('to', filter.to);
  }
  return params.toString();
}

async function apiFetch<T>(
  url: string,
  options: { method?: string; body?: unknown; skipAuthRedirect?: boolean } = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'X-Requested-With': 'AJN-Admin',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (method !== 'GET' && method !== 'HEAD' && activeCsrfToken) {
    headers['X-CSRF-Token'] = activeCsrfToken;
  }

  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const rawText = await res.text();
  let data: unknown = null;
  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
  }

  if (res.status === 401 && !options.skipAuthRedirect && onUnauthorizedCallback) {
    onUnauthorizedCallback();
  }

  if (!res.ok) {
    const errObj = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
    const message =
      typeof errObj.error === 'string' ? errObj.error : 'Request could not be completed.';
    const retryAfter =
      typeof errObj.retryAfterSeconds === 'number' ? errObj.retryAfterSeconds : undefined;
    throw new AdminApiError(message, res.status, data, retryAfter);
  }

  return (data ?? {}) as T;
}

export async function fetchSession(): Promise<SessionState> {
  const data = await apiFetch<SessionState>('/api/admin/session', {
    method: 'GET',
    skipAuthRedirect: true,
  });
  setAdminCsrfToken(data.csrfToken || null);
  return data;
}

export async function loginAdmin(username: string, password: string): Promise<SessionState> {
  const data = await apiFetch<SessionState>('/api/admin/login', {
    method: 'POST',
    body: { username, password },
    skipAuthRedirect: true,
  });
  setAdminCsrfToken(data.csrfToken || null);
  return data;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiFetch('/api/admin/logout', { method: 'POST', skipAuthRedirect: true });
  } finally {
    setAdminCsrfToken(null);
  }
}

export function triggerSiteDeploy(
  summary: string
): Promise<{ deploy: { triggered: boolean; message: string } }> {
  return apiFetch<{ deploy: { triggered: boolean; message: string } }>('/api/admin/deploy', {
    method: 'POST',
    body: { summary },
  });
}

export function fetchOverview(filter: DateRangeFilter): Promise<OverviewResponse> {
  return apiFetch<OverviewResponse>(`/api/admin/overview?${buildRangeQuery(filter)}`);
}

export function fetchAnalytics(filter: DateRangeFilter): Promise<AnalyticsResponse> {
  return apiFetch<AnalyticsResponse>(`/api/admin/analytics?${buildRangeQuery(filter)}`);
}

export function fetchPages(filter: DateRangeFilter): Promise<PagesResponse> {
  return apiFetch<PagesResponse>(`/api/admin/pages?${buildRangeQuery(filter)}`);
}

export function fetchTools(filter: DateRangeFilter): Promise<ToolsResponse> {
  return apiFetch<ToolsResponse>(`/api/admin/tools?${buildRangeQuery(filter)}`);
}

export function fetchPosts(): Promise<PostsListResponse> {
  return apiFetch<PostsListResponse>('/api/admin/posts');
}

export function createPost(payload: Record<string, unknown>): Promise<PostMutationResponse> {
  return apiFetch<PostMutationResponse>('/api/admin/posts', {
    method: 'POST',
    body: payload,
  });
}

export function updatePost(id: string, payload: Record<string, unknown>): Promise<PostMutationResponse> {
  return apiFetch<PostMutationResponse>(`/api/admin/posts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: payload,
  });
}

export function deletePost(id: string): Promise<PostMutationResponse> {
  return apiFetch<PostMutationResponse>(`/api/admin/posts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function fetchSettings(): Promise<SettingsResponse> {
  return apiFetch<SettingsResponse>('/api/admin/settings');
}
