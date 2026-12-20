/**
 * Judge model catalogue helpers: listing provider models, resolving the
 * models stage 2 will call, and picking the model one investigation
 * verdict is asked of.
 *
 * @module dsh-self-improvement/judge/models
 */

import { errorMessage } from './clamp.js';
import type { JudgeLlmService } from './llm.js';
import type { FastTransportConfig, NormalizedAnswer } from './fast.js';
import type { JudgeFileConfig } from './settings.js';
import type { RuleReviewItem } from './prompt.js';
import type { JudgeRequest, JudgeRunResult, JudgeStatus } from './verdict.js';
import type { ConfigShape, EntryRow, LoggerLike, StoreEntry, StoreLike } from '../types.js';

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

/**
 * The models stage 2 will call: the configured list, or the DSH default.
 *
 */
export function resolveJudgeModels(
  config: JudgeFileConfig,
  defaultModelOf?: () => DefaultModelSelection | undefined | null,
): { models: JudgeModelSelection[]; source: string } {
  if (Array.isArray(config.models) && config.models.length > 0) {
    return { models: config.models.map((model) => ({ provider: model.provider, id: model.id })), source: 'configured' };
  }
  const selection = typeof defaultModelOf === 'function' ? defaultModelOf() : undefined;
  if (selection !== undefined && selection !== null && selection.provider && selection.model) {
    return {
      models: [{ provider: selection.provider, id: selection.model }],
      source: 'default',
    };
  }
  return { models: [], source: 'none' };
}

/**
 * The model one investigation verdict is asked of.
 *
 * The investigation block wins when it names a provider or a model, and the
 * judge's own selection fills whatever it leaves empty. An override that keeps
 * the judge's pair also keeps its reasoning effort.
 *
 */
export function investigationModel(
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
      // Call the method on the service object: the host implementation reads its own registry through `this`.
      if (typeof llm.listModels !== 'function') throw new Error('llm.listModels is not available');
      const models = await llm.listModels(provider.id);
      entry.models = (models ?? []).map((model) => ({ id: model.id, name: model.name ?? model.id }));
    } catch (error) {
      entry.problem = errorMessage(error).slice(0, 200);
    }
    out.push(entry);
  }
  return out;
}
