/**
 * HTTP helpers for the panel route: body reading, response writing, the
 * store-error mapping, and the same-origin caller check.
 *
 * @module dsh-self-improvement/route-http
 */
import type { ConfigShape, LoggerLike } from './types.js';
import type { RouteDeps } from './route.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
/** Resolve the effective configuration from a function or a plain object. */
export declare function configOf(deps: RouteDeps): ConfigShape;
/** Read one string field from a JSON body, or undefined when absent or not a string. */
export declare function strField(body: Record<string, unknown>, key: string): string | undefined;
/**
 * Read and parse a JSON body with a hard size cap.
 *
 * @param {object} req
 * @returns {Promise<object>}
 */
export declare function readJson(req: IncomingMessage): Promise<Record<string, unknown>>;
/** Map a thrown error to an HTTP response: StoreError codes to 404, 413 or 400, anything else to a logged 500. */
/**
 * @param {object} res @param {unknown} error @param {object} [logger]
 */
export declare function fail(res: ServerResponse, error: unknown, logger?: LoggerLike): void;
/** Write a JSON response with the given status, a no-store cache header and a UTF-8 JSON content type. */
/**
 * @param {object} res @param {number} status @param {object} payload
 */
export declare function send(res: ServerResponse, status: number, payload: unknown): void;
/**
 * Reject cross-site callers. Same-origin fetches from the panel carry either no
 * Origin or the host's own, and `sec-fetch-site: cross-site` is a browser fact a
 * script cannot forge.
 *
 * @param {object} req
 * @returns {boolean}
 */
export declare function trusted(req: IncomingMessage): boolean;
