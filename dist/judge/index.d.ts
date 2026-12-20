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
import type { JudgeDeps, JudgeEngine } from './models.js';
export type { JudgeOutcomeInput, AggregateResult, VerdictLike, EscalationConfigLike, ShouldEscalateOptions, PluginJudgeLimits, JudgedEntry, JudgeRequest, JudgeStatus, JudgeRunResult, FastStageResult } from './verdict.js';
export { aggregate, shouldEscalate } from './verdict.js';
export type { JudgeModelSelection, DefaultModelSelection, JudgeProviderCatalog, JudgeProviderInfo, JudgeModelInfo, JudgeCatalogService, JudgeInvestigationRequest, JudgeInvestigationResult, ProbeFastResult, ReviewRuleResult, ReviewRulesResult, JudgeDeps, JudgeEngine, AutoQueueItem } from './models.js';
export { listJudgeModels } from './models.js';
/**
 * Build the judge.
 *
 */
export declare function createJudge(deps: JudgeDeps): JudgeEngine;
export { FAST_QUESTIONS, composeVerdict, buildFastState, parseVerdict };
export { aggregate as aggregateVerdicts } from './verdict.js';
