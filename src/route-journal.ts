/**
 * Journal read and configuration routes for the panel.
 *
 * The generic route handler owns origin checks, body parsing and error
 * mapping. This module only resolves the journal payloads for the cancelled
 * dispatch branches.
 *
 * @module dsh-self-improvement/route-journal
 */

import { send } from './route-http.js';
import { StoreError } from './store-constants.js';
import { SUGGESTED_CATEGORIES, defaultCategories } from './journal/config.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { JournalEngine } from './journal/index.js';
import type { LoggerLike } from './types.js';

/** Narrow route dependencies the journal handlers need. */
export interface JournalRouteDeps {
  journal?: JournalEngine;
  logger?: LoggerLike;
}

/**
 * Handle a GET under the journal prefix. Returns true when it answered.
 */
export function journalGet(url: URL, res: ServerResponse, deps: JournalRouteDeps): boolean {
  const route = url.pathname.slice('/self-improvement'.length);
  if (route !== '/journal' && route !== '/journal/config') return false;
  if (deps.journal === undefined) return false;
  if (route === '/journal') {
    const limitRaw = url.searchParams.get('limit');
    const offsetRaw = url.searchParams.get('offset');
    send(
      res,
      200,
      deps.journal.list({
        limit: limitRaw === null ? undefined : Number(limitRaw),
        offset: offsetRaw === null ? undefined : Number(offsetRaw),
      }),
    );
    return true;
  }
  const read = deps.journal.config();
  send(res, 200, {
    categories: read.config.categories,
    defaults: defaultCategories(),
    suggestions: SUGGESTED_CATEGORIES,
    source: read.source,
    problem: read.problem ?? null,
  });
  return true;
}

/**
 * Handle a POST under the journal prefix. Returns true when it answered.
 */
export function journalPost(
  url: URL,
  body: Record<string, unknown>,
  res: ServerResponse,
  deps: JournalRouteDeps,
): boolean {
  const route = url.pathname.slice('/self-improvement'.length);
  if (route !== '/journal/config') return false;
  if (deps.journal === undefined) return false;
  const hasCategories = Array.isArray(body.categories);
  if (body.reset === true && hasCategories) {
    throw new StoreError('invalid', 'pass categories or reset, not both');
  }
  if (body.reset === true) {
    const config = deps.journal.writeConfig({ categories: defaultCategories() });
    send(res, 200, { changed: true, reset: true, categories: config.categories });
    return true;
  }
  if (!hasCategories) {
    throw new StoreError('invalid', 'categories or reset is required');
  }
  const config = deps.journal.writeConfig({ categories: body.categories });
  send(res, 200, { changed: true, reset: false, categories: config.categories });
  return true;
}

/** Read a request body for tests without a real HTTP server. */
export type JournalRequest = IncomingMessage;
