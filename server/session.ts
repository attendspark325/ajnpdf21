import {
  getSessionSecret,
  getUpstashRedisConfig,
  isProductionRuntime,
} from './env.js';
import {
  randomTokenHex,
  safeEqualStrings,
  signHmacPayload,
  verifyHmacPayload,
} from './crypto.js';

export const SESSION_COOKIE_NAME = 'ajn_admin_sid';
export const PRE_CSRF_COOKIE_NAME = 'ajn_admin_csrf';
export const SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours

export interface AdminSession {
  sid: string;
  username: string;
  authMethod: 'password';
  csrfToken: string;
  iat: number;
  exp: number;
}

interface PreCsrfPayload {
  token: string;
  exp: number;
}

interface StoredMemorySession {
  username: string;
  authMethod: 'password';
  csrfToken: string;
  expiresAt: number;
  revoked: boolean;
}

const memorySessions = new Map<string, StoredMemorySession>();
const revokedSessionIds = new Map<string, number>();

function pruneRevokedSessions(nowSec: number): void {
  for (const [sid, exp] of revokedSessionIds.entries()) {
    if (exp <= nowSec) {
      revokedSessionIds.delete(sid);
    }
  }
}

type HeaderMap = Record<string, string | string[] | undefined>;

function headerString(headers: HeaderMap, name: string): string {
  const raw = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(raw)) return String(raw[0] || '');
  return String(raw || '');
}

function normalizeHostPort(host: string): string {
  const lower = host.trim().toLowerCase();
  return lower.replace(/:(80|443)$/, '');
}

function extractCandidateHosts(headers: HeaderMap): string[] {
  const rawValues = [
    headerString(headers, 'x-forwarded-host'),
    headerString(headers, 'x-original-host'),
    headerString(headers, 'host'),
  ];
  const hosts: string[] = [];
  for (const val of rawValues) {
    if (!val) continue;
    for (const part of val.split(',')) {
      const cleaned = normalizeHostPort(part);
      if (cleaned && !hosts.includes(cleaned)) {
        hosts.push(cleaned);
      }
    }
  }
  return hosts;
}

function isPreviewOrIframeRequest(headers: HeaderMap): boolean {
  const secDest = headerString(headers, 'sec-fetch-dest').toLowerCase();
  const secSite = headerString(headers, 'sec-fetch-site').toLowerCase();
  if (secDest === 'iframe' || secSite === 'cross-site') {
    return true;
  }
  const hosts = extractCandidateHosts(headers);
  const origin = headerString(headers, 'origin').toLowerCase();
  const referer = headerString(headers, 'referer').toLowerCase();
  const allTargets = [...hosts, origin, referer];
  return allTargets.some((item) => item.includes('.run.app') || item.includes('.vercel.app'));
}

async function upstashCommand(command: Array<string | number>): Promise<unknown> {
  const cfg = getUpstashRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([command]),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result: unknown }>;
    return data[0]?.result ?? null;
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

export function isSecureRequest(headers: HeaderMap): boolean {
  if (isProductionRuntime()) return true;
  const proto = headerString(headers, 'x-forwarded-proto').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  if (headerString(headers, 'x-forwarded-ssl').trim().toLowerCase() === 'on') return true;
  const origin = headerString(headers, 'origin').trim().toLowerCase();
  const referer = headerString(headers, 'referer').trim().toLowerCase();
  return origin.startsWith('https://') || referer.startsWith('https://');
}

export function buildCookieHeader(
  name: string,
  value: string,
  options: { maxAge: number; secure: boolean; headers?: HeaderMap }
): string {
  const usePartitionedNone =
    options.secure && options.headers ? isPreviewOrIframeRequest(options.headers) : false;

  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    usePartitionedNone ? 'SameSite=None' : 'SameSite=Strict',
    `Max-Age=${Math.max(0, Math.floor(options.maxAge))}`,
  ];
  if (options.secure) {
    parts.push('Secure');
  }
  if (usePartitionedNone) {
    parts.push('Partitioned');
  }
  return parts.join('; ');
}

export function buildExpiredCookieHeader(
  name: string,
  secure: boolean,
  headers?: HeaderMap
): string {
  return buildCookieHeader(name, '', { maxAge: 0, secure, headers });
}

export function issuePreLoginCsrf(
  secure: boolean,
  headers?: HeaderMap
): { csrfToken: string; setCookie: string } | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const payload: PreCsrfPayload = {
    token: randomTokenHex(24),
    exp: Math.floor(Date.now() / 1000) + 30 * 60,
  };
  const signed = signHmacPayload(payload, secret);
  return {
    csrfToken: signed,
    setCookie: buildCookieHeader(PRE_CSRF_COOKIE_NAME, signed, {
      maxAge: 30 * 60,
      secure,
      headers,
    }),
  };
}

export function verifyPreLoginCsrf(
  cookieHeader: string | undefined,
  headerToken: string | undefined,
  headers?: HeaderMap
): boolean {
  const secret = getSessionSecret();
  if (!secret || !headerToken) return false;

  const headerPayload = verifyHmacPayload<PreCsrfPayload>(headerToken, secret);
  if (!headerPayload || !headerPayload.token) return false;
  if (headerPayload.exp <= Math.floor(Date.now() / 1000)) return false;

  const cookies = parseCookies(cookieHeader);
  const rawCookie = cookies[PRE_CSRF_COOKIE_NAME];

  if (rawCookie) {
    const cookiePayload = verifyHmacPayload<PreCsrfPayload>(rawCookie, secret);
    if (!cookiePayload || !cookiePayload.token) return false;
    if (cookiePayload.exp <= Math.floor(Date.now() / 1000)) return false;
    return safeEqualStrings(rawCookie, headerToken);
  }

  // Fallback for strict third-party cookie-blocked iframes:
  // Require verified same-origin + custom X-Requested-With header + valid server-HMAC-signed token.
  if (
    headers &&
    headerString(headers, 'x-requested-with') === 'AJN-Admin' &&
    verifySameOrigin(headers) &&
    isPreviewOrIframeRequest(headers)
  ) {
    return true;
  }

  return false;
}

export function verifySameOrigin(headers: HeaderMap): boolean {
  const secFetchSite = headerString(headers, 'sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const candidateHosts = extractCandidateHosts(headers);
  if (candidateHosts.length === 0) return false;

  const origin = headerString(headers, 'origin').trim();
  const referer = headerString(headers, 'referer').trim();
  const customHeaderOk = headerString(headers, 'x-requested-with') === 'AJN-Admin';

  if (origin) {
    try {
      const parsed = new URL(origin);
      const originHost = normalizeHostPort(parsed.host);
      if (candidateHosts.includes(originHost)) {
        return true;
      }
      if (secFetchSite === 'same-origin' && customHeaderOk) {
        if (!referer) return true;
        try {
          return normalizeHostPort(new URL(referer).host) === originHost;
        } catch {
          return false;
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const parsed = new URL(referer);
      const refHost = normalizeHostPort(parsed.host);
      if (candidateHosts.includes(refHost)) {
        return true;
      }
      return secFetchSite === 'same-origin' && customHeaderOk;
    } catch {
      return false;
    }
  }

  return customHeaderOk;
}

export async function createAdminSession(
  username: string,
  secure: boolean,
  headers?: HeaderMap
): Promise<{ session: AdminSession; setCookie: string } | null> {
  const secret = getSessionSecret();
  if (!secret) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const sid = randomTokenHex(32);
  const csrfToken = randomTokenHex(32);

  const session: AdminSession = {
    sid,
    username,
    authMethod: 'password',
    csrfToken,
    iat: nowSec,
    exp: expSec,
  };

  if (getUpstashRedisConfig()) {
    await upstashCommand([
      'SETEX',
      `ajn:sess:${sid}`,
      SESSION_TTL_SECONDS,
      JSON.stringify({ username, authMethod: 'password', csrfToken, exp: expSec }),
    ]);
  } else {
    memorySessions.set(sid, {
      username,
      authMethod: 'password',
      csrfToken,
      expiresAt: expSec * 1000,
      revoked: false,
    });
  }

  const signed = signHmacPayload(session, secret);
  return {
    session,
    setCookie: buildCookieHeader(SESSION_COOKIE_NAME, signed, {
      maxAge: SESSION_TTL_SECONDS,
      secure,
      headers,
    }),
  };
}

export async function verifyAdminSession(cookieHeader: string | undefined): Promise<AdminSession | null> {
  const secret = getSessionSecret();
  if (!secret) return null;

  const cookies = parseCookies(cookieHeader);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) return null;

  const payload = verifyHmacPayload<AdminSession>(raw, secret);
  if (
    !payload ||
    !payload.sid ||
    !payload.username ||
    !payload.csrfToken ||
    payload.authMethod !== 'password'
  ) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp <= nowSec) {
    return null;
  }

  if (getUpstashRedisConfig()) {
    const stored = await upstashCommand(['GET', `ajn:sess:${payload.sid}`]);
    if (!stored || typeof stored !== 'string') {
      return null;
    }
    try {
      const parsed = JSON.parse(stored) as { username: string; csrfToken: string; exp: number };
      if (
        !safeEqualStrings(parsed.username, payload.username) ||
        !safeEqualStrings(parsed.csrfToken, payload.csrfToken) ||
        parsed.exp <= nowSec
      ) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  pruneRevokedSessions(nowSec);
  if (revokedSessionIds.has(payload.sid)) {
    return null;
  }

  const mem = memorySessions.get(payload.sid);
  if (mem) {
    if (
      mem.revoked ||
      mem.expiresAt <= Date.now() ||
      !safeEqualStrings(mem.username, payload.username) ||
      !safeEqualStrings(mem.csrfToken, payload.csrfToken)
    ) {
      return null;
    }
  }
  return payload;
}

export async function revokeAdminSession(session: AdminSession): Promise<void> {
  if (getUpstashRedisConfig()) {
    await upstashCommand(['DEL', `ajn:sess:${session.sid}`]);
    return;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  pruneRevokedSessions(nowSec);
  revokedSessionIds.set(session.sid, session.exp);

  const mem = memorySessions.get(session.sid);
  if (mem) {
    mem.revoked = true;
    memorySessions.delete(session.sid);
  }
}

export function verifySessionCsrf(
  session: AdminSession,
  headers: HeaderMap
): boolean {
  if (!verifySameOrigin(headers)) {
    return false;
  }
  const provided = headerString(headers, 'x-csrf-token').trim();
  if (!provided) {
    return false;
  }
  return safeEqualStrings(session.csrfToken, provided);
}
