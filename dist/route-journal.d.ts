/**
 * Journal read and configuration routes for the panel.
 *
 * The generic route handler owns origin checks, body parsing and error
 * mapping. This module only resolves the journal payloads for the cancelled
 * dispatch branches.
 *
 * @module dsh-self-improvement/route-journal
 */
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
export declare function journalGet(url: URL, res: ServerResponse, deps: JournalRouteDeps): boolean;
/**
 * Handle a POST under the journal prefix. Returns true when it answered.
 */
export declare function journalPost(url: URL, body: Record<string, unknown>, res: ServerResponse, deps: JournalRouteDeps): boolean;
/** Read a request body for tests without a real HTTP server. */
export type JournalRequest = IncomingMessage;
