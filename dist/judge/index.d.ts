/**
 * The judge engine: two stages, one verdict, one store write.
 *
 * Stage 1 asks a classifier four questions and settles the obvious cases.
 * Stage 2 asks a text model for the reasoned verdict and the rule, and only
 * runs when the first stage cannot close the case. The decision about what to
 * write lives in `applyVerdict`, so there is one place to read when asking "why
 * did this entry change status".
 *
 * @module dsh-self-improvement/judge
 */
import { parseVerdict } from './parse.js';
import { FAST_QUESTIONS, buildFastState, composeVerdict } from './questions.js';
import type { JudgeLlmService } from './llm.js';
import type { FastTransportConfig, NormalizedAnswer } from './fast.js';
import type { JudgeFileConfig } from './settings.js';
import type { ComposedVerdict } from './questions.js';
import type { RuleReviewItem } from './prompt.js';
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
/** One model stage 2 will call. */
export interface JudgeModelSelection {
    provider: string;
    id: string;
    reasoningEffort?: string;
}
/** The DSH default model selection, as `defaultModelOf` returns it. */
export interface DefaultModelSelection {
    provider: string;
    model: string;
    reasoningEffort?: string;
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
/** One rule-review outcome. */
export interface ReviewRuleResult {
    id: string | undefined;
    ok: boolean;
    decision?: string;
    confidence?: number;
    reason?: string;
    rule?: string;
    model: string;
    problem?: string;
}
/** Result of `reviewRules`. */
export interface ReviewRulesResult {
    ok: boolean;
    results?: ReviewRuleResult[];
    model?: string;
    problem?: string;
}
/** Request accepted by `judgeInvestigation`. */
export interface JudgeInvestigationRequest {
    investigation?: string;
    provider?: string;
    model?: string;
    case?: {
        tool?: string;
        signature?: string;
        count?: number | string;
    };
    sessionId?: string;
}
/** Result of `judgeInvestigation`. */
export interface JudgeInvestigationResult {
    ok: boolean;
    verdict?: string;
    confidence?: number;
    reason?: string;
    question?: string;
    model?: string;
    problem?: string;
}
/** Result of `probeFast`. */
export interface ProbeFastResult {
    ok: boolean;
    model?: string;
    latencyMs?: number;
    status: number;
    answers?: Record<string, NormalizedAnswer>;
    auth?: {
        source: string;
        header: string;
    } | null;
    problem?: string;
    body?: string;
}
/** One queued automatic judgment. */
export interface AutoQueueItem {
    id: string;
    sessionId?: string;
}
/** Dependencies accepted by `createJudge`. */
export interface JudgeDeps {
    store: StoreLike;
    configOf: () => ConfigShape | undefined | null;
    dshHome: string;
    llmOf?: () => JudgeLlmService | undefined;
    defaultModelOf?: () => DefaultModelSelection | undefined | null;
    resolveCredential?: (name: string) => Promise<string | undefined>;
    scrub?: (text: string) => string;
    fetchImpl?: typeof fetch;
    logger?: LoggerLike;
    onAutoResult?: (item: AutoQueueItem, result: JudgeRunResult) => void;
}
/** The judge engine `createJudge` returns. */
export interface JudgeEngine {
    judge(request?: JudgeRequest): Promise<JudgeRunResult>;
    start(request?: JudgeRequest): Promise<JudgeRunResult>;
    status(): JudgeStatus;
    reviewRules(request?: {
        items?: RuleReviewItem[];
    }): Promise<ReviewRulesResult>;
    judgeInvestigation(request?: JudgeInvestigationRequest): Promise<JudgeInvestigationResult>;
    probeFast(override?: FastTransportConfig): Promise<ProbeFastResult>;
    config(): import('./settings.js').ReadJudgeConfigResult;
    resolveModels(config: JudgeFileConfig): {
        models: JudgeModelSelection[];
        source: string;
    };
    pendingEntries(limit?: number): EntryRow[];
    entryOf(id: unknown): StoreEntry | undefined;
    queue(id: string, sessionId?: string): {
        queued: boolean;
        reason?: string;
    };
    autoState(): {
        pending: number;
        draining: boolean;
    };
}
/** Stage-1 result carried into escalation and the prior screen. */
export interface FastStageResult extends ComposedVerdict {
    model: string;
    latencyMs: number;
    answers: Record<string, NormalizedAnswer>;
}
/** Provider catalogue entry returned by `listJudgeModels`. */
export interface JudgeProviderCatalog {
    id: string;
    name: string;
    models: {
        id: string;
        name: string;
    }[];
    problem?: string;
}
/** One provider in the host model catalogue. Host boundary shape. */
export interface JudgeProviderInfo {
    id: string;
    name?: string;
}
/** One model in the host model catalogue. Host boundary shape. */
export interface JudgeModelInfo {
    id: string;
    name?: string;
}
/** The harness `llm` catalogue surface `listJudgeModels` calls. Host boundary. */
export interface JudgeCatalogService {
    listProviders?: () => JudgeProviderInfo[];
    listModels?: (providerId: string) => Promise<JudgeModelInfo[] | undefined> | JudgeModelInfo[] | undefined;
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
/**
 * Build the judge.
 *
 */
export declare function createJudge(deps: JudgeDeps): JudgeEngine;
/**
 * Ask every registered provider for its catalogue, tolerating one that throws.
 *
 */
export declare function listJudgeModels(llm: JudgeCatalogService | undefined | null): Promise<JudgeProviderCatalog[]>;
export { FAST_QUESTIONS, composeVerdict, buildFastState, parseVerdict, aggregate as aggregateVerdicts };
