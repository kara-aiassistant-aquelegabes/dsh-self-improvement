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

import fs from 'node:fs';
import path from 'node:path';
import { nowIso } from '../ids.js';
import { appendJudgeLog, readJudgeConfig } from './settings.js';
import { askFast } from './fast.js';
import { askJudgeModel } from './llm.js';
import { parseInvestigationVerdict, parseRuleReview, parseVerdict } from './parse.js';
import { INVESTIGATION_PROMPT, RULE_REVIEW_PROMPT, buildInvestigationMessage, buildRuleReviewMessage } from './prompt.js';
import { FAST_QUESTIONS, buildFastState, composeVerdict } from './questions.js';
import { applyVerdict } from './verdict.js';
import { createJudgeRun } from './run.js';
import { investigationModel, resolveJudgeModels } from './models.js';
import { clampInt, clampNumber, errorBody, errorMessage, errorStatus, round, PRIORITY_RANK } from './clamp.js';
import type { FastTransportConfig } from './fast.js';
import type { JudgeFileConfig } from './settings.js';
import type { FastQuestionSpec } from './questions.js';
import type { RuleReviewItem, PatternSummary } from './prompt.js';
import type { JudgeRunState } from './run.js';
import type { DefaultModelSelection, JudgeDeps, JudgeEngine, JudgeInvestigationRequest, JudgeInvestigationResult, JudgeModelSelection, ProbeFastResult, ReviewRuleResult, ReviewRulesResult, AutoQueueItem } from './models.js';
import type { PluginJudgeLimits, JudgeRequest, JudgeRunResult, JudgeStatus } from './verdict.js';
import type { ConfigShape, EntryRow, StoreEntry } from '../types.js';

export type { JudgeOutcomeInput, AggregateResult, VerdictLike, EscalationConfigLike, ShouldEscalateOptions, PluginJudgeLimits, JudgedEntry, JudgeRequest, JudgeStatus, JudgeRunResult, FastStageResult } from './verdict.js';
export { aggregate, shouldEscalate } from './verdict.js';
export type { JudgeModelSelection, DefaultModelSelection, JudgeProviderCatalog, JudgeProviderInfo, JudgeModelInfo, JudgeCatalogService, JudgeInvestigationRequest, JudgeInvestigationResult, ProbeFastResult, ReviewRuleResult, ReviewRulesResult, JudgeDeps, JudgeEngine, AutoQueueItem } from './models.js';
export { listJudgeModels } from './models.js';

/**
 * Build the judge.
 *
 */
export function createJudge(deps: JudgeDeps): JudgeEngine {
  const { store, configOf, dshHome } = deps;
  const logger = deps.logger;
  const scrubText: (text: string) => string = typeof deps.scrub === 'function' ? deps.scrub : (text) => String(text ?? '');
  /** Scrubbed, clipped snippet of one text value for the judge prompt, or undefined when empty. */
  const rawSnippet = (text: unknown): string | undefined =>
    typeof text === 'string' && text.length > 0 ? scrubText(text).slice(0, 500) : undefined;
  const state: JudgeRunState = { running: false, startedAt: undefined, finishedAt: undefined, lastResult: undefined };

  /** Judge limits from the plugin configuration, clamped to their ranges. */
  function pluginsLimits(): PluginJudgeLimits {
    const config = configOf() ?? ({} as ConfigShape);
    const judge = config.judge ?? {};
    return {
      enabled: judge.enabled !== false,
      maxEntriesPerRun: clampInt(judge.maxEntriesPerRun, 1, 20, 5),
      maxOutputTokens: clampInt(judge.maxOutputTokens, 100, 8000, 2000),
      timeoutMs: clampInt(judge.timeoutMs, 1000, 300_000, 30_000),
      maxAgentsChars: clampInt(judge.maxAgentsChars, 0, 40_000, 4000),
      minConfidenceToApply: clampNumber(judge.minConfidenceToApply, 0, 1, 0.7),
    };
  }

  /** Read the judge.json config file from the store directory. */
  function judgeFile() {
    return readJudgeConfig(store.dir);
  }

  /** Resolve the stage-2 model list for one judge file config. */
  function resolveModels(config: JudgeFileConfig): { models: JudgeModelSelection[]; source: string } {
    return resolveJudgeModels(config, deps.defaultModelOf);
  }

  /** Read up to maxChars of the deployment AGENTS.md for the prompt, or empty when unreadable or disabled. */
  function agentsExcerpt(maxChars: number): string {
    if (!Number.isFinite(maxChars) || maxChars <= 0) return '';
    try {
      const text = fs.readFileSync(path.join(dshHome, 'AGENTS.md'), 'utf8');
      return text.slice(0, maxChars);
    } catch {
      return '';
    }
  }

  /** Pattern summaries from store stats for the judge prompt, or empty on failure. */
  function patternsOf(): PatternSummary[] {
    try {
      return store.stats().patterns ?? [];
    } catch {
      return [];
    }
  }

  const { judge } = createJudgeRun({
    store, deps, logger, state, pluginsLimits, judgeFile, resolveModels,
    agentsExcerpt, patternsOf, rawSnippet,
    applyVerdict: (row, result, options) => applyVerdict(row, result, options, { store, configOf, dshHome, logger }),
  });

  /**
   * One cheap call to prove the fast judge is reachable and understood.
   *
   */
  async function probeFast(override?: FastTransportConfig): Promise<ProbeFastResult> {
    const { config } = judgeFile();
    const fast = override ?? config.fast;
    const questions: Record<string, FastQuestionSpec> = {
      reachable: {
        type: 'choice',
        instructions: 'Did this request reach a model that can answer typed questions?',
        criteria: { yes: 'the state was read', no: 'it was not', indefinido: 'cannot tell' },
      },
    };
    try {
      const asked = await askFast({
        config: fast,
        state: 'PROBE\nThis is a connectivity test from the self-improvement judge panel.',
        questions,
        fetchImpl: deps.fetchImpl,
        resolveCredential: deps.resolveCredential,
      });
      return {
        ok: true,
        model: asked.model,
        latencyMs: asked.latencyMs,
        status: asked.status,
        answers: asked.answers,
        auth: asked.auth ?? null,
      };
    } catch (error) {
      const body = errorBody(error);
      return {
        ok: false,
        status: Number(errorStatus(error)) || 0,
        problem: errorMessage(error).slice(0, 300),
        body: body !== undefined ? body.slice(0, 300) : undefined,
      };
    }
  }

  /** Promotions a person approved that no session has applied yet. */
  function pendingEntries(limit?: number): EntryRow[] {
    const rows = store.search({ status: 'pending', limit: 200 }).entries;
    rows.sort(
      (a, b) =>
        (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) ||
        String(a.first).localeCompare(String(b.first)) ||
        String(a.logged).localeCompare(String(b.logged)),
    );
    const cap = clampInt(limit, 1, 200, 20);
    return rows.slice(0, cap);
  }

  /** One store entry by id, as the judge target lookup. */
  function entryOf(id: unknown): StoreEntry | undefined {
    return store.get(String(id));
  }

  /** Entries waiting for this automatic run, and the hourly budget window. */
  const autoQueue: AutoQueueItem[] = [];
  const autoWindow: number[] = [];
  let draining = false;

  /** Whether the automatic judge is still under its hourly budget. */
  function autoAllowed(maxPerHour: number): boolean {
    const now = Date.now();
    while (autoWindow.length > 0 && now - (autoWindow[0] as number) > 3_600_000) autoWindow.shift();
    return autoWindow.length < maxPerHour;
  }

  /**
   * Queue one entry for the automatic judgment.
   *
   * The tool call returns immediately: a model call inside `learning_log` would
   * add seconds to every capture. The result arrives through `onAutoResult` when
   * the queue reaches it.
   *
   */
  function queue(id: string, sessionId?: string): { queued: boolean; reason?: string } {
    const { config } = judgeFile();
    if (config.auto?.enabled === false) return { queued: false, reason: 'automatic judgment is off' };
    // Queue only what can actually be judged: an entry queued with no judge
    // available would never come back, and the tool would claim otherwise.
    const resolved = resolveModels(config);
    const llm = typeof deps.llmOf === 'function' ? deps.llmOf() : undefined;
    const textUsable = llm !== undefined && resolved.models.length > 0;
    if (config.fast?.enabled !== true && !textUsable) {
      return { queued: false, reason: 'no judge model or fast judge configured' };
    }
    const maxPerHour = Number(config.auto?.maxPerHour) > 0 ? Number(config.auto.maxPerHour) : 20;
    if (!autoAllowed(maxPerHour)) return { queued: false, reason: `hourly budget of ${maxPerHour} reached` };
    autoWindow.push(Date.now());
    autoQueue.push({ id: String(id), sessionId });
    void drainAuto();
    return { queued: true };
  }

  /** Drain the automatic judgment queue one entry at a time. */
  async function drainAuto() {
    if (draining) return;
    draining = true;
    try {
      while (autoQueue.length > 0) {
        const item = autoQueue[0] as AutoQueueItem;
        const result = await judge({ ids: [item.id], limit: 1, sessionId: item.sessionId });
        if (result.busy === true) {
          // A person is judging by hand; try again shortly instead of dropping it.
          await new Promise((resolve) => setTimeout(resolve, 5000));
          continue;
        }
        autoQueue.shift();
        if (typeof deps.onAutoResult === 'function') {
          try {
            deps.onAutoResult(item, result);
          } catch (error) {
            logger?.warn?.(`auto judge callback failed: ${errorMessage(error)}`);
          }
        }
      }
    } finally {
      draining = false;
    }
  }

  /** Queue length, for tests and for the panel's health line. */
  function autoState() {
    return { pending: autoQueue.length, draining };
  }

  /** Current run state for the panel and for a page that was just reloaded. */
  function status() {
    return {
      running: state.running,
      startedAt: state.startedAt ?? null,
      finishedAt: state.finishedAt ?? null,
      lastResult: state.lastResult ?? null,
    };
  }

  /**
   * Start a judgment without holding the HTTP request open.
   *
   * The model calls can take minutes. The route returns as soon as the run is
   * admitted; the panel polls `status()` and reads `lastResult` when it is done.
   *
   */
  async function start(request: JudgeRequest = {}): Promise<JudgeRunResult> {
    if (state.running) return { ok: false, busy: true, problem: 'a judgment is already running', status: status() };
    const promise = judge(request);
    if ((state.running as boolean) !== true) {
      const result = await promise;
      state.lastResult = result;
      return { ...result, started: false, status: status() };
    }
    promise
      .then((result) => {
        state.lastResult = result;
      })
      .catch((error) => {
        state.lastResult = { ok: false, problem: errorMessage(error) };
      });
    return {
      ok: true,
      started: true,
      running: true,
      startedAt: state.startedAt ?? Date.now(),
      max: pluginsLimits().maxEntriesPerRun,
      status: status(),
    };
  }

  /**
   * Review rules that were already accepted. One text generation per rule; the
   * caller decides whether to apply the decisions or stage them.
   *
   */
  async function reviewRules(request: { items?: RuleReviewItem[] } = {}): Promise<ReviewRulesResult> {
    const { config } = judgeFile();
    const limits = pluginsLimits();
    const { models } = resolveModels(config);
    const llm = typeof deps.llmOf === 'function' ? deps.llmOf() : undefined;
    if (llm === undefined || models.length === 0) return { ok: false, problem: 'no text model is available for the review' };
    const items = Array.isArray(request.items) ? request.items.slice(0, 50) : [];
    const model = models[0] as JudgeModelSelection;
    const label = `${model.provider}/${model.id}`;
    const results: ReviewRuleResult[] = [];
    for (const item of items) {
      try {
        const answer = await askJudgeModel({
          llm,
          provider: model.provider,
          model: model.id,
          reasoningEffort: model.reasoningEffort,
          system: RULE_REVIEW_PROMPT,
          user: buildRuleReviewMessage(item),
          maxTokens: limits.maxOutputTokens,
          timeoutMs: limits.timeoutMs,
        });
        const parsed = parseRuleReview(answer.text);
        results.push(parsed.ok ? { ...parsed, id: item.id, model: label } : { id: item.id, ok: false, model: label, problem: parsed.problem });
      } catch (error) {
        results.push({ id: item.id, ok: false, model: label, problem: errorMessage(error).slice(0, 300) });
      }
    }
    return { ok: true, results, model: label };
  }

  /**
   * Classify one failure investigation.
   *
   * This is the text judge called with a different question: the finding is
   * already written, and what is missing is who owes the next move. The model is
   * the same one the judge already selected, unless the investigation block names
   * its own provider and model. A failure or a malformed answer is not fatal: it
   * comes back as `{ok: false}` and the caller falls back to the nudge.
   *
   */
  async function judgeInvestigation(request: JudgeInvestigationRequest = {}): Promise<JudgeInvestigationResult> {
    const limits = pluginsLimits();
    if (!limits.enabled) return { ok: false, problem: 'the judge is turned off in the plugin settings' };
    const { config } = judgeFile();
    const { models } = resolveModels(config);
    const llm = typeof deps.llmOf === 'function' ? deps.llmOf() : undefined;
    if (llm === undefined) return { ok: false, problem: 'no model service is mounted in this composition' };
    const chosen = investigationModel(models[0], request);
    if (chosen === undefined) {
      return { ok: false, problem: 'no judge model: choose one in the panel, or set a default model in DSH' };
    }
    const label = `${chosen.provider}/${chosen.id}`;
    try {
      const answer = await askJudgeModel({
        llm,
        provider: chosen.provider,
        model: chosen.id,
        sessionId: request.sessionId,
        reasoningEffort: chosen.reasoningEffort,
        system: INVESTIGATION_PROMPT,
        user: buildInvestigationMessage(request.investigation ?? '', request.case ?? {}),
        maxTokens: limits.maxOutputTokens,
        timeoutMs: limits.timeoutMs,
      });
      const parsed = parseInvestigationVerdict(answer.text);
      const problem = parsed.ok
        ? undefined
        : answer.finish === 'length'
          ? `answer truncated at ${limits.maxOutputTokens} tokens (finish=length)`
          : parsed.problem;
      appendJudgeLog(store.dir, {
        at: nowIso(),
        stage: 'investigation',
        model: label,
        result: parsed.ok ? 'answered' : 'error',
        verdict: parsed.ok ? parsed.verdict : undefined,
        confidence: parsed.ok ? round(parsed.confidence) : undefined,
        problem,
        finish: answer.finish,
        attempts: 1,
        textChars: String(answer.text ?? '').length,
        ...(parsed.ok ? {} : { raw: rawSnippet(parsed.raw ?? answer.text) }),
      });
      if (!parsed.ok) return { ok: false, model: label, problem };
      return { ...parsed, model: label };
    } catch (error) {
      appendJudgeLog(store.dir, {
        at: nowIso(),
        stage: 'investigation',
        model: label,
        result: 'error',
        problem: errorMessage(error).slice(0, 300),
        attempts: 1,
      });
      return { ok: false, model: label, problem: errorMessage(error).slice(0, 300) };
    }
  }

  return {
    judge,
    start,
    status,
    reviewRules,
    judgeInvestigation,
    probeFast,
    config: judgeFile,
    resolveModels,
    pendingEntries,
    entryOf,
    queue,
    autoState,
  };
}
export { FAST_QUESTIONS, composeVerdict, buildFastState, parseVerdict };
export { aggregate as aggregateVerdicts } from './verdict.js';
