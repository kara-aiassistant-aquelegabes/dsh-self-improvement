/**
 * Filesystem helpers shared by the journal configuration and entry stores.
 *
 * Journal files are small JSON documents. Writes go through a temp file and a
 * rename, and every rewrite keeps a bounded backup beside the learning store's
 * backups, so a bad edit or a crash cannot leave a half-written journal.
 *
 * @module dsh-self-improvement/journal/files
 */
/** Message of an unknown thrown value. */
export declare function errorMessage(error: unknown): string;
/** Write text through a temp file in the same directory, then rename. */
export declare function writeAtomic(file: string, text: string): void;
/**
 * Keep a copy of a file before rewriting it, pruning to the newest `keep`.
 *
 * The backup name keeps the original basename, so config and journal backups
 * never share a prefix and cannot prune each other.
 */
export declare function backupFile(file: string, backupsDir: string, keep?: number): void;
/**
 * Scrub every string in a JSON-shaped value, keeping the shape.
 *
 * Journals are written from model output and transcripts; redacting the value
 * before JSON.stringify is safer than running the scrubber over serialized
 * JSON, where a pattern could cross a quote boundary.
 */
export declare function scrubValue<T>(value: T, scrub: (text: string) => string): T;
/** Whether an unknown value is a plain record. */
export declare function isRecord(value: unknown): value is Record<string, unknown>;
/** Read and parse a JSON file; return undefined when missing or unreadable. */
export declare function readJson(file: string): {
    value?: unknown;
    problem?: string;
};
