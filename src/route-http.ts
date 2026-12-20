/**
 * HTTP helpers for the panel route: body reading, response writing, the
 * store-error mapping, and the same-origin caller check.
 *
 * @module dsh-self-improvement/route-http
 */

import { StoreError } from './store.js';
import { LIMITS } from './config-loader.js';
import type { ConfigShape, LoggerLike } from './types.js';
import type { RouteDeps } from './route.js';
import type { IncomingMessage, ServerResponse } from 'node:http';

/** Bodies are a handful of fields; anything larger is a mistake or an attack. */
const MAX_BODY_BYTES = LIMITS.route.maxBodyBytes;

/** Resolve the effective configuration from a function or a plain object. */
export function configOf(deps: RouteDeps): ConfigShape {
  if (typeof deps.config === 'function') return deps.config();
  // A missing object reads as an empty configuration; every access below is
  // optional-chained, exactly as the untyped handler behaved.
  return deps.config ?? ({} as ConfigShape);
}

/** Read one string field from a JSON body, or undefined when absent or not a string. */
export function strField(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  return typeof value === 'string' ? value : undefined;
}

/**
 * Read and parse a JSON body with a hard size cap.
 *
 * @param {object} req
 * @returns {Promise<object>}
 */
export function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error(`body above ${MAX_BODY_BYTES} bytes`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text.length === 0) return resolve({});
      try {
        const value = JSON.parse(text) as unknown;
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          return reject(new Error('body must be a JSON object'));
        }
        return resolve(value as Record<string, unknown>);
      } catch {
        return reject(new Error('body is not valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

/** Map a thrown error to an HTTP response: StoreError codes to 404, 413 or 400, anything else to a logged 500. */
/**
 * @param {object} res @param {unknown} error @param {object} [logger]
 */
export function fail(res: ServerResponse, error: unknown, logger?: LoggerLike): void {
  if (error instanceof StoreError) {
    const status = error.code === 'missing' ? 404 : error.code === 'limit' ? 413 : 400;
    return send(res, status, { error: { code: error.code, message: error.message } });
  }
  logger?.warn?.(`route failed: ${error instanceof Error ? error.message : String(error)}`);
  return send(res, 500, { error: { code: 'internal', message: 'the store could not be read' } });
}

/** Write a JSON response with the given status, a no-store cache header and a UTF-8 JSON content type. */
/**
 * @param {object} res @param {number} status @param {object} payload
 */
export function send(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

/**
 * Reject cross-site callers. Same-origin fetches from the panel carry either no
 * Origin or the host's own, and `sec-fetch-site: cross-site` is a browser fact a
 * script cannot forge.
 *
 * @param {object} req
 * @returns {boolean}
 */
export function trusted(req: IncomingMessage): boolean {
  const site = req.headers['sec-fetch-site'];
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false;
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return true;
}
