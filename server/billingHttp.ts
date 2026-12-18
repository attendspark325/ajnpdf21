/** HTTP glue for billing, shared by the Vercel functions and the local Express server. */
import {
  billingCreateOrder,
  billingMe,
  billingPublicConfig,
  billingVerify,
  billingWebhook,
  type BillingDeps,
  type BillingResult,
} from './billing.js';
import { checkTrackRateLimit } from './rateLimit.js';
import type { UnifiedRequest, UnifiedResponse } from './handlers.js';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Type': 'application/json; charset=utf-8',
};

const toResponse = (r: BillingResult): UnifiedResponse => ({ status: r.status, headers: NO_STORE, body: r.body });

function header(req: UnifiedRequest, name: string): string | undefined {
  const v = req.headers[name] ?? req.headers[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
}

function clientId(req: UnifiedRequest): string {
  return (header(req, 'x-vercel-forwarded-for') || header(req, 'x-forwarded-for') || req.remoteAddress || 'unknown').split(',')[0].trim();
}

function parseBody(body: unknown): Record<string, unknown> | null {
  if (!body) return null;
  if (typeof body === 'object' && !Array.isArray(body) && !Buffer.isBuffer(body)) return body as Record<string, unknown>;
  try {
    const parsed = JSON.parse(Buffer.isBuffer(body) ? body.toString('utf8') : String(body));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Browser calls must come from our own pages. */
function sameOrigin(req: UnifiedRequest): boolean {
  const origin = header(req, 'origin');
  if (!origin) return true; // same-origin GET/beacon requests may omit it
  const host = header(req, 'x-forwarded-host') || header(req, 'host') || '';
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function handleBillingRoute(deps: BillingDeps, action: string, req: UnifiedRequest): Promise<UnifiedResponse> {
  if (action === 'config') {
    if (req.method !== 'GET') return toResponse({ status: 405, body: { error: 'Method not allowed.' } });
    return toResponse(billingPublicConfig(deps));
  }
  if (!sameOrigin(req)) return toResponse({ status: 403, body: { error: 'Forbidden.' } });
  const limit = await checkTrackRateLimit(`billing:${clientId(req)}`);
  if (!limit.allowed) return toResponse({ status: 429, body: { error: 'Too many requests. Please wait a minute.' } });
  const authz = header(req, 'authorization');
  switch (action) {
    case 'me':
      if (req.method !== 'GET') return toResponse({ status: 405, body: { error: 'Method not allowed.' } });
      return toResponse(await billingMe(deps, authz));
    case 'order':
      if (req.method !== 'POST') return toResponse({ status: 405, body: { error: 'Method not allowed.' } });
      return toResponse(await billingCreateOrder(deps, authz, parseBody(req.body)));
    case 'verify':
      if (req.method !== 'POST') return toResponse({ status: 405, body: { error: 'Method not allowed.' } });
      return toResponse(await billingVerify(deps, authz, parseBody(req.body)));
    default:
      return toResponse({ status: 404, body: { error: 'Not found.' } });
  }
}

export async function handleBillingWebhook(deps: BillingDeps, method: string, rawBody: string, headers: UnifiedRequest['headers']): Promise<UnifiedResponse> {
  if (method !== 'POST') return toResponse({ status: 405, body: { error: 'Method not allowed.' } });
  const get = (n: string) => {
    const v = headers[n];
    return Array.isArray(v) ? v[0] : v;
  };
  try {
    return toResponse(await billingWebhook(deps, rawBody, get('x-razorpay-signature'), get('x-razorpay-event-id')));
  } catch (error) {
    console.error('[AJN Billing] webhook processing failed:', error);
    return toResponse({ status: 500, body: { error: 'Temporary error.' } });
  }
}
