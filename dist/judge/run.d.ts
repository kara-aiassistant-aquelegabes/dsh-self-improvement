/**
 * The judge run loop: stage 1 (fast questions), stage 2 (text models),
 * aggregation and application, over one batch of entries.
 *
 * `createJudgeRun` takes one context object assembled by `createJudge` in
 * `index.ts`; every closure value the loop and `judgeWithModel` reference
 * arrives through it, and the mutable run state is shared through the
 * `state` object so the facade's `status` and `start` see the same run.
 *
 * @module dsh-self-improvement/judge/run
 */
import type { JudgeLlmService } from './llm.js';
import type { JudgeFileConfig, ReadJudgeConfigResult } from './settings.js';
import type { PatternSummary, PriorScreen } from './prompt.js';
import type { JudgeModelSelection } from './models.js';
import type { ApplyVerdictOptions, ApplyVerdictResult, FastStageResult, JudgeOutcomeInput, JudgeRequest, JudgeRunResult, PluginJudgeLimits, VerdictLike } from './verdict.js';
import type { EntryRow, LoggerLike, StoreEntry, StoreLike } from '../types.js';
/** Mutable run state shared between the run loop and the `createJudge` facade (`status`, `start`, the automatic queue). */
export interface JudgeRunState {
    running: boolean;
    startedAt: number | undefined;
    finishedAt: number | undefined;
    lastResult: JudgeRunResult | undefined;
}
/** The slice of `JudgeDeps` the run loop reads. */
export interface JudgeRunDeps {
    llmOf?: () => JudgeLlmService | undefined;
    resolveCredential?: (name: string) => Promise<string | undefined>;
    fetchImpl?: typeof fetch;
}
/** Every closure value `judge` and `judgeWithModel` reference, assembled by `createJudge`. */
export interface JudgeRunContext {
    store: StoreLike;
    deps: JudgeRunDeps;
    logger?: LoggerLike;
    state: JudgeRunState;
    pluginsLimits: () => PluginJudgeLimits;
    judgeFile: () => ReadJudgeConfigResult;
    resolveModels: (config: JudgeFileConfig) => {
        models: JudgeModelSelection[];
        source: string;
    };
    agentsExcerpt: (maxChars: number) => string;
    patternsOf: () => PatternSummary[];
    rawSnippet: (text: unknown) => string | undefined;
    applyVerdict: (row: EntryRow | StoreEntry, result: VerdictLike, options: ApplyVerdictOptions) => ApplyVerdictResult;
}
/**
 * Build the judge run loop over one assembled context.
 *
 */
export declare function createJudgeRun(context: JudgeRunContext): {
    judge: (request?: JudgeRequest) => Promise<JudgeRunResult>;
    judgeWithModel: ({ row, model, llm, sessionId, prompt, excerpt, patterns, priorScreen, limits, }: {
        row: EntryRow | StoreEntry;
        model: JudgeModelSelection;
        llm: JudgeLlmService;
        sessionId?: string;
        prompt: string;
        excerpt: string;
        patterns: PatternSummary[];
        priorScreen?: PriorScreen | FastStageResult;
        limits: PluginJudgeLimits;
    }) => Promise<JudgeOutcomeInput>;
};
