import { handleGate } from '../server/handlers.js';
import {
  sendUnifiedResponse,
  toUnifiedRequest,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../server/vercelAdapter.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  const unifiedReq = await toUnifiedRequest(req);
  const unifiedRes = await handleGate(unifiedReq, process.cwd());
  sendUnifiedResponse(res, unifiedRes);
}
