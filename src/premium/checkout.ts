/**
 * Razorpay Checkout. The order is created on our server (the price comes from
 * the server, never from the page). After payment the server checks the
 * signature and the payment with Razorpay before granting Premium; the webhook
 * grants it too if this page is closed before that check finishes.
 */
const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', handler: (response: { error?: { description?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadCheckoutScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error('Could not load the payment window. Check your connection and try again.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export interface CreatedOrder {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  description: string;
  email: string;
}

export type CheckoutOutcome =
  | { status: 'paid'; response: RazorpayResponse }
  | { status: 'dismissed' }
  | { status: 'failed'; message: string };

export async function openCheckout(order: CreatedOrder, name: string | null): Promise<CheckoutOutcome> {
  await loadCheckoutScript();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error('The payment window did not load. Please try again.');
  return new Promise<CheckoutOutcome>((resolve) => {
    let failure: string | null = null;
    const rzp = new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: 'AJN PDF',
      description: order.description,
      prefill: { email: order.email, name: name ?? undefined },
      theme: { color: '#DC2626' },
      handler: (response: RazorpayResponse) => resolve({ status: 'paid', response }),
      modal: {
        ondismiss: () => resolve(failure ? { status: 'failed', message: failure } : { status: 'dismissed' }),
      },
    });
    // Razorpay lets the customer retry inside the window, so a failure is only
    // reported when they close it.
    rzp.on('payment.failed', (response) => {
      failure = response.error?.description || 'The payment failed. No money was taken for a failed payment.';
    });
    rzp.open();
  });
}
