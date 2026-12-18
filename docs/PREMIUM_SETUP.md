# AJN PDF Premium – setup guide

Premium is built, but switched off until the keys below are set. With no keys the
Pricing page shows "Coming soon" and every tool keeps working for free.

## What Premium does

| | Free | Premium |
|---|---|---|
| File size per file | 100 MB | 250 MB |
| Edit PDF file size | 60 MB | 150 MB |
| Batch PDF | 5 files / 250 MB | 50 files / 500 MB |
| Ads | Shown | None (AdSense `pauseAdRequests`) |
| Support | Email | Priority email ("Premium" in subject) |

Prices: **₹49 for 30 days** and **₹399 for 365 days**. One-time Razorpay Orders, no auto-renewal.
Passes stack (a new pass starts when the current one ends). A refund removes its pass.

Files are still processed on the device. The limits are enforced in the browser, so they
mark what Premium adds and protect memory. They are not a security boundary. Payments and
the Premium status are enforced on the server.

## Flow

1. Visitor signs in with Google (Firebase Auth popup, redirect fallback).
2. `POST /api/billing/order` with `{plan}`. The server checks the Firebase ID token, sets the
   price itself, creates a Razorpay Order, and stores it in `billing_orders`.
3. Razorpay Checkout opens with that `order_id`.
4. `POST /api/billing/verify`: the server checks
   `HMAC_SHA256(order_id|payment_id, KEY_SECRET)`, confirms the order belongs to the user,
   fetches the payment from Razorpay and checks the amount, currency and order. It captures
   the payment if it is only authorized, then adds the pass to `entitlements/{uid}`.
5. `POST /api/billing/webhook` does the same from Razorpay's side, so the pass is granted
   even if the browser closed after paying.
6. `GET /api/billing/me` returns the status. The browser caches it in `localStorage`
   (`ajn_premium`) to switch off ads and raise limits on the next visit.

Firestore collections (server only; client rules deny everything): `billing_orders`,
`entitlements`, `billing_payments`, `billing_events`.

## Webhook events handled

| Event | Action |
|---|---|
| `payment.captured` | Verify the payment, then grant the pass (idempotent per payment ID) |
| `order.paid` | Same as above; never grants twice |
| `payment.failed` | Mark the order failed, only if it is still `created` (late events never undo a paid order) |
| `refund.processed` | Remove the pass paid for by that payment |
| anything else | `200 ignored` |

- Signature: HMAC-SHA256 of the **raw** body with the webhook secret, compared with
  `X-Razorpay-Signature`. The body is never parsed before this check.
- Duplicates: `x-razorpay-event-id` is stored after successful processing.
- Errors return 500, so Razorpay retries (it retries for 24 hours, then disables the webhook).

## 1. Firebase (Google sign-in)

Use the **same** Firebase project the server already uses (`FIREBASE_PROJECT_ID`).

1. Firebase Console → Authentication → Sign-in method → enable **Google**.
2. Authentication → Settings → Authorized domains: add `ajnpdf21.vercel.app`, `www.ajnpdf.com`, `ajnpdf.com`.
3. Project settings → Your apps → add a **Web app** and copy its config into the `VITE_FIREBASE_*` variables.

## 2. Razorpay

1. Complete KYC and activate your account. Razorpay requires the Terms, Privacy, Refund
   and Contact pages to be live on the site first; they are in this build.
2. Start in **Test mode**: Account & Settings → API Keys → generate keys.
3. Account & Settings → Webhooks → Add:
   - URL: `https://YOUR-DOMAIN/api/billing/webhook`
   - Secret: a long random string (not your key secret)
   - Events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`
4. Test a payment with Razorpay's test cards or UPI. Then repeat steps 2–3 in **Live mode**.
   Live mode has its own keys, webhook and secret.

## 3. Vercel environment variables

| Variable | Where | Notes |
|---|---|---|
| `RAZORPAY_KEY_ID` | Server | `rzp_test_...` on Preview, `rzp_live_...` on Production |
| `RAZORPAY_KEY_SECRET` | Server | Never prefix with `VITE_` |
| `RAZORPAY_WEBHOOK_SECRET` | Server | Must match the webhook for that mode |
| `VITE_FIREBASE_API_KEY` | Public | From the Firebase web app config |
| `VITE_FIREBASE_AUTH_DOMAIN` | Public | Usually `PROJECT.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Public | Same as `FIREBASE_PROJECT_ID` |
| `VITE_FIREBASE_APP_ID` | Public | |

The existing `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` and
Upstash variables are also required. Redeploy after setting `VITE_*` values, because they are
built into the page.

## 4. Check after deploying

- `GET /api/billing/config` → `"enabled": true`.
- Pricing → sign in → buy a 30-day pass in Test mode → the Account page shows Premium and the payment.
- Razorpay Dashboard → Webhooks → the deliveries show 200.
- Refund the test payment → after `refund.processed`, the Account page shows it refunded and Premium ends.

## Tests

- `npm run test:billing`: 29 server checks (signatures, tampering, stacking, refunds, duplicates, event order).
- Browser checks for pricing, account, limits and ads: `qa/premium/e2e_premium.py` (in the QA workspace, not the repo).

## Decisions for you to confirm

- Refund window: **7 days, no questions asked** (written into the Refund Policy and FAQ). Change it if you want something different.
- Free batch limit lowered from 50 to **5 files** so that Bigger Batch is a real Premium benefit. Free single-file limits stay as they were (100 MB, Edit PDF 60 MB).
- GST: prices are shown as flat ₹49 / ₹399. If you are GST-registered, ask your accountant whether they should say "incl. GST".
