import {
  ADMIN_NOINDEX_HEADERS,
  handleAdminLogin,
  handleAdminSession,
  handleAdminLogout,
  handleAdminDeployHook,
  handleAdminOverview,
  handleAdminAnalytics,
  handleAdminPages,
  handleAdminTools,
  handleAdminPostsCollection,
  handleAdminPostItem,
  handleAdminSettings,
} from '../../server/handlers.js';
import {
  sendUnifiedResponse,
  toUnifiedRequest,
  type VercelLikeRequest,
  type VercelLikeResponse,
} from '../../server/vercelAdapter.js';

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  const unifiedReq = await toUnifiedRequest(req);
  const rawSlug = req.query?.slug;
  const segments = Array.isArray(rawSlug) ? rawSlug : rawSlug ? [rawSlug] : [];
  const route = segments[0] || 'overview';

  let unifiedRes;
  switch (route) {
    case 'login':
      unifiedRes = await handleAdminLogin(unifiedReq);
      break;
    case 'session':
      unifiedRes = await handleAdminSession(unifiedReq);
      break;
    case 'logout':
      unifiedRes = await handleAdminLogout(unifiedReq);
      break;
    case 'deploy':
      unifiedRes = await handleAdminDeployHook(unifiedReq);
      break;
    case 'overview':
      unifiedRes = await handleAdminOverview(unifiedReq);
      break;
    case 'analytics':
      unifiedRes = await handleAdminAnalytics(unifiedReq);
      break;
    case 'pages':
      unifiedRes = await handleAdminPages(unifiedReq);
      break;
    case 'tools':
      unifiedRes = await handleAdminTools(unifiedReq);
      break;
    case 'posts':
      if (segments.length > 1 && segments[1]) {
        unifiedRes = await handleAdminPostItem(unifiedReq, segments[1]);
      } else {
        unifiedRes = await handleAdminPostsCollection(unifiedReq);
      }
      break;
    case 'settings':
      unifiedRes = await handleAdminSettings(unifiedReq);
      break;
    default:
      unifiedRes = {
        status: 404,
        headers: {
          ...ADMIN_NOINDEX_HEADERS,
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: { error: 'Not found.' },
      };
      break;
  }

  sendUnifiedResponse(res, unifiedRes);
}
