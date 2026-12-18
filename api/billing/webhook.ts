import type { IncomingMessage } from 'node:http';
import { getBillingDeps } from '../../server/billingStore.js';
import { handleBillingWebhook } from '../../server/billingHttp.js';
import { sendUnifiedResponse, type VercelLikeResponse } from '../../server/vercelAdapter.js';

/**
 * Razorpay webhook. The signature covers the exact bytes Razorpay sent, so the
 * body is read straight from the stream; req.body (parsed JSON) is never used.
 */
function readRaw(req: IncomingMessage, limit = 256 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export default async function handler(req: IncomingMessage, res: VercelLikeResponse) {
  let raw = '';
  try {
    raw = await readRaw(req);
  } catch {
    res.statusCode = 413;
    res.end();
    return;
  }
  sendUnifiedResponse(res, await handleBillingWebhook(getBillingDeps(), (req.method || 'GET').toUpperCase(), raw, req.headers));
}
