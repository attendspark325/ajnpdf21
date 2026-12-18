import { getBillingDeps } from '../../server/billingStore.js';
import { handleBillingRoute } from '../../server/billingHttp.js';
import { sendUnifiedResponse, toUnifiedRequest, type VercelLikeRequest, type VercelLikeResponse } from '../../server/vercelAdapter.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  const unifiedReq = await toUnifiedRequest(req);
  const raw = req.query?.action;
  const action = Array.isArray(raw) ? raw[0] : raw || '';
  sendUnifiedResponse(res, await handleBillingRoute(getBillingDeps(), action, unifiedReq));
}
