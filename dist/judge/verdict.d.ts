/**
 * Verdict aggregation, escalation and application: the pure decision pieces
 * of the judge engine, plus the one function that writes a verdict to the
 * store.
 *
 * @module dsh-self-improvement/judge/verdict
 */
import type { ComposedVerdict } from './questions.js';
import type { NormalizedAnswer } from './fast.js';
import type { ConfigShape, EntryRow, LoggerLike, StoreEntry, StoreLike } from '../types.js';
/** One text judge outcome, as `aggregate` reads it and `judgeWithModel` returns it. */
export interface JudgeOutcomeInput {
    ok: boolean;
    verdict?: string;
    confidence?: number;
    reason?: string;
    rule?: string;
    target?: string;
    model?: string;
    problem?: string;
    finish?: string;
    attempts?: number;
    textChars?: number;
    raw?: string;
}
/** Aggregated verdict returned to `applyVerdict` and the run report. */
export interface AggregateResult {
    verdict: string;
    confidence: number;
    reason: string;
    rule?: string;
    target?: string;
    judges: string[];
    dissent: string[];
    failed: boolean;
}
/** Verdict shape `applyVerdict` accepts, from either stage. */
export interface VerdictLike {
    failed?: boolean;
    verdict: string;
    confidence: number;
    reason: string;
    rule?: string;
    target?: string;
    judges?: string[];
    dissent?: string[];
}
/** Escalation inputs accepted by `shouldEscalate`. */
export interface EscalationConfigLike {
    fast?: {
        enabled?: boolean;
    };
    escalation?: {
        applyAbove?: number;
        escalateBelow?: number;
        alwaysForPromote?: boolean;
        escalateWhenUnsure?: boolean;
    };
}
/** Options accepted by `shouldEscalate`. */
export interface ShouldEscalateOptions {
    fast?: {
        verdict?: string;
        confidence?: number;
    } | null;
    config: EscalationConfigLike;
    force?: boolean;
}
/** Limits read from the plugin `judge` block on every run. */
export interface PluginJudgeLimits {
    enabled: boolean;
    maxEntriesPerRun: number;
    maxOutputTokens: number;
    timeoutMs: number;
    maxAgentsChars: number;
    minConfidenceToApply: number;
}
/** One judged entry in a run report. */
export interface JudgedEntry {
    id: string;
    verdict: string;
    confidence: number;
    applied: boolean;
    awaiting: boolean;
    status: string;
    promotion: string | null;
    promotionState: string | null;
    refused: string | null;
    failed: boolean;
    decidedBy: string;
    reason: string;
}
/** Request accepted by `judge` and `start`. */
export interface JudgeRequest {
    ids?: string[];
    limit?: number;
    force?: boolean;
    sessionId?: string;
}
/** Run state exposed to the panel. */
export interface JudgeStatus {
    running: boolean;
    startedAt: number | null;
    finishedAt: number | null;
    lastResult: JudgeRunResult | null;
}
/** Result of one `judge` or `start` run. */
export interface JudgeRunResult {
    ok: boolean;
    busy?: boolean;
    problem?: string;
    judged?: JudgedEntry[];
    skipped?: {
        id: string;
        reason: string;
    }[];
    errors?: {
        id: string;
        stage?: string;
        problem: string;
    }[];
    cost?: {
        fast: number;
        escalations: number;
        generations: number;
    };
    models?: string[];
    modelSource?: string;
    configProblem?: string | null;
    elapsedMs?: number;
    startedAt?: number | null;
    finishedAt?: number | null;
    started?: boolean;
    running?: boolean;
    max?: number;
    status?: JudgeStatus;
}
/** Stage-1 result carried into escalation and the prior screen. */
export interface FastStageResult extends ComposedVerdict {
    model: string;
    latencyMs: number;
    answers: Record<string, NormalizedAnswer>;
}
/**
 * Aggregate several text judges into one verdict.
 *
 * Majority wins; a tie goes to the side with the higher mean confidence. A judge
 * that failed does not vote, and a run where fewer than half answered is not a
 * decision at all.
 *
 */
export declare function aggregate(results: JudgeOutcomeInput[]): AggregateResult;
/**
 * Whether stage 2 has to run.
 *
 */
export declare function shouldEscalate({ fast, config, force }: ShouldEscalateOptions): boolean;
/** Everything `applyVerdict` reaches outside its arguments. */
export interface ApplyVerdictContext {
    store: StoreLike;
    configOf: () => ConfigShape | undefined | null;
    dshHome: string;
    logger?: LoggerLike;
}
/** Options accepted by `applyVerdict`. */
export interface ApplyVerdictOptions {
    config?: unknown;
    limits: PluginJudgeLimits;
    decidedBy: string;
    judgeLabel: string;
}
/** What `applyVerdict` did with one verdict. */
export interface ApplyVerdictResult {
    applied: boolean;
    status: string;
    promotion?: string;
    promotionState?: string;
    awaiting: boolean;
    refused?: string;
    failed?: boolean;
}
/**
 * Mark the entry as judged and apply what the verdict allows.
 *
 * In manual mode a promote verdict creates a proposal and the entry waits for
 * a person. In agent mode the same verdict is applied through the shared
 * writer, and only a rule that could not be written is handed back.
 *
 */
export declare function applyVerdict(row: EntryRow | StoreEntry, result: VerdictLike, options: ApplyVerdictOptions, context: ApplyVerdictContext): ApplyVerdictResult;
