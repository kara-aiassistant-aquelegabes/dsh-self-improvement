/**
 * The maintenance pass and the shared promotion writer.
 *
 * Two paths settle a promotion. The maintenance pass (`autoApply`) is the
 * original opt-in path and writes the global agents file. The agent mode added
 * later calls `applyPromotion` from `learning_promote` and from the judge, for
 * `agents-global`, `agents-project` and `skill`. Both paths share the bar, the
 * deduplication, the backup and the record updates; they differ only in where
 * the path and the snippet come from.
 *
 * The manual mode keeps the original proposal flow: nothing here writes until a
 * person approves, and the sweep only runs when `autoApply` says so.
 *
 * @module dsh-self-improvement/sweep
 */
import type { EntryRow, LoggerLike, StoreLike } from './types.js';
/** Plugin configuration fields the sweep reads. */
export interface SweepConfigLike {
    promotion?: {
        autoApply?: boolean;
        agentsFile?: string;
        maxPerRun?: number | string;
        windowDays?: number | string;
        minTasks?: number | string;
        reviewAfterDays?: number | string;
    };
    autoResolve?: {
        enabled?: boolean;
        afterDays?: number | string;
    };
}
/** A promotion record, as `applyPromotion` reads it. */
export interface PromotionRecordLike {
    id: string;
    state?: string;
    summary?: string;
    seeAlso?: string;
}
/** File written by one apply path. */
export interface WrittenFile {
    path: string;
    created: boolean;
    backup?: string | undefined;
}
/** Options accepted by `applyPromotion`. */
export interface ApplyPromotionOptions {
    kind?: 'agents' | 'skill' | 'scoped';
    path?: string;
    snippet?: string;
    rule?: string;
    entryId?: string;
    config?: SweepConfigLike;
    automated?: boolean;
    decidedBy?: string;
    logger?: LoggerLike;
    onApplied?: (context: {
        promo: PromotionRecordLike;
        entry: EntryRow;
        written: WrittenFile;
    }) => void;
}
/** Result of `applyPromotion`. */
export interface ApplyPromotionResult {
    ok: boolean;
    applied: boolean;
    created: boolean;
    alreadyPresent: boolean;
    state: string;
    review: string | null;
    problem?: string;
    writeFailed?: boolean;
}
/** Options accepted by `sweep`. */
export interface SweepOptions {
    config?: SweepConfigLike;
    dshHome?: string;
    logger?: LoggerLike;
    onApplied?: ApplyPromotionOptions['onApplied'];
}
/** Result of `sweep`. */
export interface SweepResult {
    resolved: number;
    applied: number;
    skipped: number;
    refused: number;
    path: string;
}
/** Backups of the agents file kept beside it, newest last. */
export declare const AGENTS_BACKUPS_KEPT: number;
/**
 * The agents file a sweep writes, or `''` when automatic application is off.
 */
export declare function agentsTargetOf(config: SweepConfigLike | undefined | null, dshHome: string): string;
/**
 * Remove one bullet from an agents file, with the same backup and atomic write
 * the apply path uses. A missing line is reported, never treated as success.
 */
export declare function removeRuleRaw(target: string, rule: string, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
export declare function removeRule(target: string, rule: string, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
/**
 * Replace the rule text of one bullet, keeping its indentation and provenance.
 */
export declare function replaceRuleRaw(target: string, oldRule: string, newRule: unknown, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
export declare function replaceRule(target: string, oldRule: string, newRule: unknown, logger?: LoggerLike): {
    path: string;
    changed: boolean;
    reason?: string;
};
/**
 * Apply one promotion and settle both records.
 *
 * The agent path calls this for `agents-global`, `agents-project` and `skill`.
 * The maintenance pass calls it for `agents-global` with `automated: true`, so
 * the existing behaviour and wording stay the same. A write failure is
 * returned, not thrown: the promotion stays as it was so the agent can retry or
 * choose another target. A rule that fails the bar, or an entry that is gone,
 * closes the promotion as `rejected` with the reason.
 *
 */
export declare function applyPromotion(store: StoreLike, promo: PromotionRecordLike, options?: ApplyPromotionOptions): ApplyPromotionResult;
/**
 * Run one maintenance pass: close stale entries, then apply rules.
 *
 */
export declare function sweep(store: StoreLike, options: SweepOptions): SweepResult;
