/**
 * HTTP helpers for the panel route: body reading, response writing, the
 * store-error mapping, and the same-origin caller check.
 *
 * @module dsh-self-improvement/route-http
 */
import type { LoggerLike } from './types.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
/**
 * Read and parse a JSON body with a hard size cap.
 *
 * @param {object} req
 * @returns {Promise<object>}
 */
export declare function readJson(req: IncomingMessage): Promise<Record<string, unknown>>;
/**
 * @param {object} res @param {unknown} error @param {object} [logger]
 */
export declare function fail(res: ServerResponse, error: unknown, logger?: LoggerLike): void;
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
