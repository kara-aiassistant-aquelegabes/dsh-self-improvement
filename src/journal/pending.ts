/**
 * Persistence for journal buffers that have not reached the idle timer.
 *
 * The buffer lives in memory while the session is active and is written on
 * turn boundaries, so a host restart can recover a completed turn and finish
 * the journal later. The file is a small JSON map keyed by session id; it is
 * bounded and every string passes through the configured scrubber.
 *
 * @module dsh-self-improvement/journal/pending
 */

import path from 'node:path';
import { LockError, withLock } from '../lock.js';
import { LIMITS } from '../config-loader.js';
import { StoreError } from '../store-constants.js';
import { errorMessage, isRecord, readJson, scrubValue, writeAtomic } from './files.js';
import type { PendingJournal, PendingJournalFile } from './types.js';

/** File name inside the plugin data directory. */
export const PENDING_FILE = 'journal-pending.json';

/** Empty pending file. */
export function emptyPending(): PendingJournalFile {
  return { version: 1, sessions: {} };
}

/** Validate one pending session record, returning undefined when malformed. */
function asPending(value: unknown, key: string): PendingJournal | undefined {
  if (!isRecord(value)) return undefined;
  if (typeof value.sessionId !== 'string' || value.sessionId !== key) return undefined;
  if (typeof value.lastActivityAt !== 'number' || !Number.isFinite(value.lastActivityAt)) return undefined;
  if (!Array.isArray(value.events)) return undefined;
  if (typeof value.createdAt !== 'number' || !Number.isFinite(value.createdAt)) return undefined;
  return value as unknown as PendingJournal;
}

/** Read the pending file, ignoring malformed session records. */
export function readPending(dir: string): PendingJournalFile {
  const parsed = readJson(path.join(dir, PENDING_FILE));
  if (parsed.value === undefined || !isRecord(parsed.value)) return emptyPending();
  const sessionsRaw = isRecord(parsed.value.sessions) ? parsed.value.sessions : {};
  const sessions: Record<string, PendingJournal> = {};
  for (const [key, value] of Object.entries(sessionsRaw)) {
    const pending = asPending(value, key);
    if (pending !== undefined) sessions[key] = pending;
  }
  return { version: 1, sessions };
}

/**
 * Write the pending map, keeping the newest `maxPendingSessions` sessions.
 */
export function writePending(
  dir: string,
  input: Record<string, PendingJournal>,
  scrub?: (text: string) => string,
): PendingJournalFile {
  const entries = Object.entries(input)
    .filter(([, pending]) => pending !== undefined)
    .sort(([, a], [, b]) => b.lastActivityAt - a.lastActivityAt)
    .slice(0, LIMITS.journal.maxPendingSessions);
  const sessions = Object.fromEntries(entries);
  const file: PendingJournalFile = scrub === undefined
    ? { version: 1, sessions }
    : scrubValue({ version: 1, sessions }, scrub);
  try {
    return withLock(path.join(dir, '.journal-pending.lock'), () => {
      writeAtomic(path.join(dir, PENDING_FILE), `${JSON.stringify(file, null, 2)}\n`);
      return file;
    });
  } catch (error) {
    if (error instanceof LockError) throw new StoreError('busy', error.message);
    throw error instanceof StoreError ? error : new StoreError('invalid', errorMessage(error));
  }
}

/** Remove one session from the pending file. */
export function clearPending(dir: string, sessionId: string, scrub?: (text: string) => string): void {
  const current = readPending(dir);
  if (!(sessionId in current.sessions)) return;
  delete current.sessions[sessionId];
  writePending(dir, current.sessions, scrub);
}
