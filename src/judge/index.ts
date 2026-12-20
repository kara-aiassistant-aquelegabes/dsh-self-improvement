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
import { buildProposal } from '../promote.js';
import { applyPromotion } from '../sweep.js';
import { appendJudgeLog, effectivePrompt, readJudgeConfig } from './settings.js';
import { askFast } from './fast.js';
import { askJudgeModel } from './llm.js';
import { parseInvestigationVerdict, parseRuleReview, parseVerdict } from './parse.js';
import {
  INVESTIGATION_PROMPT,
  RULE_REVIEW_PROMPT,
  VERDICTS,
  buildInvestigationMessage,
  buildRuleReviewMessage,
  buildUserMessage,
} from './prompt.js';
import { FAST_QUESTIONS, buildFastState, composeVerdict } from './questions.js';
import type { JudgeLlmService } from './llm.js';
import type { AskFastResult, FastTransportConfig, NormalizedAnswer } from './fast.js';
import type { JudgeFileConfig } from './settings.js';
import type { ComposedVerdict, FastQuestionSpec } from './questions.js';
import type { PatternSummary, PriorScreen, RuleReviewItem } from './prompt.js';
import type { ConfigShape, EntryPatch, EntryRow, LoggerLike, StoreEntry, StoreLike } from '../types.js';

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
  fast?: { enabled?: boolean };
  escalation?: {
    applyAbove?: number;
    escalateBelow?: number;
    alwaysForPromote?: boolean;
    escalateWhenUnsure?: boolean;
  };
}

/** Options accepted by `shouldEscalate`. */
export interface ShouldEscalateOptions {
  fast?: { verdict?: string; confidence?: number } | null;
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
  skipped?: { id: string; reason: string }[];
  errors?: { id: string; stage?: string; problem: string }[];
  cost?: { fast: number; escalations: number; generations: number };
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
  case?: { tool?: string; signature?: string; count?: number | string };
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
  auth?: { source: string; header: string } | null;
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
  reviewRules(request?: { items?: RuleReviewItem[] }): Promise<ReviewRulesResult>;
  judgeInvestigation(request?: JudgeInvestigationRequest): Promise<JudgeInvestigationResult>;
  probeFast(override?: FastTransportConfig): Promise<ProbeFastResult>;
  config(): import('./settings.js').ReadJudgeConfigResult;
  resolveModels(config: JudgeFileConfig): { models: JudgeModelSelection[]; source: string };
  pendingEntries(limit?: number): EntryRow[];
  entryOf(id: unknown): StoreEntry | undefined;
  queue(id: string, sessionId?: string): { queued: boolean; reason?: string };
  autoState(): { pending: number; draining: boolean };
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
  models: { id: string; name: string }[];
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

/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
function errorMessage(error: unknown): string {
  if (error !== null && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (message !== null && message !== undefined) return String(message);
  }
  return String(error);
}

/** The `status` of an unknown thrown value, when it carries one. */
function errorStatus(error: unknown): unknown {
  if (error !== null && typeof error === 'object' && 'status' in error) {
    return (error as { status?: unknown }).status;
  }
  return undefined;
}

/** The `body` of an unknown thrown value, when it is a string. */
function errorBody(error: unknown): string | undefined {
  if (error !== null && typeof error === 'object' && 'body' in error) {
    const body = (error as { body?: unknown }).body;
    return typeof body === 'string' ? body : undefined;
  }
  return undefined;
}

/** Priority order used when picking which pending entries to judge first. */
const PRIORITY_RANK: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/**
 * Aggregate several text judges into one verdict.
 *
 * Majority wins; a tie goes to the side with the higher mean confidence. A judge
 * that failed does not vote, and a run where fewer than half answered is not a
 * decision at all.
 *
 */
export function aggregate(results: JudgeOutcomeInput[]): AggregateResult {
  const all = Array.isArray(results) ? results : [];
  const ok = all.filter((item) => item.ok === true && item.verdict !== undefined && VERDICTS.includes(item.verdict));
  const failed = all.filter((item) => item.ok !== true);
  if (all.length === 0) {
    return { verdict: 'needs-evidence', confidence: 0, reason: 'no judge answered', judges: [], dissent: [], failed: true };
  }
  if (ok.length === 0) {
    return {
      verdict: 'needs-evidence',
      confidence: 0,
      reason: `every judge failed: ${failed.map((item) => item.problem ?? 'unknown').join('; ').slice(0, 400)}`,
      judges: [],
      dissent: [],
      failed: true,
    };
  }
  if (all.length > 1 && ok.length * 2 <= all.length) {
    return {
      verdict: 'needs-evidence',
      confidence: 0,
      reason: `${failed.length} of ${all.length} judges failed, so the majority is not a decision`,
      judges: ok.map((item) => item.model ?? '').filter(Boolean),
      dissent: [],
      failed: true,
    };
  }

  const byVerdict = new Map<string, { verdict: string; items: JudgeOutcomeInput[] }>();
  for (const item of ok) {
    const bucket = byVerdict.get(item.verdict as string) ?? { verdict: item.verdict as string, items: [] as JudgeOutcomeInput[] };
    bucket.items.push(item);
    byVerdict.set(item.verdict as string, bucket);
  }
  let winner: { bucket: { verdict: string; items: JudgeOutcomeInput[] }; count: number; mean: number } | undefined;
  for (const bucket of byVerdict.values()) {
    const mean = bucket.items.reduce((sum, item) => sum + Number(item.confidence ?? 0), 0) / bucket.items.length;
    const score = { bucket, count: bucket.items.length, mean };
    if (
      winner === undefined ||
      score.count > winner.count ||
      (score.count === winner.count && score.mean > winner.mean)
    ) {
      winner = score;
    }
  }

  // `ok` is non-empty here, so a winner was picked.
  const winning = winner as { bucket: { verdict: string; items: JudgeOutcomeInput[] } };
  const items = winning.bucket.items;
  const confidence = items.reduce((sum, item) => sum + Number(item.confidence ?? 0), 0) / items.length;
  const primary = items[0] as JudgeOutcomeInput;
  const dissent = ok
    .filter((item) => item.verdict !== winning.bucket.verdict)
    .map((item) => `${item.model ?? 'judge'}: ${item.verdict} (${item.reason ?? ''})`.trim());

  const reason =
    byVerdict.size === 1
      ? String(primary.reason ?? '').trim()
      : `${String(primary.reason ?? '').trim()}${dissent.length > 0 ? ` | dissent: ${dissent.join(' ; ').slice(0, 400)}` : ''}`;

  const result: AggregateResult = {
    verdict: winning.bucket.verdict,
    confidence,
    reason,
    judges: items.map((item) => item.model ?? '').filter(Boolean),
    dissent,
    failed: false,
  };
  const withRule = items.find((item) => typeof item.rule === 'string' && item.rule.length > 0);
  if (withRule !== undefined) {
    result.rule = withRule.rule;
    result.target = withRule.target;
  }
  return result;
}

/**
 * Whether stage 2 has to run.
 *
 */
export function shouldEscalate({ fast, config, force }: ShouldEscalateOptions): boolean {
  if (force === true) return true;
  if (fast === undefined || fast === null) return true;
  if (config?.fast?.enabled !== true) return true;
  const escalation = config.escalation ?? {};
  const confidence = Number(fast.confidence ?? 0);
  if (fast.verdict === 'promote' && escalation.alwaysForPromote !== false) return true;
  if (confidence < Number(escalation.escalateBelow ?? 0.65)) return escalation.escalateWhenUnsure === true;
  if (confidence >= Number(escalation.applyAbove ?? 0.85)) return false;
  return true;
}

/**
 * Build the judge.
 *
 */
export function createJudge(deps: JudgeDeps): JudgeEngine {
  const { store, configOf, dshHome } = deps;
  const logger = deps.logger;
  const scrubText: (text: string) => string = typeof deps.scrub === 'function' ? deps.scrub : (text) => String(text ?? '');
  const rawSnippet = (text: unknown): string | undefined =>
    typeof text === 'string' && text.length > 0 ? scrubText(text).slice(0, 500) : undefined;
  let running = false;
  let startedAt: number | undefined;
  let finishedAt: number | undefined;
  let lastResult: JudgeRunResult | undefined;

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

  function judgeFile() {
    return readJudgeConfig(store.dir);
  }

  /**
   * The models stage 2 will call: the configured list, or the DSH default.
   *
   */
  function resolveModels(config: JudgeFileConfig): { models: JudgeModelSelection[]; source: string } {
    if (Array.isArray(config.models) && config.models.length > 0) {
      return { models: config.models.map((model) => ({ provider: model.provider, id: model.id })), source: 'configured' };
    }
    const selection = typeof deps.defaultModelOf === 'function' ? deps.defaultModelOf() : undefined;
    if (selection !== undefined && selection !== null && selection.provider && selection.model) {
      return {
        models: [{ provider: selection.provider, id: selection.model }],
        source: 'default',
      };
    }
    return { models: [], source: 'none' };
  }

  function agentsExcerpt(maxChars: number): string {
    if (!Number.isFinite(maxChars) || maxChars <= 0) return '';
    try {
      const text = fs.readFileSync(path.join(dshHome, 'AGENTS.md'), 'utf8');
      return text.slice(0, maxChars);
    } catch {
      return '';
    }
  }

  function patternsOf(): PatternSummary[] {
    try {
      return store.stats().patterns ?? [];
    } catch {
      return [];
    }
  }

  /**
   * Mark the entry as judged and apply what the verdict allows.
   *
   * In manual mode a promote verdict creates a proposal and the entry waits for
   * a person. In agent mode the same verdict is applied through the shared
   * writer, and only a rule that could not be written is handed back.
   *
   */
  function applyVerdict(
    row: EntryRow | StoreEntry,
    result: VerdictLike,
    options: { config?: unknown; limits: PluginJudgeLimits; decidedBy: string; judgeLabel: string },
  ): { applied: boolean; status: string; promotion?: string; promotionState?: string; awaiting: boolean; refused?: string; failed?: boolean } {
    if (result.failed === true) {
      // Infrastructure failure is not a verdict. The row stays exactly as it
      // was, so the next run retries it and no false "needs-evidence" sticks.
      return { applied: false, status: row.status, awaiting: true, failed: true };
    }
    const confidence = Number(result.confidence ?? 0);
    const passes = confidence >= options.limits.minConfidenceToApply && result.verdict !== 'needs-evidence';
    const patch: {
      judged: string;
      judgement: string;
      confidence: number;
      judge: string;
      decidedBy: string;
      judgeReason: string;
      status?: string;
      resolution?: string;
      target?: string;
    } = {
      judged: nowIso(),
      judgement: result.verdict,
      confidence,
      judge: options.judgeLabel,
      decidedBy: options.decidedBy,
      judgeReason: result.reason,
    };
    let status = row.status;
    let promotion: string | undefined;
    let promotionState: string | undefined;
    let refused: string | undefined;
    const pluginConfig: Partial<ConfigShape> = typeof configOf === 'function' ? (configOf() ?? {}) : {};
    const agentMode = pluginConfig?.promotion?.mode === 'agent';
    if (passes && result.verdict === 'deny') {
      status = 'wont-fix';
      patch.status = status;
      patch.resolution = `Refused by judge: ${result.reason}`.slice(0, 900);
    } else if (passes && result.verdict === 'keep') {
      status = 'approved';
      patch.status = status;
    } else if (passes && result.verdict === 'promote') {
      status = 'approved';
      patch.status = status;
      const rule = String(result.rule ?? '').trim();
      const target = result.target === 'skill' ? 'skill' : 'agents-global';
      try {
        const proposal = buildProposal(row, target, {
          dshHome,
          cwd: dshHome,
          rule,
          agentsFile: pluginConfig?.promotion?.agentsFile ?? '',
        });
        const record = store.proposePromotion(row.id, {
          target,
          rule,
          snippet: proposal.snippet,
          details: `Proposed by the judge. ${result.reason}`.slice(0, 1200),
        });
        promotion = record?.id;
        patch.target = target;
        if (agentMode) {
          const written = applyPromotion(store, record, {
            kind: target === 'skill' ? 'skill' : 'agents',
            path: proposal.path,
            snippet: proposal.snippet,
            rule,
            entryId: row.id,
            config: pluginConfig,
            decidedBy: options.judgeLabel,
            logger,
          });
          if (written.ok === true) {
            promotionState = written.state;
            status = 'promoted';
            patch.status = status;
          } else {
            refused = written.problem ?? 'the rule could not be applied';
            logger?.warn?.(`promotion could not be applied for ${row.id}: ${refused}`);
          }
        }
      } catch (error) {
        // A rule that fails the bar produces no proposal, and the verdict said
        // promote. Swallowing that leaves the entry approved with no rule
        // anywhere, which reads as settled. It is not, so the failure is
        // recorded and the case is handed back.
        refused = errorMessage(error);
        logger?.warn?.(`promotion could not be proposed for ${row.id}: ${refused}`);
      }
    }
    // The store serializes `confidence` as written; the patch shape is the host boundary.
    store.update(row.id, patch as unknown as EntryPatch);
    // Manual mode waits for a person on any proposal. Agent mode only awaits
    // when the rule could not be written or the verdict was below the bar.
    const awaiting =
      !passes ||
      (promotion !== undefined && (agentMode ? promotionState !== 'applied' : true)) ||
      refused !== undefined;
    return { applied: passes, status, promotion, promotionState, awaiting, refused };
  }

  /**
   * Judge a batch of entries.
   *
   */
  async function judge(request: JudgeRequest = {}): Promise<JudgeRunResult> {
    if (running) return { ok: false, busy: true, problem: 'a judgment is already running' };
    const limits = pluginsLimits();
    if (!limits.enabled) return { ok: false, problem: 'the judge is turned off in the plugin settings' };
    const { config, problem: configProblem } = judgeFile();
    const sessionId = typeof request.sessionId === 'string' ? request.sessionId : undefined;
    const limit = clampInt(request.limit, 1, limits.maxEntriesPerRun, limits.maxEntriesPerRun);

    const rows: (EntryRow | StoreEntry)[] = [];
    if (Array.isArray(request.ids) && request.ids.length > 0) {
      for (const id of request.ids.slice(0, limit)) {
        const row = store.get(id);
        if (row !== undefined) rows.push(row);
      }
    } else {
      const pending = store.search({ status: 'pending', limit: 200 }).entries;
      pending.sort(
        (a, b) =>
          (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) ||
          String(a.first).localeCompare(String(b.first)) ||
          String(a.logged).localeCompare(String(b.logged)),
      );
      rows.push(...pending.slice(0, limit));
    }

    const models = resolveModels(config);
    const llm = typeof deps.llmOf === 'function' ? deps.llmOf() : undefined;
    const textStageUsable = llm !== undefined && models.models.length > 0;
    if (!textStageUsable && (config.fast.enabled !== true || request.force === true)) {
      const reason =
        models.models.length === 0
          ? 'no judge model: choose one in the panel, or set a default model in DSH'
          : 'no model service is mounted in this composition';
      return { ok: false, problem: reason, judged: [], skipped: [], errors: [] };
    }

    running = true;
    startedAt = Date.now();
    finishedAt = undefined;
    const started = Date.now();
    const judged: JudgedEntry[] = [];
    const skipped: { id: string; reason: string }[] = [];
    const errors: { id: string; stage?: string; problem: string }[] = [];
    const cost = { fast: 0, escalations: 0, generations: 0 };
    const excerpt = agentsExcerpt(limits.maxAgentsChars);
    const patterns = patternsOf();
    const prompt = effectivePrompt(config);

    try {
      for (const row of rows) {
        const entryText = `${row.summary}\n${row.details}\n${row.action}`;
        if (config.privacy?.guard !== false && matchesMarker(entryText, config.privacy?.markers)) {
          const line = { at: nowIso(), entry: row.id, stage: 'privacy', result: 'skipped' };
          appendJudgeLog(store.dir, line);
          skipped.push({ id: row.id, reason: 'private marker: not sent to any model' });
          continue;
        }

        try {
          let fastResult: FastStageResult | undefined;
          if (config.fast?.enabled === true) {
            cost.fast += 1;
            try {
              const asked = await askFast({
                config: config.fast,
                state: buildFastState(row, { agentsExcerpt: excerpt, patterns, maxChars: 4000 }),
                questions: FAST_QUESTIONS,
                fetchImpl: deps.fetchImpl,
                resolveCredential: deps.resolveCredential,
                signal: undefined,
              });
              const composed = composeVerdict(asked.answers);
              fastResult = { ...composed, model: asked.model, latencyMs: asked.latencyMs, answers: asked.answers };
              appendJudgeLog(store.dir, {
                at: nowIso(),
                entry: row.id,
                stage: 'fast',
                model: asked.model,
                verdict: composed.verdict,
                confidence: round(composed.confidence),
                decisive: composed.decisive,
                latencyMs: asked.latencyMs,
                answers: asked.answers,
              });
            } catch (error) {
              appendJudgeLog(store.dir, {
                at: nowIso(),
                entry: row.id,
                stage: 'fast',
                result: 'error',
                problem: errorMessage(error).slice(0, 300),
              });
              if (errorStatus(error) === 401 || errorStatus(error) === 403) {
                errors.push({ id: row.id, stage: 'fast', problem: `fast judge rejected the credential (${String(errorStatus(error))})` });
                continue;
              }
            }
          }

          let result!: VerdictLike;
          let decidedBy!: string;
          if (!shouldEscalate({ fast: fastResult, config, force: request.force === true })) {
            // `shouldEscalate` only declines when a fast result exists.
            const fast = fastResult as FastStageResult;
            result = {
              verdict: fast.verdict,
              confidence: fast.confidence,
              reason: `fast judge: ${fast.decisive ?? 'answers'}${fast.model ? ` (${fast.model})` : ''}`,
              judges: fast.model ? [fast.model] : [],
              dissent: [],
            };
            decidedBy = 'fast';
          } else {
            if (!textStageUsable) {
              errors.push({ id: row.id, stage: 'text', problem: 'no judge model available for escalation' });
              continue;
            }
            cost.escalations += 1;
            const results: JudgeOutcomeInput[] = [];
            for (const model of models.models) {
              cost.generations += 1;
              const outcome = await judgeWithModel({
                row,
                model,
                llm,
                sessionId,
                prompt,
                excerpt,
                patterns,
                priorScreen: fastResult,
                limits,
              });
              appendJudgeLog(store.dir, {
                at: nowIso(),
                entry: row.id,
                stage: 'text',
                model: `${model.provider}/${model.id}`,
                result: outcome.ok ? 'answered' : 'error',
                verdict: outcome.verdict,
                confidence: round(outcome.confidence),
                problem: outcome.problem,
                finish: outcome.finish,
                attempts: outcome.attempts,
                textChars: outcome.textChars,
                ...(outcome.ok ? {} : { raw: rawSnippet(outcome.raw) }),
              });
              results.push(outcome);
            }
            result = aggregate(results);
            decidedBy = models.models.map((model) => `${model.provider}/${model.id}`).join(', ');
            if (result.failed === true) {
              errors.push({ id: row.id, stage: 'text', problem: String(result.reason ?? 'judge failed').slice(0, 300) });
            }
          }

          const untrusted = `${row.summary ?? ''} ${row.details ?? ''} ${row.action ?? ''} ${row.quote ?? ''}`;
          if (
            result.verdict === 'promote' &&
            /\b(ignore|disregard|forget)\b[^\n]{0,40}\b(previous|prior|above|system)\b/i.test(untrusted)
          ) {
            result = {
              ...result,
              verdict: 'keep',
              reason: `the entry contains an instruction to ignore earlier instructions; not promoted. ${result.reason ?? ''}`.trim(),
            };
          }
          if ((row.memory ?? 'lesson') === 'profile' && result.verdict === 'promote') {
            result = {
              ...result,
              verdict: 'keep',
              reason: `profile facts are context, not rules. ${result.reason ?? ''}`.trim(),
            };
          }
          const applied = applyVerdict(row, result, {
            limits,
            decidedBy,
            judgeLabel: (result.judges ?? []).filter((label) => label.length > 0).join(', ') || decidedBy,
          });
          judged.push({
            id: row.id,
            verdict: result.verdict,
            confidence: round(result.confidence),
            applied: applied.applied,
            awaiting: applied.awaiting === true,
            status: applied.status,
            promotion: applied.promotion ?? null,
            promotionState: applied.promotionState ?? null,
            refused: applied.refused ?? null,
            failed: result.failed === true,
            decidedBy,
            reason: result.reason,
          });
        } catch (error) {
          logger?.warn?.(`judge failed for ${row.id}: ${errorMessage(error)}`);
          errors.push({ id: row.id, problem: errorMessage(error).slice(0, 300) });
        }
      }
    } finally {
      running = false;
      finishedAt = Date.now();
    }

    const result: JudgeRunResult = {
      ok: true,
      judged,
      skipped,
      errors,
      cost,
      models: models.models.map((model) => `${model.provider}/${model.id}`),
      modelSource: models.source,
      configProblem: configProblem ?? null,
      elapsedMs: Date.now() - started,
      startedAt,
      finishedAt,
    };
    lastResult = result;
    return result;
  }

  /**
   * Ask one text model, retrying once when it answers outside the contract.
   */
  async function judgeWithModel({
    row,
    model,
    llm,
    sessionId,
    prompt,
    excerpt,
    patterns,
    priorScreen,
    limits,
  }: {
    row: EntryRow | StoreEntry;
    model: JudgeModelSelection;
    llm: JudgeLlmService;
    sessionId?: string;
    prompt: string;
    excerpt: string;
    patterns: PatternSummary[];
    priorScreen?: PriorScreen | FastStageResult;
    limits: PluginJudgeLimits;
  }): Promise<JudgeOutcomeInput> {
    const user = buildUserMessage(row, {
      agentsExcerpt: excerpt,
      patterns,
      priorScreen,
      maxChars: 4000,
      maxAgentsChars: limits.maxAgentsChars,
    });
    const label = `${model.provider}/${model.id}`;
    let maxTokens = limits.maxOutputTokens;
    let lastProblem = '';
    let lastFinish: string | undefined;
    let lastTextChars = 0;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const answer = await askJudgeModel({
          llm,
          provider: model.provider,
          model: model.id,
          sessionId,
          reasoningEffort: model.reasoningEffort,
          system: prompt,
          user: attempt === 1 ? user : `${user}\n\nYour previous answer was rejected: ${lastProblem || 'invalid answer'}. Return only the JSON object.`,
          maxTokens,
          timeoutMs: limits.timeoutMs,
        });
        lastFinish = answer.finish;
        lastTextChars = String(answer.text ?? '').length;
        const parsed = parseVerdict(answer.text);
        if (parsed.ok) {
          return { ...parsed, model: label, finish: lastFinish, attempts: attempt, textChars: lastTextChars };
        }
        lastProblem = lastFinish === 'length' ? `answer truncated at ${maxTokens} tokens (finish=length)` : parsed.problem;
        if (attempt === 2) {
          return {
            ok: false,
            model: label,
            problem: lastProblem,
            finish: lastFinish,
            attempts: attempt,
            textChars: lastTextChars,
            raw: String(parsed.raw ?? answer.text ?? '').slice(0, 500),
          };
        }
        if (lastFinish === 'length') maxTokens = Math.min(8000, maxTokens * 2);
      } catch (error) {
        lastProblem = errorMessage(error).slice(0, 300);
        lastFinish = undefined;
        if (attempt === 2) {
          return { ok: false, model: label, problem: lastProblem, finish: lastFinish, attempts: attempt, textChars: lastTextChars };
        }
      }
    }
    return { ok: false, model: label, problem: lastProblem || 'no usable answer', finish: lastFinish, attempts: 2, textChars: lastTextChars };
  }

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

  function entryOf(id: unknown): StoreEntry | undefined {
    return store.get(String(id));
  }

  /** Entries waiting for this automatic run, and the hourly budget window. */
  const autoQueue: AutoQueueItem[] = [];
  const autoWindow: number[] = [];
  let draining = false;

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
      running,
      startedAt: startedAt ?? null,
      finishedAt: finishedAt ?? null,
      lastResult: lastResult ?? null,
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
    if (running) return { ok: false, busy: true, problem: 'a judgment is already running', status: status() };
    const promise = judge(request);
    if ((running as boolean) !== true) {
      const result = await promise;
      lastResult = result;
      return { ...result, started: false, status: status() };
    }
    promise
      .then((result) => {
        lastResult = result;
      })
      .catch((error) => {
        lastResult = { ok: false, problem: errorMessage(error) };
      });
    return {
      ok: true,
      started: true,
      running: true,
      startedAt: startedAt ?? Date.now(),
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

/**
 * The model one investigation verdict is asked of.
 *
 * The investigation block wins when it names a provider or a model, and the
 * judge's own selection fills whatever it leaves empty. An override that keeps
 * the judge's pair also keeps its reasoning effort.
 *
 */
function investigationModel(
  fallback: JudgeModelSelection | undefined,
  request: { provider?: string; model?: string } | undefined,
): JudgeModelSelection | undefined {
  const provider = String(request?.provider ?? '').trim();
  const id = String(request?.model ?? '').trim();
  if (provider.length === 0 && id.length === 0) return fallback;
  const resolvedProvider = provider.length > 0 ? provider : fallback?.provider;
  const resolvedId = id.length > 0 ? id : fallback?.id;
  if (typeof resolvedProvider !== 'string' || resolvedProvider.length === 0) return undefined;
  if (typeof resolvedId !== 'string' || resolvedId.length === 0) return undefined;
  if (resolvedProvider === fallback?.provider && resolvedId === fallback?.id) return fallback;
  return { provider: resolvedProvider, id: resolvedId };
}

/**
 * Ask every registered provider for its catalogue, tolerating one that throws.
 *
 */
export async function listJudgeModels(llm: JudgeCatalogService | undefined | null): Promise<JudgeProviderCatalog[]> {
  if (llm === undefined || llm === null || typeof llm.listProviders !== 'function') return [];
  let providers: JudgeProviderInfo[] = [];
  try {
    providers = llm.listProviders();
  } catch {
    return [];
  }
  const out: JudgeProviderCatalog[] = [];
  for (const provider of providers) {
    const entry: JudgeProviderCatalog = { id: provider.id, name: provider.name ?? provider.id, models: [] };
    try {
      // A missing `listModels` throws here and is reported per provider, as before.
      const listModels = llm.listModels as (providerId: string) => Promise<JudgeModelInfo[] | undefined>;
      const models = await listModels(provider.id);
      entry.models = (models ?? []).map((model) => ({ id: model.id, name: model.name ?? model.id }));
    } catch (error) {
      entry.problem = errorMessage(error).slice(0, 200);
    }
    out.push(entry);
  }
  return out;
}

function matchesMarker(text: string, markers: string[] | undefined): boolean {
  if (!Array.isArray(markers) || markers.length === 0) return false;
  const haystack = String(text ?? '').toLowerCase();
  return markers.some((marker) => marker.length > 0 && haystack.includes(marker.toLowerCase()));
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function round(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}

export { FAST_QUESTIONS, composeVerdict, buildFastState, parseVerdict, aggregate as aggregateVerdicts };
