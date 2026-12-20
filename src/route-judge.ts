/**
 * Judge routes for the panel: the GET /judge status read and the POST /judge
 * operations, extracted as status/payload functions so the dispatch in
 * route.ts stays small.
 *
 * @module dsh-self-improvement/route-judge
 */

import { readJudgeLog } from './judge/log.js';
import { writeJudgeConfig } from './judge/settings.js';
import type { JudgeFileConfig } from './judge/settings.js';
import { DEFAULT_PROMPT } from './judge/prompt.js';
import type { RuleReviewItem } from './judge/prompt.js';
import type { ReviewRulesResult as JudgeReviewRulesResult } from './judge/index.js';
import type { RouteDeps } from './route.js';
import type { ConfigShape } from './types.js';

/** Resolve the effective configuration from a function or a plain object. */
function configOf(deps: RouteDeps): ConfigShape {
  if (typeof deps.config === 'function') return deps.config();
  // A missing object reads as an empty configuration; every access below is
  // optional-chained, exactly as the untyped handler behaved.
  return deps.config ?? ({} as ConfigShape);
}

/** Judge config file shape the route reads and rewrites. */
export type JudgeConfigFile = JudgeFileConfig;

/** Result of a judge rule review pass, as the judge engine reports it. */
export type ReviewRulesResult = JudgeReviewRulesResult;

/** Result of one judge run. */
export interface JudgeRunResult {
  busy?: boolean;
  ok?: boolean;
  problem?: string;
}

/** Judge surface the routes call. */
export interface RouteJudge {
  config(): { config: JudgeFileConfig; source: string; problem?: string };
  resolveModels(config: unknown): { models: unknown[]; source: string };
  status?: () => object;
  probeFast(fast: unknown): Promise<unknown>;
  start?(request: { ids?: string[]; limit?: number; force?: boolean }): Promise<JudgeRunResult>;
  judge(request: { ids?: string[]; limit?: number; force?: boolean }): Promise<JudgeRunResult>;
  reviewRules?(request: { items?: RuleReviewItem[] }): Promise<JudgeReviewRulesResult>;
}

/** Judge status for GET /judge: config, resolved models, limits and recent log. */
export async function judgeStatus(deps: RouteDeps): Promise<{ status: number; payload: unknown }> {
  if (deps.judge === undefined) {
    return { status: 503, payload: { error: { code: 'unsupported', message: 'the judge is not mounted in this composition' } } };
  }
  const read = deps.judge.config();
  const config = configOf(deps);
  const models = await (typeof deps.judgeModels === 'function' ? deps.judgeModels() : Promise.resolve([]));
  const resolved = deps.judge.resolveModels(read.config);
  return {
    status: 200,
    payload: {
      enabled: config.judge?.enabled !== false,
      config: read.config,
      source: read.source,
      problem: read.problem ?? null,
      defaultPrompt: DEFAULT_PROMPT,
      defaultModel: (typeof deps.defaultModel === 'function' ? deps.defaultModel() : null) ?? null,
      resolved: { models: resolved.models, source: resolved.source },
      providers: models,
      limits: config.judge ?? {},
      ...(typeof deps.judge.status === 'function' ? deps.judge.status() : {}),
      log: readJudgeLog(deps.store.dir, 6),
    },
  };
}

/** POST /judge ops: save, reset-prompt, probe-fast and run. */
export async function judgeOp(deps: RouteDeps, body: Record<string, unknown>): Promise<{ status: number; payload: unknown }> {
  if (deps.judge === undefined) {
    return { status: 503, payload: { error: { code: 'unsupported', message: 'the judge is not mounted in this composition' } } };
  }
  const op = String(body.op ?? '');
  if (op === 'save') {
    const read = deps.judge.config();
    const next = {
      ...read.config,
      models: body.models ?? read.config.models,
      prompt: body.prompt === undefined ? read.config.prompt : body.prompt,
      fast: body.fast === undefined ? read.config.fast : { ...read.config.fast, ...(body.fast as Record<string, unknown>) },
      escalation: body.escalation === undefined ? read.config.escalation : { ...read.config.escalation, ...(body.escalation as Record<string, unknown>) },
      privacy: body.privacy === undefined ? read.config.privacy : { ...read.config.privacy, ...(body.privacy as Record<string, unknown>) },
    };
    // The body fields are unvalidated JSON; writeJudgeConfig validates the
    // whole file and reports the problem, so the cast stays at this edge.
    const written = writeJudgeConfig(deps.store.dir, next as unknown as JudgeFileConfig);
    if (!written.ok) return { status: 400, payload: { error: { code: 'invalid', message: written.problem } } };
    return { status: 200, payload: { ok: true, config: written.config } };
  }
  if (op === 'reset-prompt') {
    const read = deps.judge.config();
    const written = writeJudgeConfig(deps.store.dir, { ...read.config, prompt: null });
    if (!written.ok) return { status: 400, payload: { error: { code: 'invalid', message: written.problem } } };
    return { status: 200, payload: { ok: true, config: written.config, prompt: DEFAULT_PROMPT } };
  }
  if (op === 'probe-fast') {
    const result = await deps.judge.probeFast(body.fast);
    return { status: 200, payload: result };
  }
  if (op === 'run') {
    // Body fields are unvalidated JSON; the judge validates ids and limit
    // again before spending a model call.
    const request = { ids: body.ids as string[] | undefined, limit: body.limit as number | undefined, force: body.force === true };
    const result = deps.judge.start !== undefined ? await deps.judge.start(request) : await deps.judge.judge(request);
    if (result.busy === true) {
      return { status: 409, payload: { error: { code: 'busy', message: 'a judgment is already running' } } };
    }
    if (result.ok === false) {
      return { status: 400, payload: { error: { code: 'cannot-judge', message: result.problem } } };
    }
    return { status: 200, payload: result };
  }
  return { status: 400, payload: { error: { code: 'bad-body', message: 'op must be save, reset-prompt, probe-fast or run' } } };
}

