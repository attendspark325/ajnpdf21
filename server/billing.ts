/**
 * AJN PDF Premium billing: one-time passes paid with Razorpay Orders.
 *
 * Flow
 *  1. Signed-in user (Firebase Auth, Google) asks for an order:   POST /api/billing/order
 *  2. Browser opens Razorpay Checkout with that order id.
 *  3. Checkout returns payment id + signature; server checks both:  POST /api/billing/verify
 *  4. Razorpay also calls the webhook (source of truth):           POST /api/billing/webhook
 *  Both 3 and 4 grant the pass idempotently, keyed by payment id, so a pass is
 *  never granted twice and a lost browser callback is recovered by the webhook.
 *
 * Security
 *  - Key secret and webhook secret stay on the server (env vars only).
 *  - Payment signature  = HMAC-SHA256(order_id|payment_id, key_secret).
 *  - Webhook signature  = HMAC-SHA256(raw body, webhook_secret), header X-Razorpay-Signature.
 *  - Duplicate webhooks are ignored by x-razorpay-event-id.
 *  - Amount, currency and order ownership are checked against our stored order,
 *    never taken from the browser.
 *  - Paid state never goes back because of a late payment.failed; only a refund removes a pass.
 */
import crypto from 'node:crypto';

export type PlanId = 'month' | 'year';

export interface Plan {
  id: PlanId;
  name: string;
  amountPaise: number;
  days: number;
}

export const PLANS: Record<PlanId, Plan> = {
  month: { id: 'month', name: 'Premium – 1 month', amountPaise: 4900, days: 30 },
  year: { id: 'year', name: 'Premium – 1 year', amountPaise: 39900, days: 365 },
};

export const CURRENCY = 'INR';
const DAY_MS = 24 * 60 * 60 * 1000;

/* ------------------------------------------------------------------ */
/* Data model                                                          */
/* ------------------------------------------------------------------ */

export interface StoredOrder {
  orderId: string;
  uid: string;
  email: string;
  plan: PlanId;
  amountPaise: number;
  currency: string;
  status: 'created' | 'paid' | 'failed';
  paymentId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Grant {
  paymentId: string;
  orderId: string;
  plan: PlanId;
  days: number;
  amountPaise: number;
  paidAt: number;
  refunded: boolean;
  source: 'verify' | 'webhook';
}

export interface Entitlement {
  uid: string;
  email: string;
  grants: Record<string, Grant>;
  updatedAt: number;
}

export interface EntitlementView {
  premium: boolean;
  until: number | null;
  plan: PlanId | null;
  grants: Array<Pick<Grant, 'paymentId' | 'plan' | 'paidAt' | 'refunded' | 'amountPaise'>>;
}

/** Passes stack: a new pass starts when the current one ends. Refunded passes are skipped. */
export function computeUntil(grants: Record<string, Grant> | undefined): number | null {
  const list = Object.values(grants ?? {})
    .filter((g) => !g.refunded)
    .sort((a, b) => a.paidAt - b.paidAt);
  let cursor = 0;
  for (const g of list) {
    const start = Math.max(cursor, g.paidAt);
    cursor = start + g.days * DAY_MS;
  }
  return cursor || null;
}

export function viewEntitlement(ent: Entitlement | null, now = Date.now()): EntitlementView {
  const until = computeUntil(ent?.grants);
  const active = Object.values(ent?.grants ?? {})
    .filter((g) => !g.refunded)
    .sort((a, b) => b.paidAt - a.paidAt);
  return {
    premium: Boolean(until && until > now),
    until,
    plan: active[0]?.plan ?? null,
    grants: Object.values(ent?.grants ?? {})
      .sort((a, b) => b.paidAt - a.paidAt)
      .map(({ paymentId, plan, paidAt, refunded, amountPaise }) => ({ paymentId, plan, paidAt, refunded, amountPaise })),
  };
}

/* ------------------------------------------------------------------ */
/* Signatures                                                          */
/* ------------------------------------------------------------------ */

function hmacHex(message: string | Buffer, secret: string): string {
  return crypto.createHmac('sha256', secret).update(message).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || !/^[0-9a-f]+$/i.test(a)) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string, keySecret: string): boolean {
  return safeEqualHex(hmacHex(`${orderId}|${paymentId}`, keySecret), signature);
}

export function verifyWebhookSignature(rawBody: string | Buffer, signature: string, webhookSecret: string): boolean {
  return safeEqualHex(hmacHex(rawBody, webhookSecret), signature);
}

/* ------------------------------------------------------------------ */
/* Dependencies (real implementations below, fakes in tests)           */
/* ------------------------------------------------------------------ */

export interface BillingStore {
  createOrder(order: StoredOrder): Promise<void>;
  getOrder(orderId: string): Promise<StoredOrder | null>;
  updateOrder(orderId: string, patch: Partial<StoredOrder>): Promise<void>;
  getEntitlement(uid: string): Promise<Entitlement | null>;
  /** Add the grant if its payment id is new. Returns false when it already existed. */
  addGrant(uid: string, email: string, grant: Grant): Promise<boolean>;
  /** Mark the grant of this payment refunded, wherever it is. */
  refundGrant(paymentId: string): Promise<boolean>;
  /** True when this webhook event id was already processed. */
  hasEvent(eventId: string): Promise<boolean>;
  /** Remember a processed webhook event id. */
  recordEvent(eventId: string, type: string): Promise<void>;
}

export interface RazorpayPayment {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  email?: string;
  created_at?: number;
}

export interface RazorpayApi {
  createOrder(input: { amount: number; currency: string; receipt: string; notes: Record<string, string> }): Promise<{ id: string; amount: number; currency: string }>;
  fetchPayment(paymentId: string): Promise<RazorpayPayment>;
  capturePayment(paymentId: string, amount: number, currency: string): Promise<RazorpayPayment>;
}

export interface AuthVerifier {
  verify(idToken: string): Promise<{ uid: string; email: string; emailVerified: boolean } | null>;
}

export interface BillingConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export interface BillingDeps {
  config: BillingConfig | null;
  store: BillingStore | null;
  razorpay: RazorpayApi | null;
  auth: AuthVerifier | null;
  now?: () => number;
}

/* ------------------------------------------------------------------ */
/* Handlers (framework-free; adapters live in api/ and server.ts)      */
/* ------------------------------------------------------------------ */

export interface BillingResult {
  status: number;
  body: Record<string, unknown>;
}

const err = (status: number, message: string, code = 'error'): BillingResult => ({ status, body: { error: message, code } });

function isReady(deps: BillingDeps): deps is BillingDeps & { config: BillingConfig; store: BillingStore; razorpay: RazorpayApi; auth: AuthVerifier } {
  return Boolean(deps.config && deps.store && deps.razorpay && deps.auth);
}

async function authenticate(deps: BillingDeps & { auth: AuthVerifier }, authorization: string | undefined) {
  const token = (authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || token.length > 4096) return null;
  try {
    return await deps.auth.verify(token);
  } catch {
    return null;
  }
}

export function billingPublicConfig(deps: BillingDeps): BillingResult {
  return {
    status: 200,
    body: {
      enabled: isReady(deps),
      keyId: deps.config?.keyId ?? null,
      currency: CURRENCY,
      plans: Object.values(PLANS).map(({ id, name, amountPaise, days }) => ({ id, name, amountPaise, days })),
    },
  };
}

export async function billingCreateOrder(deps: BillingDeps, authorization: string | undefined, body: Record<string, unknown> | null): Promise<BillingResult> {
  if (!isReady(deps)) return err(503, 'Payments are not available right now.', 'not_configured');
  const user = await authenticate(deps, authorization);
  if (!user) return err(401, 'Please sign in again.', 'unauthenticated');
  if (!user.email) return err(400, 'Your Google account has no email address.', 'no_email');
  const planId = body?.plan;
  if (planId !== 'month' && planId !== 'year') return err(400, 'Unknown plan.', 'bad_plan');
  const plan = PLANS[planId];
  const now = (deps.now ?? Date.now)();
  // Receipt: at most 40 characters, unique per attempt.
  const receipt = `ajn_${user.uid.slice(0, 16)}_${now.toString(36)}`.slice(0, 40);
  let order: { id: string; amount: number; currency: string };
  try {
    order = await deps.razorpay.createOrder({
      amount: plan.amountPaise,
      currency: CURRENCY,
      receipt,
      notes: { uid: user.uid, plan: plan.id, email: user.email },
    });
  } catch {
    return err(502, 'Could not start the payment. Please try again.', 'razorpay_error');
  }
  if (order.amount !== plan.amountPaise || order.currency !== CURRENCY) return err(502, 'Payment provider returned an unexpected amount.', 'razorpay_mismatch');
  await deps.store.createOrder({
    orderId: order.id,
    uid: user.uid,
    email: user.email,
    plan: plan.id,
    amountPaise: plan.amountPaise,
    currency: CURRENCY,
    status: 'created',
    createdAt: now,
    updatedAt: now,
  });
  return {
    status: 200,
    body: { orderId: order.id, amount: plan.amountPaise, currency: CURRENCY, keyId: deps.config.keyId, plan: plan.id, description: plan.name, email: user.email },
  };
}

/** Check a payment with Razorpay and grant the pass once. Shared by verify and webhook. */
async function settlePayment(
  deps: BillingDeps & { store: BillingStore; razorpay: RazorpayApi },
  order: StoredOrder,
  paymentId: string,
  source: Grant['source'],
  known?: RazorpayPayment
): Promise<{ ok: true; granted: boolean } | { ok: false; reason: string }> {
  let payment = known ?? (await deps.razorpay.fetchPayment(paymentId));
  if (payment.id !== paymentId) return { ok: false, reason: 'payment_mismatch' };
  if (payment.order_id !== order.orderId) return { ok: false, reason: 'order_mismatch' };
  if (payment.amount !== order.amountPaise || payment.currency !== order.currency) return { ok: false, reason: 'amount_mismatch' };
  if (payment.status === 'authorized') {
    // Accounts without automatic capture: capture now so the money is actually taken.
    payment = await deps.razorpay.capturePayment(paymentId, order.amountPaise, order.currency);
  }
  if (payment.status !== 'captured') return { ok: false, reason: `status_${payment.status}` };
  const now = (deps.now ?? Date.now)();
  const plan = PLANS[order.plan];
  const granted = await deps.store.addGrant(order.uid, order.email, {
    paymentId,
    orderId: order.orderId,
    plan: plan.id,
    days: plan.days,
    amountPaise: order.amountPaise,
    paidAt: payment.created_at ? Math.min(payment.created_at * 1000, now) : now,
    refunded: false,
    source,
  });
  if (order.status !== 'paid') await deps.store.updateOrder(order.orderId, { status: 'paid', paymentId, updatedAt: now });
  return { ok: true, granted };
}

export async function billingVerify(deps: BillingDeps, authorization: string | undefined, body: Record<string, unknown> | null): Promise<BillingResult> {
  if (!isReady(deps)) return err(503, 'Payments are not available right now.', 'not_configured');
  const user = await authenticate(deps, authorization);
  if (!user) return err(401, 'Please sign in again.', 'unauthenticated');
  const orderId = typeof body?.orderId === 'string' ? body.orderId : '';
  const paymentId = typeof body?.paymentId === 'string' ? body.paymentId : '';
  const signature = typeof body?.signature === 'string' ? body.signature : '';
  if (!/^order_[A-Za-z0-9]{6,40}$/.test(orderId) || !/^pay_[A-Za-z0-9]{6,40}$/.test(paymentId) || !signature) return err(400, 'Missing payment details.', 'bad_request');
  const order = await deps.store.getOrder(orderId);
  if (!order || order.uid !== user.uid) return err(404, 'Order not found.', 'no_order');
  if (!verifyPaymentSignature(orderId, paymentId, signature, deps.config.keySecret)) return err(400, 'Payment could not be verified.', 'bad_signature');
  let result;
  try {
    result = await settlePayment(deps, order, paymentId, 'verify');
  } catch {
    return err(502, 'Payment received, but confirmation is delayed. Premium will turn on within a few minutes.', 'pending');
  }
  if ('reason' in result) return err(409, 'Payment is not complete yet.', result.reason);
  return { status: 200, body: { ok: true, entitlement: viewEntitlement(await deps.store.getEntitlement(user.uid), (deps.now ?? Date.now)()) } };
}

export async function billingMe(deps: BillingDeps, authorization: string | undefined): Promise<BillingResult> {
  if (!isReady(deps)) return { status: 200, body: { configured: false, entitlement: viewEntitlement(null) } };
  const user = await authenticate(deps, authorization);
  if (!user) return err(401, 'Please sign in again.', 'unauthenticated');
  const ent = await deps.store.getEntitlement(user.uid);
  return { status: 200, body: { configured: true, email: user.email, entitlement: viewEntitlement(ent, (deps.now ?? Date.now)()) } };
}

/**
 * Razorpay webhook. Must get the RAW body (not re-serialised JSON) and answer
 * within 5 seconds; anything other than 2xx makes Razorpay retry for 24 hours.
 */
export async function billingWebhook(deps: BillingDeps, rawBody: string, signature: string | undefined, eventId: string | undefined): Promise<BillingResult> {
  if (!deps.config?.webhookSecret || !deps.store || !deps.razorpay) return err(503, 'Not configured.', 'not_configured');
  if (!signature || !verifyWebhookSignature(rawBody, signature, deps.config.webhookSecret)) return err(400, 'Invalid signature.', 'bad_signature');
  let event: { event?: string; payload?: Record<string, { entity?: Record<string, unknown> }> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return err(400, 'Invalid JSON.', 'bad_json');
  }
  if (eventId && (await deps.store.hasEvent(eventId))) return { status: 200, body: { ok: true, duplicate: true } };
  // Processing is idempotent, so the event id is stored only after it succeeds:
  // if anything throws, Razorpay gets a 500 and retries.
  const result = await handleWebhookEvent(deps, event);
  if (eventId) await deps.store.recordEvent(eventId, event.event ?? 'unknown');
  return result;
}

async function handleWebhookEvent(deps: BillingDeps, event: { event?: string; payload?: Record<string, { entity?: Record<string, unknown> }> }): Promise<BillingResult> {
  if (!deps.store || !deps.razorpay) return err(503, 'Not configured.', 'not_configured');
  const payment = event.payload?.payment?.entity as unknown as RazorpayPayment | undefined;
  const refund = event.payload?.refund?.entity as { payment_id?: string } | undefined;
  const store = deps.store;
  const ready = deps as BillingDeps & { store: BillingStore; razorpay: RazorpayApi };

  switch (event.event) {
    case 'payment.captured':
    case 'order.paid': {
      const orderId = payment?.order_id || (event.payload?.order?.entity?.id as string | undefined);
      if (!payment?.id || !orderId) return { status: 200, body: { ok: true, ignored: 'no_payment' } };
      const order = await store.getOrder(orderId);
      if (!order) return { status: 200, body: { ok: true, ignored: 'unknown_order' } };
      const result = await settlePayment(ready, order, payment.id, 'webhook', payment);
      if ('reason' in result) return { status: 200, body: { ok: true, ignored: result.reason } };
      return { status: 200, body: { ok: true, granted: result.granted } };
    }
    case 'payment.failed': {
      const orderId = payment?.order_id;
      if (orderId) {
        const order = await store.getOrder(orderId);
        // Never move a paid order back: events can arrive out of order.
        if (order && order.status === 'created') await store.updateOrder(orderId, { status: 'failed', updatedAt: (deps.now ?? Date.now)() });
      }
      return { status: 200, body: { ok: true } };
    }
    case 'refund.processed':
    case 'refund.created':
    case 'payment.refunded': {
      const paymentId = refund?.payment_id || payment?.id;
      if (paymentId) await store.refundGrant(paymentId);
      return { status: 200, body: { ok: true } };
    }
    default:
      return { status: 200, body: { ok: true, ignored: event.event ?? 'unknown' } };
  }
}

/* ------------------------------------------------------------------ */
/* Real implementations                                                */
/* ------------------------------------------------------------------ */

export function getBillingConfig(): BillingConfig | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  if (!/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId) || !keySecret || !webhookSecret) return null;
  return { keyId, keySecret, webhookSecret };
}

export function createRazorpayApi(config: BillingConfig, fetchImpl: typeof fetch = fetch): RazorpayApi {
  const auth = `Basic ${Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64')}`;
  const call = async <T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetchImpl(`https://api.razorpay.com/v1${path}`, {
        method: init?.method ?? 'GET',
        headers: { Authorization: auth, 'Content-Type': 'application/json' },
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Razorpay ${path} ${res.status}`);
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    createOrder: (input) => call('/orders', { method: 'POST', body: input }),
    fetchPayment: (id) => call(`/payments/${encodeURIComponent(id)}`),
    capturePayment: (id, amount, currency) => call(`/payments/${encodeURIComponent(id)}/capture`, { method: 'POST', body: { amount, currency } }),
  };
}
