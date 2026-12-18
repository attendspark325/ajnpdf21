import dotenv from 'dotenv';
dotenv.config({ override: process.env.VITE_DEV === 'true', quiet: true });
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  handleAdminAnalytics,
  handleAdminDeployHook,
  handleAdminLogin,
  handleAdminLogout,
  handleAdminOverview,
  handleAdminPages,
  handleAdminPostItem,
  handleAdminPostsCollection,
  handleAdminSession,
  handleAdminSettings,
  handleAdminTools,
  handleGate,
  handleTrack,
  type UnifiedRequest,
  type UnifiedResponse,
} from './server/handlers.js';
import { isMatchingAdminPath } from './server/adminShell.js';
import { getBillingDeps } from './server/billingStore.js';
import { handleBillingRoute, handleBillingWebhook } from './server/billingHttp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname;
const DIST_DIR = path.resolve(__dirname, 'dist');
const IS_VITE_DEV = process.env.VITE_DEV === 'true';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Disable x-powered-by header
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Razorpay webhook needs the raw bytes for its signature, so it is registered before the JSON parser.
app.post('/api/billing/webhook', express.raw({ type: '*/*', limit: '256kb' }), (req, res, next) => {
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
  handleBillingWebhook(getBillingDeps(), 'POST', raw, req.headers)
    .then((unified) => sendExpressUnifiedRes(res, unified))
    .catch(next);
});

// Parse JSON and text/plain bodies (navigator.sendBeacon may send text/plain or application/json)
app.use(express.json({ limit: '512kb' }));
app.use(express.text({ type: 'text/plain', limit: '64kb' }));

function toExpressUnifiedReq(req: express.Request): UnifiedRequest {
  return {
    method: req.method.toUpperCase(),
    url: req.originalUrl,
    path: req.path,
    headers: req.headers,
    query: req.query as Record<string, string | string[] | undefined>,
    body: req.body,
    remoteAddress: req.ip || req.socket?.remoteAddress,
  };
}

function sendExpressUnifiedRes(res: express.Response, unified: UnifiedResponse): void {
  for (const [key, value] of Object.entries(unified.headers)) {
    res.setHeader(key, value);
  }
  res.status(unified.status);
  if (unified.html !== undefined) {
    res.send(unified.html);
    return;
  }
  if (unified.status === 204 || unified.body === null || unified.body === undefined) {
    res.end();
    return;
  }
  res.json(unified.body);
}

// Health check endpoint for Cloud Run and container probes
app.get(['/_health', '/healthz', '/health'], (_req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Canonical apex-to-www 301 redirect
app.use((req, res, next) => {
  const host = (req.headers.host || '').toLowerCase().split(':')[0];
  if (host === 'ajnpdf.com') {
    return res.redirect(301, `https://www.ajnpdf.com${req.originalUrl}`);
  }
  next();
});

function asyncRoute(
  fn: (req: express.Request, res: express.Response) => Promise<void>
): express.RequestHandler {
  return (req, res, next) => {
    fn(req, res).catch((err) => {
      console.error('[AJN PDF] API route error:', err);
      if (res.headersSent) {
        next(err);
        return;
      }
      res
        .status(500)
        .set('X-Robots-Tag', 'noindex, nofollow')
        .set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
        .json({ error: 'Internal server error.' });
    });
  };
}

// --- Server-Side Analytics & Private Admin API Endpoints ---
app.all('/api/billing/:action', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleBillingRoute(getBillingDeps(), String(req.params.action || ''), toExpressUnifiedReq(req)));
}));
app.all('/api/track', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleTrack(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/session', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminSession(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/login', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminLogin(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/logout', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminLogout(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/deploy', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminDeployHook(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/overview', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminOverview(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/analytics', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminAnalytics(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/pages', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminPages(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/tools', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminTools(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/posts', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminPostsCollection(toExpressUnifiedReq(req)));
}));
app.all('/api/admin/posts/:id', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminPostItem(toExpressUnifiedReq(req), req.params.id));
}));
app.all('/api/admin/settings', asyncRoute(async (req, res) => {
  sendExpressUnifiedRes(res, await handleAdminSettings(toExpressUnifiedReq(req)));
}));

async function startServer() {
  if (IS_VITE_DEV) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    // Serve secret admin gate in dev BEFORE SPA fallback
    app.use(async (req, res, next) => {
      if ((req.method === 'GET' || req.method === 'HEAD') && isMatchingAdminPath(req.path)) {
        const gated = await handleGate(toExpressUnifiedReq(req), ROOT_DIR, true);
        if (gated.html !== undefined) {
          gated.html = await vite.transformIndexHtml(req.originalUrl, gated.html);
        }
        sendExpressUnifiedRes(res, gated);
        return;
      }
      next();
    });

    app.use(vite.middlewares);

    // Public SPA fallback in dev
    app.use(async (req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        return next();
      }
      try {
        const templatePath = path.resolve(ROOT_DIR, 'index.html');
        const template = fs.readFileSync(templatePath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    // Static assets with 1-year immutable caching
    app.use(
      '/assets',
      express.static(path.join(DIST_DIR, 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );

    // Serve other static files (ads.txt, robots.txt, sitemap.xml, images, etc.)
    app.use(
      express.static(DIST_DIR, {
        maxAge: 0,
        redirect: false,
        setHeaders(res, filePath) {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith('.json') ||
            filePath.endsWith('.xml') ||
            filePath.endsWith('.txt')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          }
        },
      })
    );

    // Clean URL router for prerendered SSG HTML files
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return next();
      }

      const cleanPath = req.path.replace(/^\//, '').replace(/\/$/, '');
      if (!cleanPath) {
        return next();
      }

      const candidateDirIndex = path.resolve(DIST_DIR, cleanPath, 'index.html');
      const candidateFileHtml = path.resolve(DIST_DIR, `${cleanPath}.html`);
      const safePrefix = DIST_DIR + path.sep;

      if (candidateDirIndex.startsWith(safePrefix) && fs.existsSync(candidateDirIndex)) {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        return res.sendFile(candidateDirIndex);
      }

      if (candidateFileHtml.startsWith(safePrefix) && fs.existsSync(candidateFileHtml)) {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        return res.sendFile(candidateFileHtml);
      }

      next();
    });

    // Secret Admin Gate + 404 handler (matches ADMIN_PATH_TOKEN on server; returns 404 for all unknown public URLs)
    app.use(async (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res
          .status(404)
          .set('X-Robots-Tag', 'noindex, nofollow')
          .set('Cache-Control', 'no-store, no-cache, must-revalidate, private')
          .json({ error: 'Not found.' });
      }
      const gated = await handleGate(toExpressUnifiedReq(req), ROOT_DIR, false);
      sendExpressUnifiedRes(res, gated);
    });
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`[AJN PDF] Server listening on http://${HOST}:${PORT}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && PORT !== 3000) {
      console.warn(`[AJN PDF] Port ${PORT} already in use, falling back to port 3000...`);
      app.listen(3000, HOST, () => {
        console.log(`[AJN PDF] Server listening on http://${HOST}:3000`);
      });
    } else {
      console.error('[AJN PDF] Server error:', err);
      process.exit(1);
    }
  });

  const handleShutdown = (signal: string) => {
    console.log(`[AJN PDF] Received ${signal}, closing server gracefully...`);
    server.closeAllConnections?.();
    server.close(() => {
      console.log('[AJN PDF] HTTP server closed.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('[AJN PDF] Forced shutdown after timeout.');
      process.exit(1);
    }, 10000).unref();
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('[AJN PDF] Failed to start server:', err);
  process.exit(1);
});
