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
import type { PendingJournal, PendingJournalFile } from './types.js';
/** File name inside the plugin data directory. */
export declare const PENDING_FILE = "journal-pending.json";
/** Empty pending file. */
export declare function emptyPending(): PendingJournalFile;
/** Read the pending file, ignoring malformed session records. */
export declare function readPending(dir: string): PendingJournalFile;
/**
 * Write the pending map, keeping the newest `maxPendingSessions` sessions.
 */
export declare function writePending(dir: string, input: Record<string, PendingJournal>, scrub?: (text: string) => string): PendingJournalFile;
/** Remove one session from the pending file. */
export declare function clearPending(dir: string, sessionId: string, scrub?: (text: string) => string): void;
