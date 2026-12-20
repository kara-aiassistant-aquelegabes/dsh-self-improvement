/**
 * Review of rules that were already accepted.
 *
 * A promotion is a promise that a line in AGENTS.md or a skill still earns its
 * context. The plugin got better since that promise was made, so this module
 * re-runs the current checks over the accepted set, lets a person keep, retire
 * or revise a rule, and gives the agent judge the same batch.
 *
 * It never deletes without a backup: AGENTS.md lines go through the sweep
 * writer, a skill file is moved aside, and every decision is recorded on the
 * promotion.
 *
 * @module dsh-self-improvement/review
 */
import type { ConfigShape, EntryRow, LoggerLike, StoreLike } from './types.js';
/** States the review can act on. */
export declare const REVIEW_STATES: string[];
/** The source entry summary a review item carries. */
export interface ReviewEntryRef {
    id: string;
    status: string;
    count: number;
    last: string;
    summary: string;
    action: string;
}
/** One promotion under review, with its checks and target excerpt. */
export interface ReviewItem {
    id: string;
    pattern: string;
    rule: string;
    target: string;
    path: string;
    paths: string;
    pathInferred: boolean;
    state: string;
    scope: string;
    review: string;
    verdict: string;
    decided: string;
    present: boolean;
    occurrences: number;
    due: boolean;
    stale: boolean;
    private: boolean;
    quality: string;
    entry?: ReviewEntryRef;
    excerpt: string;
    checks: string[];
}
/** Counters over a review list. */
export interface ReviewSummary {
    total: number;
    due: number;
    duplicate: number;
    missing: number;
    stale: number;
    private: number;
    approved: number;
}
/** Options shared by the review actions. */
export interface ReviewActionOptions {
    note?: string;
    config?: Partial<ConfigShape>;
    logger?: LoggerLike;
}
/** Result of `applyAccepted`, mirroring the sweep writer's report. */
export interface ApplyAcceptedResult {
    ok: boolean;
    applied?: boolean;
    created?: boolean;
    alreadyPresent?: boolean;
    state?: string;
    review?: string | null;
    problem?: string;
    writeFailed?: boolean;
}
/** Read a file, treating absence or any read failure as empty. */
export declare function readIfFile(file: string): string;
/** The message of a thrown `Error`, for lock-failure reporting. */
export declare function errorMessage(error: unknown): string;
/** Whether a thrown value is the store lock failing to be acquired. */
export declare function isLockError(error: unknown): boolean;
/**
 * Resolve the file a promotion wrote, including the legacy rows that predate
 * the stored `path` field.
 */
export declare function resolveReviewPath(row: EntryRow, { config, dshHome, allowedRoots }: {
    config?: Partial<ConfigShape>;
    dshHome: string;
    allowedRoots?: string[];
}): {
    path: string | undefined;
    inferred: boolean;
};
/**
 * Build the review list.
 */
export declare function reviewCandidates(store: StoreLike, { config, dshHome, markers, allowedRoots }?: {
    config?: Partial<ConfigShape>;
    dshHome: string;
    markers?: string[];
    allowedRoots?: string[];
}): {
    items: ReviewItem[];
    summary: ReviewSummary;
};
/**
 * Whether the judge may see this item. A private item stays manual.
 */
export declare function judgeEligible(item: ReviewItem): boolean;
export { applyAccepted, keepApplied, retireApplied, reviseApplied } from './review-actions.js';
