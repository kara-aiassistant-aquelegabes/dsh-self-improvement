/**
 * Per-session watch state for the Host half: signal detection state, the
 * end-of-turn notice queue, investigation child tracking and the failure
 * investigation starter. Extracted mechanically from index.ts; behaviour
 * is unchanged.
 *
 * @module dsh-self-improvement/session-watch
 */

import { LIMITS } from './config-loader.js';
import { nudgeText } from './detect.js';
import { errText } from './host-helpers.js';
import { nowIso } from './ids.js';
import { appendInvestigation, investigationId, investigationNotice, runInvestigation, RECENT_CALLS } from './investigate.js';
import type { AgentRegistryLike, SubagentsServiceLike } from './investigate.js';
import type { createJudge } from './judge/index.js';
import type { ConfigShape, LoggerLike } from './types.js';

/** The judge engine `createJudge` returns. */
export type JudgeEngine = ReturnType<typeof createJudge>;

/** Sessions tracked for signal detection before the oldest are dropped. */
const MAX_SESSIONS = LIMITS.sessions.maxTracked;

/** Distinct signatures one session may start an investigation for. */
const MAX_INVESTIGATED = LIMITS.sessions.maxInvestigatedPerSession;

/** Child session ids remembered so an investigation never investigates itself. */
const MAX_CHILD_SESSIONS = LIMITS.sessions.maxChildSessions;

/** One detected signal waiting for the end-of-turn nudge. */
export interface SignalState {
  kind: string;
  matched: string;
  at: number;
  text?: string;
}

/** Per-session detection state: signals, tool calls, failures and nudge budget. */
export interface SessionState {
  signal: SignalState | undefined;
  tools: Map<string, string>;
  calls: { name: string; arguments: string }[];
  lastUserText: string;
  failures: Map<string, number>;
  failureNudged: Set<string>;
  investigated: Set<string>;
  investigations: number;
  scoped: Set<string>;
  rulesetNudged: string;
  dueNudged: boolean;
  loggedAt: number;
  nudges: number;
  lastNudgeTurn: unknown;
  turnNudges: number;
  turnNudgesAt: unknown;
}

/** Session identity read from an untyped host payload. */
export interface SessionLike {
  id?: unknown;
  cwd?: unknown;
  header?: { cwd?: unknown; agentPreset?: unknown };
}

/** Dependencies accepted by `createSessionWatch`. */
export interface SessionWatchDeps {
  configOf: () => ConfigShape;
  storeDir: string;
  judge: JudgeEngine;
  scrub: (text: string) => string;
  logger?: LoggerLike;
  servicesOf: () => { subagents: unknown; agents: unknown };
}

/** Handle returned by `createSessionWatch`. */
export interface SessionWatch {
  sessions: Map<string, SessionState>;
  stateOf: (id: string) => SessionState;
  notify: (sessionId: string | undefined, text: string) => void;
  takeNotice: (sessionId: string) => string | undefined;
  isChildSession: (id: string) => boolean;
  markChildSession: (id: unknown) => void;
  rememberCall: (state: SessionState, data: unknown) => void;
  maybeInvestigate: (input: {
    session: SessionLike;
    state: SessionState;
    toolName?: string;
    signature: string;
    count: number;
    failure: string;
  }) => void;
  investigateEnabled: () => boolean;
}

/**
 * Create the per-session watch state for one mount.
 *
 * @param {object} deps
 * @returns {object}
 */
export function createSessionWatch(deps: SessionWatchDeps): SessionWatch {
  const { configOf, judge, logger, scrub } = deps;

  /** Signals seen per session, and the nudge budget for each. */
  const sessions = new Map<string, SessionState>();

  /** Get or create the detection state for one session. */
  function stateOf(id: string): SessionState {
    let state = sessions.get(id);
    if (state === undefined) {
      state = {
        signal: undefined,
        tools: new Map(),
        calls: [],
        lastUserText: '',
        failures: new Map(),
        failureNudged: new Set(),
        investigated: new Set(),
        investigations: 0,
        scoped: new Set(),
        rulesetNudged: '',
        dueNudged: false,
        loggedAt: -1,
        nudges: 0,
        lastNudgeTurn: undefined,
        turnNudges: 0,
        turnNudgesAt: undefined,
      };
      sessions.set(id, state);
      if (sessions.size > MAX_SESSIONS) {
        const oldest = sessions.keys().next().value;
        if (oldest !== undefined) sessions.delete(oldest);
      }
    }
    return state;
  }

  /**
   * Cases the judge left open, waiting to be announced in the session that
   * produced them. The automatic judge runs after the tool call, so the notice
   * reaches the model at the end of the turn, not inside the tool result. In
   * manual mode it is addressed to the user; in agent mode it asks the agent to
   * settle the case itself.
   */
  const notices = new Map<string, string[]>();

  /** Queue one notice for the end of the session turn. */
  function notify(sessionId: string | undefined, text: string): void {
    if (typeof sessionId !== 'string' || text.length === 0) return;
    const list = notices.get(sessionId) ?? [];
    list.push(text);
    notices.set(sessionId, list.slice(-5));
  }

  /** Take every queued notice for one session, joined into one text. */
  function takeNotice(sessionId: string): string | undefined {
    const list = notices.get(sessionId);
    if (list === undefined || list.length === 0) return undefined;
    notices.delete(sessionId);
    return list.join(' ');
  }

  /**
   * Child sessions started by an investigation.
   *
   * Their events keep arriving on the same listener as every other session, and
   * a child that fed its own failures back into detection would investigate
   * itself in a loop. A map and not a set, because the oldest ids have to go
   * once they stop being useful. Bounded on purpose.
   */
  const childSessions = new Map<string, number>();

  /** Remember one investigation child so its events never feed detection. */
  function markChildSession(id: unknown): void {
    if (typeof id !== 'string' || id.length === 0) return;
    childSessions.set(id, Date.now());
    while (childSessions.size > MAX_CHILD_SESSIONS) {
      const oldest = childSessions.keys().next().value;
      if (oldest === undefined) break;
      childSessions.delete(oldest);
    }
  }

  /** Whether one session id is a remembered investigation child. */
  function isChildSession(id: string): boolean {
    return childSessions.has(id);
  }

  /**
   * Remember one tool call for the investigation prompt.
   *
   * Only the name and the arguments go in: the result of a call is either in the
   * failure text or evidence of nothing.
   *
   * @param {object} state @param {object|undefined} data - the `tool/call` payload.
   */
  function rememberCall(state: SessionState, data: unknown): void {
    const payload = (data !== null && typeof data === 'object' ? data : {}) as { name?: unknown; arguments?: unknown };
    const raw = payload.arguments;
    let args = '';
    if (typeof raw === 'string') args = raw;
    else if (raw !== undefined && raw !== null) {
      try {
        args = JSON.stringify(raw);
      } catch {
        args = '';
      }
    }
    state.calls.push({ name: String(payload.name ?? ''), arguments: args.slice(0, 800) });
    if (state.calls.length > RECENT_CALLS) state.calls.splice(0, state.calls.length - RECENT_CALLS);
  }

  /**
   * Start a case when a failure signature crosses the investigate threshold.
   *
   * Called from inside the session event handler: it never awaits and never
   * throws, because the child agent and the judge call take minutes and the turn
   * that produced the failure has to keep going without them.
   *
   * @param {{session: object, state: object, toolName?: string, signature: string, count: number, failure: string}} input
   */
  /** Whether failure investigation is switched on in the current configuration. */
  function investigateEnabled(): boolean {
    return configOf().investigate?.enabled === true;
  }

  /** Start one failure investigation when the signature count crosses the configured threshold within the per-session budget, otherwise do nothing. */
  function maybeInvestigate(input: {
    session: SessionLike;
    state: SessionState;
    toolName?: string;
    signature: string;
    count: number;
    failure: string;
  }): void {
    const { session, state, toolName, signature, count, failure } = input;
    const investigate = configOf().investigate ?? {};
    if (investigate.enabled !== true) return;
    // The classification is the judge's, so a deployment that turned the judge
    // off would pay for a child and get a fallback for it.
    if (configOf().judge?.enabled === false) return;
    const configuredThreshold = Number(investigate.threshold);
    const threshold = Number.isFinite(configuredThreshold) ? Math.max(2, configuredThreshold) : 3;
    if (!Number.isFinite(count) || count < threshold) return;
    // One case per signature per session, whatever happens to it afterwards.
    if (state.investigated.has(signature)) return;
    if (state.investigated.size >= MAX_INVESTIGATED) return;
    const configuredBudget = Number(investigate.maxPerSession);
    const budget = Number.isFinite(configuredBudget) ? Math.max(0, configuredBudget) : 2;
    if (state.investigations >= budget) return;

    state.investigated.add(signature);
    state.investigations += 1;
    const sessionId = typeof session.id === 'string' ? session.id : undefined;
    const caseInfo = {
      tool: toolName ?? 'tool',
      signature,
      failure,
      count,
      userText: state.lastUserText,
      cwd: String(session?.header?.cwd ?? session?.cwd ?? ''),
      calls: state.calls.slice(),
      storePath: deps.storeDir,
    };
    void runCase({ sessionId, investigate, caseInfo }).catch((error) => {
      logger?.warn?.(`failure investigation failed: ${errText(error)}`);
    });
  }

  /**
   * Run one case to its verdict, record it, and deliver it.
   *
   * A record is written for every case that started, the timed-out one included,
   * because a silent timeout is indistinguishable from a feature that never ran.
   * A case that could not start at all, for lack of the subagents service or of
   * a live parent, is skipped without a record: there is nothing to report.
   *
   * @param {{sessionId: string, investigate: object, caseInfo: object}} input
   * @returns {Promise<void>}
   */
  async function runCase(input: {
    sessionId: string | undefined;
    investigate: ConfigShape['investigate'];
    caseInfo: {
      tool: string;
      signature: string;
      failure: string;
      count: number;
      userText: string;
      cwd: string;
      calls: { name: string; arguments: string }[];
      storePath: string;
    };
  }): Promise<void> {
    const { sessionId, investigate, caseInfo } = input;
    const services = deps.servicesOf();
    const outcome = await runInvestigation({
      investigate,
      subagents: services.subagents as SubagentsServiceLike | undefined,
      agents: services.agents as AgentRegistryLike | undefined,
      // The options type calls the session id a string; a case without one
      // keeps the runtime undefined the original code passed through.
      sessionId: sessionId as string,
      judge,
      case: caseInfo,
      logger,
      onChild: markChildSession,
    });
    if (outcome.skipped !== undefined) {
      logger?.info?.(`failure investigation skipped: ${outcome.skipped}`);
      return;
    }
    appendInvestigation(
      deps.storeDir,
      {
        id: investigationId(),
        at: nowIso(),
        // A case without a session id records the absence as-is; the record
        // type calls it a string, so the cast preserves the runtime value.
        session: sessionId as string,
        tool: caseInfo.tool,
        signature: caseInfo.signature,
        count: caseInfo.count,
        investigation: outcome.investigation ?? null,
        verdict: outcome.verdict ?? null,
        confidence: typeof outcome.confidence === 'number' ? outcome.confidence : null,
        reason: String(outcome.reason ?? outcome.problem ?? 'no verdict').slice(0, 600),
      },
      { redact: scrub, logger },
    );
    if (outcome.ok !== true) {
      // The nudge the plugin already had is the honest fallback: the agent is
      // still looking at a repeated failure with no cause in hand.
      notify(sessionId, nudgeText('repeated_tool_error', `${caseInfo.signature} (${caseInfo.count}x)`));
      return;
    }
    const notice = investigationNotice(outcome, caseInfo);
    if (notice.length > 0) notify(sessionId, notice);
  }

  return { sessions, stateOf, notify, takeNotice, isChildSession, markChildSession, rememberCall, maybeInvestigate, investigateEnabled };
}
