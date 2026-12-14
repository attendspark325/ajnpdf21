import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

// Precomputed dummy bcrypt hash (cost 10) used so timing stays uniform even when username is unknown
const DUMMY_BCRYPT_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8uY1kL7zW6f9s2aA9s6S9G9k9j9k9u';
const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$.{53}$/;

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function safeEqualStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function randomTokenHex(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function signHmacPayload(payload: object, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `v1.${encoded}.${sig}`;
}

export function verifyHmacPayload<T>(token: string, secret: string): T | null {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') {
    return null;
  }
  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return null;
  }
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!safeEqualStrings(providedSig, expectedSig)) {
    return null;
  }
  try {
    const json = Buffer.from(encoded, 'base64url').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export async function verifyPasswordHash(plaintext: string, storedHash: string): Promise<boolean> {
  if (!plaintext || !storedHash || !BCRYPT_HASH_PATTERN.test(storedHash)) {
    await bcrypt.compare(plaintext || 'invalid', DUMMY_BCRYPT_HASH);
    return false;
  }

  try {
    return await bcrypt.compare(plaintext, storedHash);
  } catch {
    return false;
  }
}

export async function verifyAdminCredentials(
  providedUsername: string,
  providedPassword: string,
  expectedUsername: string,
  expectedPasswordHash: string
): Promise<boolean> {
  const userMatches = safeEqualStrings(providedUsername, expectedUsername);
  const passwordMatches = await verifyPasswordHash(providedPassword, expectedPasswordHash);
  return userMatches && passwordMatches;
}
