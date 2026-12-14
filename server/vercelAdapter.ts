import type { IncomingMessage, ServerResponse } from 'node:http';
import type { UnifiedRequest, UnifiedResponse } from './handlers.js';

export interface VercelLikeRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (data: unknown) => void;
  send?: (data: string) => void;
}

export async function readRawBodyIfNeeded(req: VercelLikeRequest): Promise<unknown> {
  if (req.body !== undefined) {
    return req.body;
  }
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return undefined;
  }
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    const MAX_BODY_BYTES = 512 * 1024; // 512 KB cap
    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes <= MAX_BODY_BYTES) {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve(undefined);
        return;
      }
      resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', () => resolve(undefined));
  });
}

export async function toUnifiedRequest(req: VercelLikeRequest): Promise<UnifiedRequest> {
  const body = await readRawBodyIfNeeded(req);
  return {
    method: (req.method || 'GET').toUpperCase(),
    url: req.url || '/',
    headers: req.headers,
    query: req.query,
    body,
    remoteAddress: req.socket?.remoteAddress,
  };
}

export function sendUnifiedResponse(res: VercelLikeResponse, unified: UnifiedResponse): void {
  for (const [key, value] of Object.entries(unified.headers)) {
    res.setHeader(key, value);
  }
  res.statusCode = unified.status;

  if (unified.html !== undefined) {
    res.end(unified.html);
    return;
  }
  if (unified.status === 204 || unified.body === null || unified.body === undefined) {
    res.end();
    return;
  }
  res.end(JSON.stringify(unified.body));
}
