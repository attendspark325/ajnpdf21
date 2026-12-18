/**
 * Firestore-backed billing store and Firebase ID-token verifier.
 * Collections (server-side only; client access is denied by firestore.rules):
 *   billing_orders/{orderId}     one document per Razorpay order
 *   entitlements/{uid}           passes bought by a user, keyed by payment id
 *   billing_payments/{paymentId} index payment -> uid (for refunds)
 *   billing_events/{eventId}     processed webhook event ids
 */
import { getApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';
import { getFirestoreAdminDb } from './firestoreAdmin.js';
import {
  createRazorpayApi,
  getBillingConfig,
  type AuthVerifier,
  type BillingDeps,
  type BillingStore,
  type Entitlement,
  type Grant,
  type StoredOrder,
} from './billing.js';

export function createFirestoreBillingStore(db: Firestore): BillingStore {
  const orders = db.collection('billing_orders');
  const ents = db.collection('entitlements');
  const payments = db.collection('billing_payments');
  const events = db.collection('billing_events');
  return {
    async createOrder(order) {
      await orders.doc(order.orderId).set(order);
    },
    async getOrder(orderId) {
      const snap = await orders.doc(orderId).get();
      return snap.exists ? (snap.data() as StoredOrder) : null;
    },
    async updateOrder(orderId, patch) {
      await orders.doc(orderId).set(patch, { merge: true });
    },
    async getEntitlement(uid) {
      const snap = await ents.doc(uid).get();
      return snap.exists ? (snap.data() as Entitlement) : null;
    },
    async addGrant(uid, email, grant: Grant) {
      return db.runTransaction(async (tx) => {
        const ref = ents.doc(uid);
        const snap = await tx.get(ref);
        const current = (snap.exists ? (snap.data() as Entitlement) : null) ?? { uid, email, grants: {}, updatedAt: 0 };
        if (current.grants?.[grant.paymentId]) return false;
        current.grants = { ...(current.grants ?? {}), [grant.paymentId]: grant };
        current.email = email || current.email;
        current.updatedAt = Date.now();
        tx.set(ref, current);
        tx.set(payments.doc(grant.paymentId), { uid, orderId: grant.orderId, at: grant.paidAt });
        return true;
      });
    },
    async refundGrant(paymentId) {
      const index = await payments.doc(paymentId).get();
      const uid = index.exists ? (index.data() as { uid: string }).uid : null;
      if (!uid) return false;
      return db.runTransaction(async (tx) => {
        const ref = ents.doc(uid);
        const snap = await tx.get(ref);
        if (!snap.exists) return false;
        const current = snap.data() as Entitlement;
        const grant = current.grants?.[paymentId];
        if (!grant || grant.refunded) return false;
        current.grants[paymentId] = { ...grant, refunded: true };
        current.updatedAt = Date.now();
        tx.set(ref, current);
        return true;
      });
    },
    async hasEvent(eventId) {
      return (await events.doc(eventId).get()).exists;
    },
    async recordEvent(eventId, type) {
      await events.doc(eventId).set({ type, at: Date.now() });
    },
  };
}

export function createFirebaseAuthVerifier(): AuthVerifier | null {
  const db = getFirestoreAdminDb(); // initialises the Admin app from env vars
  if (!db || !getApps().length) return null;
  const auth = getAuth(getApp());
  return {
    async verify(idToken) {
      const decoded = await auth.verifyIdToken(idToken, true);
      return { uid: decoded.uid, email: decoded.email ?? '', emailVerified: Boolean(decoded.email_verified) };
    },
  };
}

let cached: BillingDeps | null = null;

export function getBillingDeps(): BillingDeps {
  if (cached) return cached;
  const config = getBillingConfig();
  const db = getFirestoreAdminDb();
  cached = {
    config,
    store: db ? createFirestoreBillingStore(db) : null,
    razorpay: config ? createRazorpayApi(config) : null,
    auth: createFirebaseAuthVerifier(),
  };
  return cached;
}
