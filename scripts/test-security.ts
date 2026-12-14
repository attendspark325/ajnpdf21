import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import bcrypt from 'bcryptjs';

interface CheckResult {
  name: string;
  passed: boolean;
  detail: string;
}

const results: CheckResult[] = [];

async function runCheck(name: string, fn: () => Promise<string | void>) {
  try {
    const detail = (await fn()) || 'OK';
    results.push({ name, passed: true, detail });
    console.log(`  [PASS] ${name} — ${detail}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, passed: false, detail: msg });
    console.error(`  [FAIL] ${name} — ${msg}`);
  }
}

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Could not bind ephemeral port'));
        return;
      }
      const { port } = addr;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function waitForServer(baseUrl: string, timeoutMs = 15000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/admin/session`);
      if (res.status === 200) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for server at ${baseUrl}`);
}

function extractCookiePairs(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0]?.trim())
    .filter(Boolean)
    .join('; ');
}

function getSetCookies(res: Response): string[] {
  const headersObj = res.headers as unknown as { getSetCookie?: () => string[] };
  if (typeof headersObj.getSetCookie === 'function') {
    return headersObj.getSetCookie();
  }
  const single = res.headers.get('set-cookie');
  return single ? [single] : [];
}

async function walkFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await walkFiles(full)));
    } else {
      out.push(full);
    }
  }
  return out;
}

async function startTempServer(
  rootDir: string,
  envOverrides: Record<string, string>
): Promise<{
  baseUrl: string;
  getLogs: () => string;
  stop: () => Promise<void>;
}> {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const tsxBin = path.join(rootDir, 'node_modules', '.bin', 'tsx');
  const serverProc = spawn(tsxBin, ['server.ts'], {
    cwd: rootDir,
    env: {
      ...process.env,
      PORT: String(port),
      NODE_ENV: 'test',
      ADMIN_PATH_TOKEN: '',
      ADMIN_USERNAME: '',
      ADMIN_PASSWORD_HASH: '',
      SESSION_SECRET: '',
      FIREBASE_PROJECT_ID: '',
      FIREBASE_CLIENT_EMAIL: '',
      FIREBASE_PRIVATE_KEY: '',
      FIREBASE_SERVICE_ACCOUNT_JSON: '',
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
      VERCEL_DEPLOY_HOOK_URL: '',
      ...envOverrides,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let logs = '';
  serverProc.stdout.on('data', (chunk) => {
    logs += chunk.toString();
  });
  serverProc.stderr.on('data', (chunk) => {
    logs += chunk.toString();
  });

  await waitForServer(baseUrl);

  return {
    baseUrl,
    getLogs: () => logs,
    stop: async () => {
      serverProc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 200));
      if (serverProc.exitCode === null) {
        serverProc.kill('SIGKILL');
      }
    },
  };
}

async function main() {
  const rootDir = process.cwd();
  const distDir = path.join(rootDir, 'dist');

  // Strictly alphanumeric token (no special characters)
  const testToken = `portal${crypto.randomBytes(6).toString('hex')}`;
  const testUsername = 'qa_admin_user';
  const testPassword = `T3st!Pass-${crypto.randomBytes(8).toString('hex')}`;
  const testPasswordHash = await bcrypt.hash(testPassword, 10);
  const testSessionSecret = crypto.randomBytes(32).toString('hex');

  console.log('\n=== AJN PDF Security, Privacy & Regression Verification ===\n');

  // 1. Static build & bundle leak checks
  await runCheck('Admin manifest generated outside dist/', async () => {
    const manifestPath = path.join(rootDir, 'server', 'admin-manifest.json');
    const raw = await fs.readFile(manifestPath, 'utf-8');
    const manifest = JSON.parse(raw) as { js?: string; css?: string[] };
    const jsEntry = manifest.js || '';
    assert.ok(jsEntry.startsWith('/assets/admin-'), `Unexpected js entry: ${manifest.js}`);
    await fs.access(path.join(distDir, jsEntry.slice(1)));
    const cssList = Array.isArray(manifest.css) ? manifest.css : [];
    for (const cssPath of cssList) {
      assert.ok(cssPath.startsWith('/assets/admin-'), `Unexpected css entry: ${cssPath}`);
      await fs.access(path.join(distDir, cssPath.slice(1)));
    }
    return `${jsEntry}${cssList.length ? `, ${cssList.join(', ')}` : ''}`;
  });

  await runCheck('No admin HTML file prerendered inside dist/', async () => {
    const allDistFiles = await walkFiles(distDir);
    const adminHtml = allDistFiles.filter((f) => /admin.*\.html$/i.test(path.basename(f)));
    assert.equal(adminHtml.length, 0, `Found unexpected admin HTML files: ${adminHtml.join(', ')}`);
    return `${allDistFiles.length} dist files checked`;
  });

  await runCheck('sitemap.xml and robots.txt contain zero admin references', async () => {
    const sitemap = await fs.readFile(path.join(distDir, 'sitemap.xml'), 'utf-8');
    const robots = await fs.readFile(path.join(distDir, 'robots.txt'), 'utf-8');
    assert.ok(!/admin/i.test(sitemap), 'Found "admin" in sitemap.xml');
    assert.ok(!/admin/i.test(robots), 'Found "admin" in robots.txt');
    assert.ok(!sitemap.includes(testToken), 'Secret token appeared in sitemap.xml');
    assert.ok(!robots.includes(testToken), 'Secret token appeared in robots.txt');
    return 'Clean sitemap.xml & robots.txt';
  });

  await runCheck('Public & admin dist bundles contain zero env var names, config filenames, or secrets', async () => {
    const allDistFiles = await walkFiles(distDir);
    const codeFiles = allDistFiles.filter((f) => f.endsWith('.js') || f.endsWith('.html'));
    const globallyForbidden = [
      'ADMIN_PATH_TOKEN',
      'ADMIN_USERNAME',
      'ADMIN_PASSWORD_HASH',
      'SESSION_SECRET',
      'FIREBASE_PRIVATE_KEY',
      'FIREBASE_CLIENT_EMAIL',
      'FIREBASE_SERVICE_ACCOUNT_JSON',
      'UPSTASH_REDIS_REST_TOKEN',
      'VERCEL_DEPLOY_HOOK_URL',
      'firebase-applet-config.json',
      'src/data/blogPosts.ts',
      testToken,
      testPassword,
    ];
    for (const file of codeFiles) {
      const text = await fs.readFile(file, 'utf-8');
      for (const needle of globallyForbidden) {
        assert.ok(
          !text.includes(needle),
          `Found forbidden string "${needle}" in ${path.relative(rootDir, file)}`
        );
      }
      if (!path.basename(file).startsWith('admin-')) {
        assert.ok(
          !text.includes('/api/admin/'),
          `Found admin endpoint in public file ${path.relative(rootDir, file)}`
        );
      }
    }
    return `${codeFiles.length} HTML/JS dist files verified clean`;
  });

  // 2. Unconfigured server & non-alphanumeric token checks
  const unconfiguredSrv = await startTempServer(rootDir, {
    ADMIN_PATH_TOKEN: 'bad@token123',
  });
  try {
    await runCheck('Non-alphanumeric ADMIN_PATH_TOKEN is rejected with 404', async () => {
      const res = await fetch(`${unconfiguredSrv.baseUrl}/bad@token123`);
      assert.equal(res.status, 404);
      const html = await res.text();
      assert.ok(!html.includes('admin-root'), 'Invalid token leaked admin shell');
      return 'Non-alphanumeric token rejected (404)';
    });

    await runCheck('Missing auth config returns generic unavailable error without leaking env names', async () => {
      const sessRes = await fetch(`${unconfiguredSrv.baseUrl}/api/admin/session`);
      assert.equal(sessRes.status, 200);
      assert.equal(sessRes.headers.get('x-robots-tag'), 'noindex, nofollow');
      const sessText = await sessRes.text();
      const sessData = JSON.parse(sessText) as { authenticated: boolean; authConfigured: boolean };
      assert.equal(sessData.authenticated, false);
      assert.equal(sessData.authConfigured, false);
      assert.ok(!sessText.includes('SESSION_SECRET'));
      assert.ok(!sessText.includes('ADMIN_USERNAME'));
      assert.ok(!sessText.includes('ADMIN_PASSWORD_HASH'));
      assert.ok(!sessText.includes('firebase-applet-config'));

      const loginRes = await fetch(`${unconfiguredSrv.baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: unconfiguredSrv.baseUrl,
        },
        body: JSON.stringify({ username: 'a', password: 'b' }),
      });
      assert.equal(loginRes.status, 503);
      assert.equal(loginRes.headers.get('x-robots-tag'), 'noindex, nofollow');
      const loginJson = (await loginRes.json()) as { error?: string };
      assert.equal(loginJson.error, 'Sign-in is currently unavailable.');
      return 'Generic 503 "Sign-in is currently unavailable." with zero config leaks';
    });
  } finally {
    await unconfiguredSrv.stop();
  }

  // 3. Configured live HTTP server security tests
  const configuredSrv = await startTempServer(rootDir, {
    ADMIN_PATH_TOKEN: testToken,
    ADMIN_USERNAME: testUsername,
    ADMIN_PASSWORD_HASH: testPasswordHash,
    SESSION_SECRET: testSessionSecret,
  });

  try {
    const { baseUrl } = configuredSrv;

    await runCheck('Public routes return 200 with canonical www URLs', async () => {
      const homeRes = await fetch(`${baseUrl}/`);
      assert.equal(homeRes.status, 200);
      const homeHtml = await homeRes.text();
      assert.ok(homeHtml.includes('https://www.ajnpdf.com/'), 'Homepage missing canonical www');

      const mergeRes = await fetch(`${baseUrl}/merge-pdf`);
      assert.equal(mergeRes.status, 200);
      const mergeHtml = await mergeRes.text();
      assert.ok(mergeHtml.includes('https://www.ajnpdf.com/merge-pdf'));
      return 'GET / and GET /merge-pdf returned 200';
    });

    await runCheck('Unknown routes & /admin return HTTP 404 (not admin UI)', async () => {
      const badRes = await fetch(`${baseUrl}/this-page-does-not-exist-999`);
      assert.equal(badRes.status, 404);
      const badHtml = await badRes.text();
      assert.ok(!badHtml.includes('admin-root'), '404 leaked admin shell');

      const fakeAdminRes = await fetch(`${baseUrl}/admin`);
      assert.equal(fakeAdminRes.status, 404);
      const fakeAdminHtml = await fakeAdminRes.text();
      assert.ok(!fakeAdminHtml.includes('admin-root'), '/admin leaked admin shell');
      return '/admin and unknown path both returned 404';
    });

    await runCheck('Alphanumeric ADMIN_PATH_TOKEN returns 200 + strict noindex, nofollow headers & meta', async () => {
      const res = await fetch(`${baseUrl}/${testToken}`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
      assert.ok((res.headers.get('cache-control') || '').includes('no-store'));
      const html = await res.text();
      assert.ok(html.includes('<meta name="robots" content="noindex,nofollow" />'));
      assert.ok(html.includes('id="admin-root"'));
      return 'Admin shell served with X-Robots-Tag: noindex, nofollow and meta noindex,nofollow';
    });

    await runCheck('Legacy /api/admin/firebase-login endpoint is removed (404 + noindex)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/firebase-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: baseUrl },
        body: JSON.stringify({ idToken: 'fake' }),
      });
      assert.equal(res.status, 404);
      assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
      return '/api/admin/firebase-login returned 404 with noindex, nofollow';
    });

    await runCheck('All protected /api/admin/* endpoints reject unauthenticated requests (401 + noindex)', async () => {
      const endpoints = [
        '/api/admin/overview',
        '/api/admin/analytics',
        '/api/admin/pages',
        '/api/admin/tools',
        '/api/admin/posts',
        '/api/admin/settings',
      ];
      for (const ep of endpoints) {
        const res = await fetch(`${baseUrl}${ep}`);
        assert.equal(res.status, 401, `${ep} returned ${res.status} instead of 401`);
        assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
      }
      const deployUnauth = await fetch(`${baseUrl}/api/admin/deploy`, {
        method: 'POST',
        headers: { Origin: baseUrl },
      });
      assert.equal(deployUnauth.status, 401);
      assert.equal(deployUnauth.headers.get('x-robots-tag'), 'noindex, nofollow');
      return `${endpoints.length + 1} endpoints returned 401 with X-Robots-Tag: noindex, nofollow`;
    });

    await runCheck('POST /api/admin/login rejects missing CSRF (403)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseUrl,
        },
        body: JSON.stringify({ username: testUsername, password: testPassword }),
      });
      assert.equal(res.status, 403);
      return 'Missing CSRF returned 403';
    });

    const getPreCsrf = async () => {
      const res = await fetch(`${baseUrl}/api/admin/session`);
      assert.equal(res.status, 200);
      const data = (await res.json()) as { csrfToken: string; authenticated: boolean };
      assert.equal(data.authenticated, false);
      assert.ok(data.csrfToken);
      return {
        csrfToken: data.csrfToken,
        cookieHeader: extractCookiePairs(getSetCookies(res)),
      };
    };

    await runCheck('Wrong password returns generic 401 without disclosing account details', async () => {
      const pre = await getPreCsrf();
      const res = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseUrl,
          Cookie: pre.cookieHeader,
          'X-CSRF-Token': pre.csrfToken,
          'X-Forwarded-For': '198.51.100.10',
        },
        body: JSON.stringify({ username: testUsername, password: 'wrong-password-123' }),
      });
      assert.equal(res.status, 401);
      const body = (await res.json()) as { error?: string };
      assert.equal(body.error, 'Invalid credentials.');
      return 'Returned 401 "Invalid credentials."';
    });

    let sessionCookie = '';
    let sessionCsrf = '';

    await runCheck('Valid login sets HttpOnly + SameSite=Strict + 2h cookie & session CSRF', async () => {
      const pre = await getPreCsrf();
      const res = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseUrl,
          Cookie: pre.cookieHeader,
          'X-CSRF-Token': pre.csrfToken,
          'X-Forwarded-For': '198.51.100.11',
        },
        body: JSON.stringify({ username: testUsername, password: testPassword }),
      });
      assert.equal(res.status, 200);
      const setCookies = getSetCookies(res);
      const authCookie = setCookies.find((c) => c.startsWith('ajn_admin_sid='));
      assert.ok(authCookie, 'Missing ajn_admin_sid Set-Cookie');
      assert.ok(/HttpOnly/i.test(authCookie), 'Missing HttpOnly flag');
      assert.ok(/SameSite=Strict/i.test(authCookie), 'Missing SameSite=Strict flag');
      assert.ok(/Max-Age=7200/i.test(authCookie), 'Missing 2-hour Max-Age=7200');
      const data = (await res.json()) as { authenticated: boolean; csrfToken: string; username: string };
      assert.equal(data.authenticated, true);
      assert.equal(data.username, testUsername);
      assert.ok(data.csrfToken);
      sessionCookie = authCookie.split(';')[0];
      sessionCsrf = data.csrfToken;
      return 'HttpOnly, SameSite=Strict, Max-Age=7200 verified';
    });

    await runCheck('Authenticated admin endpoints succeed without leaking env var names', async () => {
      for (const ep of [
        '/api/admin/overview',
        '/api/admin/analytics',
        '/api/admin/pages',
        '/api/admin/tools',
        '/api/admin/posts',
        '/api/admin/settings',
      ]) {
        const res = await fetch(`${baseUrl}${ep}`, { headers: { Cookie: sessionCookie } });
        assert.equal(res.status, 200, `${ep} returned ${res.status}`);
        assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
        const txt = await res.text();
        assert.ok(!txt.includes('ADMIN_PATH_TOKEN'), `${ep} leaked ADMIN_PATH_TOKEN`);
        assert.ok(!txt.includes('SESSION_SECRET'), `${ep} leaked SESSION_SECRET`);
        assert.ok(!txt.includes('firebase-applet-config'), `${ep} leaked firebase-applet-config`);
      }
      return 'All 6 authenticated endpoints returned 200 with zero config leaks';
    });

    await runCheck('Authenticated mutations without CSRF token are rejected (403)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseUrl,
          Cookie: sessionCookie,
        },
        body: JSON.stringify({ summary: 'Unauthorized CSRF Test' }),
      });
      assert.equal(res.status, 403);
      return 'POST /api/admin/deploy without X-CSRF-Token returned 403';
    });

    await runCheck('Authenticated deploy hook with CSRF returns generic unconfigured status (200)', async () => {
      const res = await fetch(`${baseUrl}/api/admin/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: baseUrl,
          Cookie: sessionCookie,
          'X-CSRF-Token': sessionCsrf,
        },
        body: JSON.stringify({ summary: 'Security verification test' }),
      });
      assert.equal(res.status, 200);
      const data = (await res.json()) as { deploy?: { triggered?: boolean; message?: string } };
      assert.equal(data.deploy?.triggered, false);
      assert.ok(!(data.deploy?.message || '').includes('VERCEL_DEPLOY_HOOK_URL'));
      return 'Deploy hook endpoint verified without env var leak';
    });

    await runCheck('Logout revokes session server-side so replayed cookie returns 401', async () => {
      const logoutRes = await fetch(`${baseUrl}/api/admin/logout`, {
        method: 'POST',
        headers: {
          Origin: baseUrl,
          Cookie: sessionCookie,
          'X-CSRF-Token': sessionCsrf,
        },
      });
      assert.equal(logoutRes.status, 200);

      const replayRes = await fetch(`${baseUrl}/api/admin/overview`, {
        headers: { Cookie: sessionCookie },
      });
      assert.equal(replayRes.status, 401);
      return 'Replayed post-logout session cookie rejected with 401';
    });

    await runCheck('Brute-force rate limiting triggers HTTP 429 after 5 failed attempts with generic message', async () => {
      const pre = await getPreCsrf();
      let got429 = false;
      let retryAfter = '';
      for (let i = 1; i <= 6; i++) {
        const res = await fetch(`${baseUrl}/api/admin/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: baseUrl,
            Cookie: pre.cookieHeader,
            'X-CSRF-Token': pre.csrfToken,
            'X-Forwarded-For': '198.51.100.77',
          },
          body: JSON.stringify({ username: testUsername, password: `bad-attempt-${i}` }),
        });
        if (res.status === 429) {
          got429 = true;
          retryAfter = res.headers.get('retry-after') || '';
          const body = (await res.json()) as { error?: string };
          assert.equal(body.error, 'Too many attempts. Please try again later.');
          break;
        }
        assert.equal(res.status, 401, `Attempt ${i} expected 401 or 429, got ${res.status}`);
      }
      assert.ok(got429, 'Expected 429 lockout after 5 failed login attempts');
      return `Lockout triggered with HTTP 429 (Retry-After: ${retryAfter}s)`;
    });

    await runCheck('POST /api/track validates allowlists, rejects admin/invalid data, ignores bots', async () => {
      const okPage = await fetch(`${baseUrl}/api/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ type: 'pageview', path: '/merge-pdf' }),
      });
      assert.equal(okPage.status, 202);

      const badAdminTrack = await fetch(`${baseUrl}/api/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0' },
        body: JSON.stringify({ type: 'pageview', path: `/${testToken}` }),
      });
      assert.equal(badAdminTrack.status, 400);

      const botRes = await fetch(`${baseUrl}/api/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' },
        body: JSON.stringify({ type: 'pageview', path: '/' }),
      });
      assert.equal(botRes.status, 204);

      return 'Valid events 202, invalid/admin rejected 400, bot ignored 204';
    });
  } finally {
    await configuredSrv.stop();
  }

  const failed = results.filter((r) => !r.passed);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} security checks passed.\n`);
  if (failed.length > 0) {
    const logs = configuredSrv.getLogs();
    if (logs.trim()) {
      console.error('Server logs:\n', logs);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Security verification suite crashed:', err);
  process.exit(1);
});
