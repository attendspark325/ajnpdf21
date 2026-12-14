export interface FirebaseAdminEnvConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  databaseId: string;
}

export interface ServerConfigStatus {
  adminPathConfigured: boolean;
  adminCredentialsConfigured: boolean;
  sessionSecretConfigured: boolean;
  firebaseConfigured: boolean;
  redisConfigured: boolean;
  deployHookConfigured: boolean;
  analyticsFlagEnabled: boolean;
  isProduction: boolean;
  rateLimiterBackend: 'upstash-redis' | 'memory-fallback';
  sessionStoreBackend: 'upstash-redis' | 'signed-stateless-cookie';
}

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$.{53}$/;
const ALPHANUMERIC_TOKEN_PATTERN = /^[A-Za-z0-9]+$/;

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.VERCEL_ENV === 'production';
}

export function getAdminPathToken(): string | null {
  const token = (process.env.ADMIN_PATH_TOKEN || '').trim().replace(/^\/+|\/+$/g, '');
  if (!token || token.length < 4 || token.length > 128) {
    return null;
  }
  // Strictly alphanumeric only — no special characters, slashes, or whitespace
  if (!ALPHANUMERIC_TOKEN_PATTERN.test(token)) {
    return null;
  }
  return token;
}

export function getAdminCredentials(): { username: string; passwordHash: string } | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  if (!username || !passwordHash) {
    return null;
  }
  if (!BCRYPT_HASH_PATTERN.test(passwordHash)) {
    return null;
  }
  return { username, passwordHash };
}

export function getSessionSecret(): string | null {
  const configured = (process.env.SESSION_SECRET || '').trim();
  if (configured.length < 32) {
    return null;
  }
  return configured;
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(getAdminCredentials() && getSessionSecret());
}

export function logMissingAdminAuthConfig(): void {
  const missing: string[] = [];
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  const sessionSecret = (process.env.SESSION_SECRET || '').trim();

  if (!username) {
    missing.push('ADMIN_USERNAME (missing)');
  }
  if (!passwordHash) {
    missing.push('ADMIN_PASSWORD_HASH (missing)');
  } else if (!BCRYPT_HASH_PATTERN.test(passwordHash)) {
    missing.push('ADMIN_PASSWORD_HASH (must be a valid bcrypt hash)');
  }
  if (!sessionSecret) {
    missing.push('SESSION_SECRET (missing)');
  } else if (sessionSecret.length < 32) {
    missing.push('SESSION_SECRET (must be at least 32 characters)');
  }

  if (missing.length > 0) {
    console.error(`[AJN Admin] Authentication unavailable — invalid/missing server env: ${missing.join(', ')}`);
  }
}

function normalizePrivateKey(raw: string): string {
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  return trimmed.replace(/\\n/g, '\n');
}

export function getFirebaseAdminEnvConfig(): FirebaseAdminEnvConfig | null {
  const databaseId = (process.env.FIREBASE_DATABASE_ID || '').trim() || '(default)';

  const rawServiceAccountJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawServiceAccountJson) {
    try {
      const parsed = JSON.parse(rawServiceAccountJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      const projectId = (process.env.FIREBASE_PROJECT_ID || parsed.project_id || '').trim();
      const clientEmail = (parsed.client_email || '').trim();
      const privateKey = parsed.private_key ? normalizePrivateKey(parsed.private_key) : '';
      if (projectId && clientEmail && privateKey.includes('BEGIN PRIVATE KEY')) {
        return { projectId, clientEmail, privateKey, databaseId };
      }
    } catch {
      console.error('[AJN Firestore] Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON.');
    }
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const rawPrivateKey = (process.env.FIREBASE_PRIVATE_KEY || '').trim();
  const privateKey = rawPrivateKey ? normalizePrivateKey(rawPrivateKey) : '';

  if (!projectId || !clientEmail || !privateKey || !privateKey.includes('BEGIN PRIVATE KEY')) {
    return null;
  }

  return {
    projectId,
    clientEmail,
    privateKey,
    databaseId,
  };
}

export function getUpstashRedisConfig(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) {
    return null;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    return { url: parsed.origin, token };
  } catch {
    return null;
  }
}

export function getVercelDeployHookUrl(): string | null {
  const raw = (process.env.VERCEL_DEPLOY_HOOK_URL || '').trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'api.vercel.com') {
      return null;
    }
    if (!parsed.pathname.startsWith('/v1/integrations/deploy/')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getServerConfigStatus(): ServerConfigStatus {
  const redisConfigured = Boolean(getUpstashRedisConfig());
  const firebaseConfigured = Boolean(getFirebaseAdminEnvConfig());

  return {
    adminPathConfigured: Boolean(getAdminPathToken()),
    adminCredentialsConfigured: Boolean(getAdminCredentials()),
    sessionSecretConfigured: Boolean(getSessionSecret()),
    firebaseConfigured,
    redisConfigured,
    deployHookConfigured: Boolean(getVercelDeployHookUrl()),
    analyticsFlagEnabled: process.env.VITE_ANALYTICS_ENABLED === 'true',
    isProduction: isProductionRuntime(),
    rateLimiterBackend: redisConfigured ? 'upstash-redis' : 'memory-fallback',
    sessionStoreBackend: redisConfigured ? 'upstash-redis' : 'signed-stateless-cookie',
  };
}
