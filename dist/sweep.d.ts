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
import type { SweepConfigLike, WrittenFile } from './agents-file.js';
export { agentsTargetOf, AGENTS_BACKUPS_KEPT, removeRule, removeRuleRaw, replaceRule, replaceRuleRaw } from './agents-file.js';
export type { SweepConfigLike, WrittenFile } from './agents-file.js';
/** A promotion record, as `applyPromotion` reads it. */
export interface PromotionRecordLike {
    id: string;
    state?: string;
    summary?: string;
    seeAlso?: string;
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
