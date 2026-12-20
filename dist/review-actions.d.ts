/**
 * Actions on an accepted rule under review: keep, retire, revise and apply.
 *
 * Split from review.ts, which owns candidate selection; this half owns
 * the writes each decision performs.
 */
import type { ConfigShape, LoggerLike, StoreLike } from './types.js';
import type { ApplyAcceptedResult, ReviewActionOptions, ReviewItem } from './review.js';
/**
 * Keep a rule and record the verdict.
 */
export declare function keepApplied(store: StoreLike, item: ReviewItem, { verdict, note, config }?: {
    verdict: string;
    note?: string;
    config?: Partial<ConfigShape>;
}): {
    ok: boolean;
    state: string;
    review: string;
};
/**
 * Retire a rule: remove it from the target with a backup, close the promotion
 * as rejected and close its source entry as resolved.
 */
export declare function retireApplied(store: StoreLike, item: ReviewItem, { note, config, logger }?: ReviewActionOptions): {
    ok: boolean;
    changed: boolean;
    problem?: string;
};
/**
 * Revise a rule in place, keeping the promotion applied.
 */
export declare function reviseApplied(store: StoreLike, item: ReviewItem, { rule, note, config, logger }: {
    rule: string;
    note?: string;
    config?: Partial<ConfigShape>;
    logger?: LoggerLike;
}): {
    ok: boolean;
    changed: boolean;
    problem?: string;
    rule?: string;
};
/**
 * Apply a promotion that was accepted but never written.
 */
export declare function applyAccepted(store: StoreLike, item: ReviewItem, { config, logger, onApplied }?: ReviewActionOptions & {
    onApplied?: (result: unknown) => void;
}): ApplyAcceptedResult;
