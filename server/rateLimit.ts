import { getUpstashRedisConfig, isProductionRuntime } from './env.js';
import { sha256Hex } from './crypto.js';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  backend: 'upstash-redis' | 'memory-fallback';
}

interface MemoryBucket {
  attempts: number;
  windowStart: number;
  lockedUntil: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

const TRACK_MAX_REQUESTS = 90;
const TRACK_WINDOW_MS = 60 * 1000; // 1 minute

async function upstashPipeline(commands: Array<Array<string | number>>): Promise<Array<{ result: unknown }> | null> {
  const cfg = getUpstashRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
    });
    if (!res.ok) return null;
    return (await res.json()) as Array<{ result: unknown }>;
  } catch {
    return null;
  }
}

export function hashClientKey(scope: 'login' | 'track', rawIdentifier: string): string {
  // Hash client IP with a fixed scope tag so raw IP addresses are NEVER stored anywhere
  return sha256Hex(`ajn_rl:${scope}:${rawIdentifier || 'unknown'}`);
}

export async function checkLoginRateLimit(rawIdentifier: string): Promise<RateLimitResult> {
  const keyHash = hashClientKey('login', rawIdentifier);
  const now = Date.now();

  if (getUpstashRedisConfig()) {
    const lockKey = `ajn:lock:${keyHash}`;
    const countKey = `ajn:att:${keyHash}`;
    const res = await upstashPipeline([
      ['TTL', lockKey],
      ['GET', countKey],
      ['TTL', countKey],
    ]);
    if (res) {
      const lockTtl = Number(res[0]?.result ?? -2);
      if (lockTtl > 0) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: lockTtl,
          backend: 'upstash-redis',
        };
      }
      const attempts = Number(res[1]?.result ?? 0);
      const countTtl = Number(res[2]?.result ?? -2);
      if (attempts >= LOGIN_MAX_ATTEMPTS) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: countTtl > 0 ? countTtl : Math.ceil(LOGIN_LOCKOUT_MS / 1000),
          backend: 'upstash-redis',
        };
      }
      return {
        allowed: true,
        remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - attempts),
        retryAfterSeconds: 0,
        backend: 'upstash-redis',
      };
    }
  }

  const bucket = memoryBuckets.get(keyHash);
  if (bucket) {
    if (bucket.lockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.lockedUntil - now) / 1000)),
        backend: 'memory-fallback',
      };
    }
    if (now - bucket.windowStart >= LOGIN_WINDOW_MS) {
      memoryBuckets.delete(keyHash);
    } else if (bucket.attempts >= LOGIN_MAX_ATTEMPTS) {
      bucket.lockedUntil = now + LOGIN_LOCKOUT_MS;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(LOGIN_LOCKOUT_MS / 1000),
        backend: 'memory-fallback',
      };
    } else {
      return {
        allowed: true,
        remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - bucket.attempts),
        retryAfterSeconds: 0,
        backend: 'memory-fallback',
      };
    }
  }

  if (isProductionRuntime()) {
    console.warn(
      '[AJN Security] Login rate limiter is using in-memory fallback. Configure Upstash Redis credentials for durable serverless lockouts.'
    );
  }

  return {
    allowed: true,
    remaining: LOGIN_MAX_ATTEMPTS,
    retryAfterSeconds: 0,
    backend: 'memory-fallback',
  };
}

export async function recordFailedLoginAttempt(rawIdentifier: string): Promise<RateLimitResult> {
  const keyHash = hashClientKey('login', rawIdentifier);
  const now = Date.now();
  const windowSec = Math.ceil(LOGIN_WINDOW_MS / 1000);
  const lockoutSec = Math.ceil(LOGIN_LOCKOUT_MS / 1000);

  if (getUpstashRedisConfig()) {
    const countKey = `ajn:att:${keyHash}`;
    const lockKey = `ajn:lock:${keyHash}`;
    const res = await upstashPipeline([['INCR', countKey]]);
    if (res) {
      const attempts = Number(res[0]?.result ?? 1);
      if (attempts === 1) {
        await upstashPipeline([['EXPIRE', countKey, windowSec]]);
      }
      if (attempts >= LOGIN_MAX_ATTEMPTS) {
        await upstashPipeline([['SETEX', lockKey, lockoutSec, '1']]);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: lockoutSec,
          backend: 'upstash-redis',
        };
      }
      return {
        allowed: true,
        remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - attempts),
        retryAfterSeconds: 0,
        backend: 'upstash-redis',
      };
    }
  }

  const current = memoryBuckets.get(keyHash);
  const withinWindow = current ? now - current.windowStart < LOGIN_WINDOW_MS : false;
  const nextAttempts = withinWindow && current ? current.attempts + 1 : 1;
  const lockedUntil = nextAttempts >= LOGIN_MAX_ATTEMPTS ? now + LOGIN_LOCKOUT_MS : 0;

  memoryBuckets.set(keyHash, {
    attempts: nextAttempts,
    windowStart: withinWindow && current ? current.windowStart : now,
    lockedUntil,
  });

  return {
    allowed: nextAttempts < LOGIN_MAX_ATTEMPTS,
    remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - nextAttempts),
    retryAfterSeconds: lockedUntil ? lockoutSec : 0,
    backend: 'memory-fallback',
  };
}

export async function clearLoginRateLimit(rawIdentifier: string): Promise<void> {
  const keyHash = hashClientKey('login', rawIdentifier);

  if (getUpstashRedisConfig()) {
    await upstashPipeline([
      ['DEL', `ajn:att:${keyHash}`],
      ['DEL', `ajn:lock:${keyHash}`],
    ]);
    return;
  }

  memoryBuckets.delete(keyHash);
}

export async function checkTrackRateLimit(rawIdentifier: string): Promise<RateLimitResult> {
  const keyHash = hashClientKey('track', rawIdentifier);
  const now = Date.now();
  const windowSec = Math.ceil(TRACK_WINDOW_MS / 1000);

  if (getUpstashRedisConfig()) {
    const key = `ajn:trk:${keyHash}`;
    const res = await upstashPipeline([['INCR', key]]);
    if (res) {
      const count = Number(res[0]?.result ?? 1);
      if (count === 1) {
        await upstashPipeline([['EXPIRE', key, windowSec]]);
      }
      return {
        allowed: count <= TRACK_MAX_REQUESTS,
        remaining: Math.max(0, TRACK_MAX_REQUESTS - count),
        retryAfterSeconds: count > TRACK_MAX_REQUESTS ? windowSec : 0,
        backend: 'upstash-redis',
      };
    }
  }

  const existing = memoryBuckets.get(keyHash);
  if (!existing || now - existing.windowStart >= TRACK_WINDOW_MS) {
    memoryBuckets.set(keyHash, { attempts: 1, windowStart: now, lockedUntil: 0 });
    return {
      allowed: true,
      remaining: TRACK_MAX_REQUESTS - 1,
      retryAfterSeconds: 0,
      backend: 'memory-fallback',
    };
  }
  existing.attempts += 1;
  return {
    allowed: existing.attempts <= TRACK_MAX_REQUESTS,
    remaining: Math.max(0, TRACK_MAX_REQUESTS - existing.attempts),
    retryAfterSeconds: existing.attempts > TRACK_MAX_REQUESTS ? windowSec : 0,
    backend: 'memory-fallback',
  };
}
