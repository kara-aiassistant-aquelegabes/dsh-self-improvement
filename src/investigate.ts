/**
 * Parallel investigation of a repeated tool failure.
 *
 * The capture listener already counts failures of the same signature. Past a
 * threshold this module starts one child agent to look for the root cause, asks
 * the text judge to classify the finding, and hands the verdict back to the
 * caller, which delivers it through the notice queue. Nothing here blocks the
 * session event handler: the whole case runs in the background, owns its own
 * deadline, and reports a failure instead of throwing.
 *
 * The child runs read-only by instruction: it reads the workspace and answers
 * one JSON object. A child started on the plugin's own initiative must not
 * write, install or reach the network, so the prompt forbids all three, on top
 * of the harness permission policy the child inherits.
 *
 * @module dsh-self-improvement/investigate
 */

import { buildInvestigationPrompt, errorMessage, outputText, parseInvestigation, positiveNumber, text, untilDeadline } from './investigate-prompt.js';
import type { InvestigationCaseInput, InvestigationFinding, SubagentResultLike } from './investigate-prompt.js';
import type { LoggerLike } from './types.js';

export { buildInvestigationPrompt, outputText, parseInvestigation, RECENT_CALLS, untilDeadline } from './investigate-prompt.js';
export type { InvestigationCaseInput, InvestigationFinding, ParseInvestigationResult, RecentToolCall, SubagentOutputBlock, SubagentResultLike } from './investigate-prompt.js';
export { appendInvestigation, INVESTIGATIONS_FILE, INVESTIGATIONS_LIMIT, investigationId, investigationNotice, readInvestigations } from './investigate-record.js';
export type { AppendInvestigationOptions, InvestigationNoticeOutcome } from './investigate-record.js';

/** Model override sent to the child agent. Only non-empty fields are present. */
export interface InvestigationAgentOptions {
  provider?: string;
  model?: string;
}

/** The `investigate` configuration fields this module reads. */
export interface InvestigateBlockLike {
  provider?: unknown;
  model?: unknown;
  timeoutMs?: unknown;
}

/** A started child activation. Host boundary shape. */
export interface SubagentActivationLike {
  childId?: string;
  result: Promise<SubagentResultLike>;
  dispose?: () => Promise<void> | void;
}

/** Request handed to `subagents.startActivation`. Host boundary shape. */
export interface StartActivationRequest {
  provider: string;
  label: string;
  agentOptions?: InvestigationAgentOptions;
  prompt: { type: string; text: string }[];
  parent: unknown;
  signal: AbortSignal;
  delivery: string;
}

/** The harness `subagents` service surface this module calls. Host boundary. */
export interface SubagentsServiceLike {
  startActivation(request: StartActivationRequest): Promise<SubagentActivationLike>;
}

/** The harness `agents` registry surface this module calls. Host boundary. */
export interface AgentRegistryLike {
  get?(sessionId: string): unknown;
}

/** Request handed to the judge's investigation classifier. */
export interface JudgeInvestigationRequest {
  provider?: string;
  model?: string;
  sessionId?: string;
  investigation?: string;
  case?: InvestigationCaseInput;
}

/** Result of the judge's investigation classifier. */
export interface JudgeInvestigationResult {
  ok: boolean;
  verdict?: string;
  confidence?: number;
  reason?: string;
  question?: string;
  model?: string;
  problem?: string;
}

/** The judge surface `runInvestigation` needs. Host boundary. */
export interface InvestigationJudgeLike {
  judgeInvestigation?(request: JudgeInvestigationRequest): Promise<JudgeInvestigationResult>;
}

/** Options accepted by `runInvestigation`. */
export interface RunInvestigationOptions {
  investigate?: InvestigateBlockLike;
  subagents?: SubagentsServiceLike;
  agents?: AgentRegistryLike;
  sessionId: string;
  judge?: InvestigationJudgeLike;
  case?: InvestigationCaseInput;
  onChild?: (childId: string) => void;
  logger?: LoggerLike;
}

/** Result of `runInvestigation`. Every outcome is an ordinary value. */
export interface RunInvestigationResult {
  ok: boolean;
  skipped?: string;
  problem?: string;
  started?: boolean;
  reason?: string;
  childId?: string;
  investigation?: InvestigationFinding;
  answer?: string;
  verdict?: string;
  confidence?: number;
  question?: string;
  model?: string;
}

/** Delegation provider and label every investigation child is started with. */
export const SPAWN_PROVIDER = 'spawn';
export const SPAWN_LABEL = 'failure-investigation';

/** Deadline used when the configuration says nothing usable. */
export const DEFAULT_TIMEOUT_MS = 120_000;

/**
 * Model override for the child agent, from the `investigate` block.
 *
 * A provider and a model name the route the investigation itself runs on; an
 * empty pair keeps the parent's model. Only non-empty fields are sent, so one
 * side can be selected and the other inherited.
 *
 */
export function investigationAgentOptions(investigate: InvestigateBlockLike = {}): InvestigationAgentOptions | undefined {
  const provider = text(investigate?.provider).trim();
  const model = text(investigate?.model).trim();
  if (provider.length === 0 && model.length === 0) return undefined;
  const options: InvestigationAgentOptions = {};
  if (provider.length > 0) options.provider = provider;
  if (model.length > 0) options.model = model;
  return options;
}

/**
 * One investigation, from spawn to verdict, with its own deadline.
 *
 * Returns a result object in every case: a missing service, a missing live
 * parent, a spawn failure, a timeout and a failed judge are all ordinary
 * outcomes here, because the caller has to keep the session working and fall
 * back to the nudge it already had.
 *
 */
export async function runInvestigation(options: RunInvestigationOptions): Promise<RunInvestigationResult> {
  const investigate = options.investigate ?? {};
  const subagents = options.subagents;
  if (subagents === undefined || subagents === null || typeof subagents.startActivation !== 'function') {
    return { ok: false, skipped: 'no subagents service', problem: 'the subagents service is not mounted in this composition' };
  }
  const parent = liveParent(options.agents, options.sessionId);
  if (parent === undefined) {
    return { ok: false, skipped: 'no parent agent', problem: 'the live agent for this session is not registered' };
  }
  const judge = options.judge;
  if (judge === undefined || judge === null || typeof judge.judgeInvestigation !== 'function') {
    return { ok: false, skipped: 'no judge', problem: 'no judge is available to classify the finding' };
  }

  const caseInfo = options.case ?? {};
  const timeoutMs = positiveNumber(investigate.timeoutMs, DEFAULT_TIMEOUT_MS);
  const deadline = Date.now() + timeoutMs;
  const controller = new AbortController();
  const timer = setTimeout(() => {
    try {
      controller.abort();
    } catch {
      /* an abort handler that throws is not worth a failed case */
    }
  }, timeoutMs);
  let activation: SubagentActivationLike | undefined;
  try {
    const agentOptions = investigationAgentOptions(investigate);
    const pending = Promise.resolve(
      subagents.startActivation({
        provider: SPAWN_PROVIDER,
        label: SPAWN_LABEL,
        ...(agentOptions === undefined ? {} : { agentOptions }),
        prompt: [{ type: 'text', text: buildInvestigationPrompt(caseInfo) }],
        parent,
        signal: controller.signal,
        delivery: 'caller',
      }),
    );
    const started = await untilDeadline(pending, remaining(deadline));
    if (started.ok !== true) {
      // A start that resolves after the deadline is still ours to release, or
      // the child would run with nobody waiting for it.
      pending.then((late) => late?.dispose?.()).catch(() => {});
      return { ok: false, started: false, reason: started.reason };
    }
    activation = started.value;
    const childId = typeof activation?.childId === 'string' ? activation.childId : undefined;
    // The child starts running as soon as the activation is published, so the
    // caller has to know its id before the case finishes, not after.
    if (childId !== undefined) {
      try {
        options.onChild?.(childId);
      } catch {
        /* a bookkeeping callback that throws must not fail the case */
      }
    }

    const settled = await untilDeadline(activation?.result, remaining(deadline));
    if (settled.ok !== true) return { ok: false, started: true, reason: settled.reason, childId };
    const result = settled.value;
    const answer = outputText(result);
    if (answer.length === 0) {
      const reason =
        result?.stopReason !== undefined && result?.stopReason !== 'completed'
          ? `the investigation ended as ${String(result.stopReason)}`
          : 'the investigation returned no text';
      return { ok: false, started: true, reason: String(result?.diagnostic ?? reason).slice(0, 300), childId };
    }

    const parsed = parseInvestigation(answer);
    // The typeof guard above established the classifier exists.
    const classified = await judge.judgeInvestigation!({
      provider: investigate.provider as string | undefined,
      model: investigate.model as string | undefined,
      sessionId: options.sessionId,
      investigation: answer,
      case: caseInfo,
    });
    const investigated = parsed.ok ? parsed.value : undefined;
    if (classified?.ok !== true) {
      return {
        ok: false,
        started: true,
        childId,
        investigation: investigated,
        answer,
        reason: String(classified?.problem ?? 'the judge could not classify the finding').slice(0, 300),
      };
    }
    return {
      ok: true,
      started: true,
      childId,
      investigation: investigated,
      answer,
      verdict: classified.verdict,
      confidence: classified.confidence,
      reason: classified.reason,
      question: classified.question,
      model: classified.model,
    };
  } catch (error) {
    return { ok: false, started: activation !== undefined, reason: errorMessage(error).slice(0, 300) };
  } finally {
    clearTimeout(timer);
    if (activation !== undefined) {
      try {
        await activation.dispose?.();
      } catch (error) {
        options.logger?.warn?.(`failure investigation cleanup failed: ${errorMessage(error)}`);
      }
    }
  }
}

/**
 * The agent a case is spawned under.
 *
 * `startActivation` requires the exact live parent, so an unregistered session
 * (a turn that already ended, a resumed log) is a skip and not an error.
 *
 */
function liveParent(agents: AgentRegistryLike | undefined | null, sessionId: unknown): object | undefined {
  if (typeof sessionId !== 'string' || sessionId.length === 0) return undefined;
  if (agents === undefined || agents === null || typeof agents.get !== 'function') return undefined;
  try {
    const parent = agents.get(sessionId);
    return parent !== null && typeof parent === 'object' ? parent : undefined;
  } catch {
    return undefined;
  }
}

/** Return the milliseconds left until a deadline, never below zero. */
function remaining(deadline: number): number {
  return Math.max(0, deadline - Date.now());
}
