/**
 * Investigation records on disk and the notice built from a verdict.
 *
 * Split mechanically from `investigate.ts`. Secrets are scrubbed with the
 * caller's redactor before a line reaches the disk.
 *
 * @module dsh-self-improvement/investigate-record
 */
import type { LoggerLike } from './types.js';
/** Outcome shape accepted by `investigationNotice`. */
export interface InvestigationNoticeOutcome {
    ok?: boolean;
    verdict?: unknown;
    reason?: unknown;
    question?: unknown;
    investigation?: {
        cause?: unknown;
        fix?: unknown;
        question?: unknown;
    } | null;
}
/** Options accepted by `appendInvestigation`. */
export interface AppendInvestigationOptions {
    redact?: (text: string) => string;
    logger?: LoggerLike;
}
/** NDJSON file, inside the store directory, that keeps one line per case. */
export declare const INVESTIGATIONS_FILE = "investigations.ndjson";
/** Records kept in that file. Older lines are dropped once it grows past this. */
export declare const INVESTIGATIONS_LIMIT: number;
/**
 * Identifier of one case: the local day plus a short random suffix.
 *
 * The store's sequential ids are allocated from the entries on disk, and this
 * file keeps at most 200 lines, so a random suffix is the honest choice here: it
 * cannot collide with a record that was already trimmed away.
 *
 */
export declare function investigationId(date?: Date): string;
/**
 * The notice the agent receives for a classified finding.
 *
 * `ignore` returns an empty string: a cause that does not need a change is not
 * worth a message. The two other verdicts say what to do without asking the
 * model to re-read the investigation.
 *
 */
export declare function investigationNotice(outcome: InvestigationNoticeOutcome, caseInfo?: {
    signature?: unknown;
    count?: unknown;
}): string;
/**
 * Append one record to `investigations.ndjson`.
 *
 * Secrets are scrubbed with the store's own redactor before the line reaches the
 * disk, because this file outlives the session and sits next to the Markdown the
 * person reads. A write that fails is logged and dropped: losing a record must
 * never fail a turn.
 *
 */
export declare function appendInvestigation(dir: string, record: unknown, options?: AppendInvestigationOptions): {
    ok: boolean;
    problem?: string;
    records?: number;
};
/**
 * Read every record, newest last. Used by tests and by anyone auditing the file.
 *
 */
export declare function readInvestigations(dir: string): Record<string, unknown>[];
