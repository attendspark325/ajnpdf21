/**
 * Billing logic tests: signatures, order ownership, amounts, idempotent grants,
 * webhook duplicates and out-of-order events, refunds and pass stacking.
 * Uses an in-memory store and a fake Razorpay API – no network.
 */
import crypto from 'node:crypto';
import {
  PLANS,
  billingCreateOrder,
  billingMe,
  billingPublicConfig,
  billingVerify,
  billingWebhook,
  computeUntil,
  type BillingDeps,
  type BillingStore,
  type Entitlement,
  type RazorpayPayment,
  type StoredOrder,
} from '../server/billing.ts';

let failures = 0;
let passes = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) passes++;
  else failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

const DAY = 86400000;
const KEY_SECRET = 'test_key_secret_123';
const WEBHOOK_SECRET = 'test_webhook_secret_456';
const hmac = (m: string, s: string) => crypto.createHmac('sha256', s).update(m).digest('hex');

function memoryStore(): BillingStore & { orders: Map<string, StoredOrder>; ents: Map<string, Entitlement>; events: Set<string> } {
  const orders = new Map<string, StoredOrder>();
  const ents = new Map<string, Entitlement>();
  const payIndex = new Map<string, string>();
  const events = new Set<string>();
  return {
    orders,
    ents,
    events,
    async createOrder(o) { orders.set(o.orderId, { ...o }); },
    async getOrder(id) { return orders.has(id) ? { ...orders.get(id)! } : null; },
    async updateOrder(id, patch) { orders.set(id, { ...orders.get(id)!, ...patch }); },
    async getEntitlement(uid) { return ents.has(uid) ? structuredClone(ents.get(uid)!) : null; },
    async addGrant(uid, email, g) {
      const e = ents.get(uid) ?? { uid, email, grants: {}, updatedAt: 0 };
      if (e.grants[g.paymentId]) return false;
      e.grants[g.paymentId] = g;
      ents.set(uid, e);
      payIndex.set(g.paymentId, uid);
      return true;
    },
    async refundGrant(pid) {
      const uid = payIndex.get(pid);
      const e = uid ? ents.get(uid) : undefined;
      if (!e?.grants[pid] || e.grants[pid].refunded) return false;
      e.grants[pid].refunded = true;
      return true;
    },
    async hasEvent(id) { return events.has(id); },
    async recordEvent(id) { events.add(id); },
  };
}

function setup(now = Date.UTC(2026, 11, 18)) {
  const store = memoryStore();
  const payments = new Map<string, RazorpayPayment>();
  let orderSeq = 0;
  const captured: string[] = [];
  const deps: BillingDeps = {
    config: { keyId: 'rzp_test_ABC123', keySecret: KEY_SECRET, webhookSecret: WEBHOOK_SECRET },
    store,
    razorpay: {
      async createOrder(input) { orderSeq++; return { id: `order_TEST${String(orderSeq).padStart(8, '0')}`, amount: input.amount, currency: input.currency }; },
      async fetchPayment(id) { const p = payments.get(id); if (!p) throw new Error('404'); return { ...p }; },
      async capturePayment(id) { captured.push(id); const p = payments.get(id)!; p.status = 'captured'; return { ...p }; },
    },
    auth: {
      async verify(token) {
        if (token === 'token-anjan') return { uid: 'uid_anjan', email: 'anjan@example.com', emailVerified: true };
        if (token === 'token-ravi') return { uid: 'uid_ravi', email: 'ravi@example.com', emailVerified: true };
        return null;
      },
    },
    now: () => now,
  };
  return { deps, store, payments, captured, now };
}

const bearer = (t: string) => `Bearer ${t}`;

async function main() {
  // Config
  {
    const { deps } = setup();
    const cfg = billingPublicConfig(deps);
    check('config: enabled when keys, store and auth exist', cfg.body.enabled === true && cfg.body.keyId === 'rzp_test_ABC123');
    check('config: never exposes secrets', !JSON.stringify(cfg.body).includes(KEY_SECRET) && !JSON.stringify(cfg.body).includes(WEBHOOK_SECRET));
    const off = billingPublicConfig({ config: null, store: null, razorpay: null, auth: null });
    check('config: disabled without env vars', off.body.enabled === false);
    const order = await billingCreateOrder({ config: null, store: null, razorpay: null, auth: null }, bearer('token-anjan'), { plan: 'month' });
    check('order: 503 when payments are not configured', order.status === 503);
  }

  // Orders
  {
    const { deps, store } = setup();
    check('order: 401 without sign-in', (await billingCreateOrder(deps, undefined, { plan: 'month' })).status === 401);
    check('order: 401 with a forged token', (await billingCreateOrder(deps, bearer('fake'), { plan: 'month' })).status === 401);
    check('order: 400 for an unknown plan', (await billingCreateOrder(deps, bearer('token-anjan'), { plan: 'lifetime' })).status === 400);
    const browserPrice = await billingCreateOrder(deps, bearer('token-anjan'), { plan: 'month', amount: 1 });
    check('order: price comes from the server, not the browser', browserPrice.body.amount === PLANS.month.amountPaise, String(browserPrice.body.amount));
    const year = await billingCreateOrder(deps, bearer('token-anjan'), { plan: 'year' });
    check('order: year pass is ₹399', year.body.amount === 39900);
    check('order: stored with owner', store.orders.get(String(year.body.orderId))?.uid === 'uid_anjan');
  }

  // Verify after checkout
  {
    const { deps, store, payments, now } = setup();
    const o = await billingCreateOrder(deps, bearer('token-anjan'), { plan: 'month' });
    const orderId = String(o.body.orderId);
    const paymentId = 'pay_TEST00000001';
    payments.set(paymentId, { id: paymentId, order_id: orderId, amount: 4900, currency: 'INR', status: 'captured', created_at: now / 1000 });
    const sig = hmac(`${orderId}|${paymentId}`, KEY_SECRET);
    check('verify: tampered signature rejected', (await billingVerify(deps, bearer('token-anjan'), { orderId, paymentId, signature: sig.replace(/.$/, (c) => (c === '0' ? '1' : '0')) })).status === 400);
    check('verify: another user cannot claim the order', (await billingVerify(deps, bearer('token-ravi'), { orderId, paymentId, signature: sig })).status === 404);
    const ok = await billingVerify(deps, bearer('token-anjan'), { orderId, paymentId, signature: sig });
    const ent = ok.body.entitlement as { premium: boolean; until: number };
    check('verify: valid payment turns Premium on', ok.status === 200 && ent.premium === true);
    check('verify: month pass lasts 30 days', ent.until === now + 30 * DAY, new Date(ent.until).toISOString());
    await billingVerify(deps, bearer('token-anjan'), { orderId, paymentId, signature: sig });
    check('verify: repeating it does not add a second pass', Object.keys(store.ents.get('uid_anjan')!.grants).length === 1);
    check('verify: order marked paid', store.orders.get(orderId)?.status === 'paid');
  }

  // Amount mismatch and authorised-only payment
  {
    const { deps, payments, captured, now } = setup();
    const o = await billingCreateOrder(deps, bearer('token-anjan'), { plan: 'year' });
    const orderId = String(o.body.orderId);
    payments.set('pay_TESTLOW00001', { id: 'pay_TESTLOW00001', order_id: orderId, amount: 100, currency: 'INR', status: 'captured', created_at: now / 1000 });
    const bad = await billingVerify(deps, bearer('token-anjan'), { orderId, paymentId: 'pay_TESTLOW00001', signature: hmac(`${orderId}|pay_TESTLOW00001`, KEY_SECRET) });
    check('verify: underpaid payment is refused', bad.status === 409 && bad.body.code === 'amount_mismatch');
    payments.set('pay_TESTAUTH0001', { id: 'pay_TESTAUTH0001', order_id: orderId, amount: 39900, currency: 'INR', status: 'authorized', created_at: now / 1000 });
    const auth = await billingVerify(deps, bearer('token-anjan'), { orderId, paymentId: 'pay_TESTAUTH0001', signature: hmac(`${orderId}|pay_TESTAUTH0001`, KEY_SECRET) });
    check('verify: authorised payment is captured, then granted', auth.status === 200 && captured.includes('pay_TESTAUTH0001'));
  }

  // Webhooks
  {
    const { deps, store, now } = setup();
    const o = await billingCreateOrder(deps, bearer('token-anjan'), { plan: 'month' });
    const orderId = String(o.body.orderId);
    const paymentId = 'pay_TESTHOOK0001';
    const payment = { id: paymentId, entity: 'payment', order_id: orderId, amount: 4900, currency: 'INR', status: 'captured', created_at: now / 1000 };
    const body = JSON.stringify({ entity: 'event', event: 'payment.captured', contains: ['payment'], payload: { payment: { entity: payment } }, created_at: now / 1000 });
    const sig = hmac(body, WEBHOOK_SECRET);
    check('webhook: bad signature rejected', (await billingWebhook(deps, body, 'deadbeef', 'evt_1')).status === 400);
    check('webhook: missing signature rejected', (await billingWebhook(deps, body, undefined, 'evt_1')).status === 400);
    const reformatted = JSON.stringify(JSON.parse(body), null, 2);
    check('webhook: re-serialised JSON fails (raw body required)', (await billingWebhook(deps, reformatted, sig, 'evt_1')).status === 400);
    const first = await billingWebhook(deps, body, sig, 'evt_1');
    check('webhook: payment.captured grants Premium without the browser callback', first.status === 200 && first.body.granted === true);
    const dup = await billingWebhook(deps, body, sig, 'evt_1');
    check('webhook: same event id is ignored', dup.body.duplicate === true);
    const orderPaid = JSON.stringify({ event: 'order.paid', payload: { payment: { entity: payment }, order: { entity: { id: orderId } } } });
    const op = await billingWebhook(deps, orderPaid, hmac(orderPaid, WEBHOOK_SECRET), 'evt_2');
    check('webhook: order.paid for the same payment does not double-grant', op.body.granted === false && Object.keys(store.ents.get('uid_anjan')!.grants).length === 1);
    const failed = JSON.stringify({ event: 'payment.failed', payload: { payment: { entity: { ...payment, id: 'pay_TESTFAIL0001', status: 'failed' } } } });
    await billingWebhook(deps, failed, hmac(failed, WEBHOOK_SECRET), 'evt_3');
    check('webhook: late payment.failed never un-pays an order', store.orders.get(orderId)?.status === 'paid');
    const unknown = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { ...payment, id: 'pay_TESTOTHER001', order_id: 'order_NOTOURS00001' } } } });
    const u = await billingWebhook(deps, unknown, hmac(unknown, WEBHOOK_SECRET), 'evt_4');
    check('webhook: payments for other orders are ignored with 200', u.status === 200 && u.body.ignored === 'unknown_order');
    const refund = JSON.stringify({ event: 'refund.processed', payload: { refund: { entity: { id: 'rfnd_1', payment_id: paymentId, amount: 4900 } } } });
    await billingWebhook(deps, refund, hmac(refund, WEBHOOK_SECRET), 'evt_5');
    const me = await billingMe(deps, bearer('token-anjan'));
    check('webhook: refund removes that pass', (me.body.entitlement as { premium: boolean }).premium === false);
  }

  // Stacking
  {
    const t0 = Date.UTC(2026, 0, 1);
    const until = computeUntil({
      a: { paymentId: 'a', orderId: 'o1', plan: 'month', days: 30, amountPaise: 4900, paidAt: t0, refunded: false, source: 'verify' },
      b: { paymentId: 'b', orderId: 'o2', plan: 'year', days: 365, amountPaise: 39900, paidAt: t0 + 10 * DAY, refunded: false, source: 'webhook' },
    });
    check('stacking: a year bought during a month pass starts when the month ends', until === t0 + 395 * DAY);
    const gap = computeUntil({
      a: { paymentId: 'a', orderId: 'o1', plan: 'month', days: 30, amountPaise: 4900, paidAt: t0, refunded: false, source: 'verify' },
      b: { paymentId: 'b', orderId: 'o2', plan: 'month', days: 30, amountPaise: 4900, paidAt: t0 + 100 * DAY, refunded: false, source: 'verify' },
    });
    check('stacking: an expired pass does not extend a later one', gap === t0 + 130 * DAY);
  }

  console.log(`\n${passes}/${passes + failures} billing checks passed`);
  if (failures) process.exit(1);
}

void main();
