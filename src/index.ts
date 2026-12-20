/**
 * Host half of the self-improvement bundle.
 *
 * Four responsibilities, in the order they matter:
 *
 * 1. Own the store: one directory of Markdown the person can read and edit.
 * 2. Give the model seven tools so capture costs one call and never a paragraph.
 * 3. Watch the session for signals, and remind the agent once when it closes a
 *    turn with a lesson still unlogged.
 * 4. Serve the panel and publish the bundled skill.
 *
 * Everything local. No network call, no telemetry, no model invoked by this
 * plugin: the only cost of the loop is the tool call the agent makes.
 *
 * @module dsh-self-improvement
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Config, CAPABILITY_PATTERNS, CORRECTION_PATTERNS } from './config.js';
import { liveConfig, resetLiveConfig } from './live.js';
import { languageOf, LANGUAGE_NAMES } from './language.js';
import { openStore, StoreError } from './store.js';
import { registerTools } from './tools.js';
import { PREFIX, createRouteHandler } from './route.js';
import { createSkillProvider, readSkillFile } from './provider.js';
import { classify, compilePatterns, failureText, isFailure, noticeMessage, nudgeMessage, nudgeText, presetSkipped, userText } from './detect.js';
import { dateStamp, nowIso } from './ids.js';
import { recallText } from './recall.js';
import { observeToolCall, scopedPrompt } from './scoped.js';
import { exportRulesetPolicy, rulesetFreshness } from './ruleset.js';
import { createJudge, listJudgeModels } from './judge/index.js';
import { sweep } from './sweep.js';
import { appendInvestigation, investigationId, investigationNotice, runInvestigation, RECENT_CALLS } from './investigate.js';
import { LIMITS } from './config-loader.js';
import type { ConfigShape, PluginContext } from './types.js';
import { readService } from './types.js';
import type { RecallContext } from './recall.js';
import type { ToolExecLike } from './tools.js';
import type { JudgeLlmService } from './judge/llm.js';
import type { DefaultModelSelection } from './judge/index.js';

export { Config };

/** Profile entry id; also the settings namespace and the panel id. */
export const name = 'self-improvement';

/** Services the plugin cannot work without. */
export const inject = ['webServer', 'tools'];

/** Package version, read from the manifest so the mount record cannot drift. */
const VERSION = (() => {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version ?? 'unknown';
  } catch {
    return 'unknown';
  }
})();

/** Sessions tracked for signal detection before the oldest are dropped. */
const MAX_SESSIONS = LIMITS.sessions.maxTracked;

/** Distinct signatures one session may start an investigation for. */
const MAX_INVESTIGATED = LIMITS.sessions.maxInvestigatedPerSession;

/** Child session ids remembered so an investigation never investigates itself. */
const MAX_CHILD_SESSIONS = LIMITS.sessions.maxChildSessions;

/** Tool call ids remembered per session before the oldest are dropped. */
const MAX_TRACKED_CALLS = LIMITS.sessions.maxTrackedCalls;

/** One detected signal waiting for the end-of-turn nudge. */
interface SignalState {
  kind: string;
  matched: string;
  at: number;
  text?: string;
}

/** Per-session detection state: signals, tool calls, failures and nudge budget. */
interface SessionState {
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

/** System prompt section service, as read through `ctx.get`. */
interface SystemPromptLike {
  section(spec: { name: string; order: number; interpolate: boolean; text: (context: unknown) => string }): unknown;
}

/** Settings service shape used by the panel write paths below. */
interface SettingsServiceLike {
  describe?: (opts: { redactSecrets: boolean }) => unknown;
  update?: (ns: string, value: unknown, revision?: unknown) => Promise<unknown>;
}

/** One settings-service entry describing a profile namespace. */
interface SettingsEntryLike {
  ns?: unknown;
  revision?: unknown;
  value?: unknown;
  schema?: unknown;
  autoGenerate?: unknown;
}

/** Session identity read from an untyped host payload. */
interface SessionLike {
  id?: unknown;
  cwd?: unknown;
  header?: { cwd?: unknown; agentPreset?: unknown };
}

/** One-line message for an unknown thrown value. */
function errText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Whether a user-role message is really an instruction update from the host.
 *
 * The host delivers a reloaded AGENTS.md, skill or project rule as a
 * `user/message` with `source.kind: "agent-instructions"`. Scanning that text for
 * corrections is how a phrase inside an instruction file becomes a false nudge.
 *
 * @param {unknown} data
 * @returns {boolean}
 */
function isInstructionUpdate(data: unknown): boolean {
  if (data === null || typeof data !== 'object') return false;
  const source = (data as { source?: unknown }).source;
  if (source === null || typeof source !== 'object') return false;
  const fields = source as { kind?: unknown; form?: unknown };
  return fields.kind === 'agent-instructions' || fields.form === 'instructions' || fields.kind === 'self-improvement';
}

/**
 * @param {object} ctx
 * @param {object} applied - configuration from the patch.
 */
export function apply(ctx: PluginContext, applied?: unknown): void {
  const logger = ctx.logger?.('self-improvement');
  // The loader hands apply the parsed configuration; anything else is treated
  // as an empty object and the schema defaults in live reads take over.
  const fallbackConfig = (applied !== null && typeof applied === 'object' ? applied : {}) as ConfigShape;
  const configOf = (): ConfigShape => liveConfig<ConfigShape>(ctx, name, fallbackConfig);
  const start = configOf();
  const dshHome = resolveDshHome();
  const dataDir = typeof start.dataDir === 'string' && start.dataDir.length > 0 ? start.dataDir : path.join(dshHome, 'self-improvement');

  // One scrubber for every file this plugin writes, so a failure text and an
  // investigation record are redacted exactly like a store entry.
  const scrub = compiler(start.redact);
  const store = openStore({
    dir: dataDir,
    limits: start.limits,
    promotion: start.promotion,
    redact: scrub,
    logger,
  });

  let mounted = true;
  let recallRegistered = false;
  let storeProblem: unknown;
  try {
    store.ensure();
  } catch (error) {
    storeProblem = error;
    logger?.error?.(`store unavailable at ${dataDir}: ${errText(error)}`);
  }

  /** Export the ruleset policy after an application, without failing the apply. */
  function rulesetAutoExport(): void {
    const ruleset = configOf().ruleset ?? {};
    if (ruleset.enabled === false || ruleset.autoExport === false) return;
    try {
      const result = exportRulesetPolicy(dshHome, store, logger, { onlyChecked: ruleset.exportOnlyChecked !== false });
      if (result.written) logger?.info?.(`ruleset policy ${result.merged ? 'merged' : 'written'} at ${result.path}`);
    } catch (error) {
      logger?.warn?.(`ruleset auto export failed: ${errText(error)}`);
    }
  }

  /**
   * One maintenance pass, in its own try: closing aged entries and applying a
   * promotion are optional features, and a failure in either must not keep the
   * plugin from mounting. It runs on mount and again after a write that could
   * have made a promotion eligible, so the loop does not have to wait for the
   * next restart to close.
   */
  function maintenancePass(): void {
    if (storeProblem !== undefined) return;
    try {
      const report = sweep(store, { config: configOf(), dshHome, logger, onApplied: rulesetAutoExport });
      if (report.resolved > 0 || report.applied > 0 || report.refused > 0) {
        logger?.info?.(`sweep: ${report.resolved} closed, ${report.applied} applied, ${report.skipped} already present, ${report.refused} refused`);
      }
    } catch (error) {
      logger?.warn?.(`sweep failed: ${errText(error)}`);
    }
  }

  maintenancePass();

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

  const safeStore = guard(store, () => storeProblem);

  // A small, dynamic prompt section: the store is useful only when the agent
  // sees a relevant lesson without having to remember to search. The section
  // returns an empty string when nothing clears the bar, so an unrelated task
  // pays no context for it.
  const systemPrompt = readService<SystemPromptLike>(ctx, 'systemPrompt');
  if (typeof systemPrompt?.section === 'function') {
    const register = () =>
      systemPrompt.section({
        name: 'self-improvement:recall',
        // 9000 is the reserved DELIVERABLE_FILE_REFERENCES slot; the nudge after
        // the first-party sections belongs just past it, before the harness source.
        order: 9050,
        interpolate: false,
        // The host hands the section an untyped prompt context; recall narrows
        // the fields it reads, so the cast stays at this boundary.
        text: (context: unknown) => recallText({ store: safeStore, config: configOf(), context: context as RecallContext, stateOf }),
      });
    try {
      if (typeof ctx.effect === 'function') ctx.effect(register);
      else register();
      recallRegistered = true;
    } catch (error) {
      logger?.warn?.(`recall section was not registered: ${errText(error)}`);
    }
  }

  // Path-scoped rules: a rule is injected only after a read, write or edit
  // touches a matching file. The section is per session, so two tabs cannot leak
  // each other's rules.
  if (typeof systemPrompt?.section === 'function') {
    const registerScoped = () =>
      systemPrompt.section({
        name: 'self-improvement:scoped',
        order: 9100,
        interpolate: false,
        text: (context: unknown) => scopedPrompt({ dshHome, config: configOf(), context: context as { agent?: { session?: { id?: unknown } } }, stateOf }),
      });
    try {
      if (typeof ctx.effect === 'function') ctx.effect(registerScoped);
      else registerScoped();
    } catch (error) {
      logger?.warn?.(`scoped section was not registered: ${errText(error)}`);
    }
  }

  // The judge talks to two optional services: the model service for the text
  // stage and the default-model selection for the default judge. Both are read
  // through `ctx.get`, and both may be absent in a bare composition.
  const llmOf = (): JudgeLlmService | undefined => readService<JudgeLlmService>(ctx, 'llm');
  const defaultModelOf = (): DefaultModelSelection | null | undefined => {
    try {
      const service = readService<{ currentSelection?: () => DefaultModelSelection | null | undefined }>(ctx, 'agentDefaultModel');
      return service?.currentSelection?.();
    } catch {
      return undefined;
    }
  };
  const resolveCredential = async (credentialName: string): Promise<string | undefined> => {
    try {
      const credentials = readService<{ resolve?: (n: string) => Promise<unknown> }>(ctx, 'credentials');
      const resolved = await credentials?.resolve?.(credentialName);
      if (resolved === null || typeof resolved !== 'object') return undefined;
      const value = (resolved as { value?: unknown }).value;
      return typeof value === 'string' && value.length > 0 ? value : undefined;
    } catch {
      return undefined;
    }
  };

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

  const judge = createJudge({
    store: safeStore,
    configOf,
    dshHome,
    llmOf,
    defaultModelOf,
    resolveCredential,
    scrub,
    logger,
    onAutoResult: (item, result) => {
      const agentMode = configOf()?.promotion?.mode === 'agent';
      for (const entry of result?.judged ?? []) {
        if (entry.awaiting !== true) continue;
        if (entry.failed === true) {
          const why = String(entry.reason ?? 'the judge failed').slice(0, 200);
          notify(
            item.sessionId,
            agentMode
              ? `Learning loop: ${entry.id} was not judged because the judge failed (${why}). The entry is unchanged and stays pending for the next run. Do not ask the user for permission.`
              : `Judgment unavailable for ${entry.id}: ${why}. The entry is unchanged and stays pending.`,
          );
          continue;
        }
        if (agentMode) {
          const what =
            typeof entry.refused === 'string'
              ? `the rule was refused (${entry.refused})`
              : entry.promotion !== undefined && entry.promotion !== null
                ? `the promotion ${entry.promotion} is staged but not applied`
                : `the verdict was ${entry.verdict} at ${entry.confidence}, below the apply threshold`;
          notify(
            item.sessionId,
            `Learning loop: ${entry.id} is still open because ${what}. Decide it yourself: reword the entry and log it again with the same pattern, or close it with learning_update. Do not ask the user for permission.`,
          );
          continue;
        }
        const what =
          entry.promotion !== undefined && entry.promotion !== null
            ? `a promotion proposal (${entry.promotion}) is waiting for approval`
            : `the verdict was ${entry.verdict} at ${entry.confidence}, below the apply threshold, so it stays pending`;
        notify(
          item.sessionId,
          `Judgment needs the user: ${entry.id} — ${what}. Tell them in one line, with what they must decide. The entry is in the Learnings panel.`,
        );
      }
    },
  });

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
      storePath: store.dir,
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
    const outcome = await runInvestigation({
      investigate,
      subagents: readService(ctx, 'subagents'),
      agents: readService(ctx, 'agents'),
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
      store.dir,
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

  const registeredTools = registerTools(ctx, {
    configOf,
    store: safeStore,
    dshHome,
    judge,
    onApplied: rulesetAutoExport,
    note: (exec: ToolExecLike, info: { id: string; promotion: string | undefined }) => {
      const agent = (exec.agent !== null && typeof exec.agent === 'object' ? exec.agent : {}) as { session?: { id?: unknown } };
      const id = agent.session?.id;
      if (typeof id !== 'string') return { queued: false, reason: 'no session' };
      const state = stateOf(id);
      state.loggedAt = Date.now();
      state.signal = undefined;
      if (info?.id === undefined) return { queued: false, reason: 'no entry id' };
      // A sighting can be the one that crosses the threshold, so the pass runs
      // here too. Otherwise an install that never restarts would apply a
      // promotion only on the next boot, which is the opposite of the loop
      // closing on its own.
      if (info.promotion !== undefined && info.promotion !== null) maintenancePass();
      try {
        return judge.queue(info.id, id);
      } catch (error) {
        logger?.warn?.(`auto judge queue failed: ${errText(error)}`);
        return { queued: false, reason: errText(error) };
      }
    },
  });

  const handler = createRouteHandler({
    store: safeStore,
    dshHome,
    onApplied: rulesetAutoExport,
    workspaceRoots: () => {
      try {
        const registry = readService<{ list?: () => unknown }>(ctx, 'workspaceRegistry');
        const list = typeof registry?.list === 'function' ? registry.list() : [];
        return Array.isArray(list)
          ? list
              .map((workspace: unknown) => (workspace !== null && typeof workspace === 'object' ? (workspace as { path?: unknown }).path : undefined))
              .filter((value): value is string => typeof value === 'string' && value.length > 0)
          : [];
      } catch {
        return [];
      }
    },
    config: () => configOf(),
    version: VERSION,
    logger,
    judge,
    // The catalog service is a different optional host surface than the
    // judge llm service; listJudgeModels tolerates its absence per provider.
    judgeModels: () => listJudgeModels(llmOf() as unknown as import('./judge/index.js').JudgeCatalogService),
    defaultModel: defaultModelOf,
    languages: Object.keys(LANGUAGE_NAMES),
    setLanguage: (requested) => setLanguage(ctx, requested),
    setMode: (requested) => setPromotionMode(ctx, requested),
    setConfig: (patch) => setConfig(ctx, patch),
    health: () => ({
      mounted,
      writable: storeProblem === undefined,
      sessions: sessions.size,
      skill: skillName ?? null,
      recall: recallRegistered,
      problem: storeProblem === undefined ? null : errText(storeProblem),
      settings: settingsReport(ctx, name),
    }),
  });
  // webServer is in the inject list, so the host guarantees it at mount.
  const webServer = ctx.webServer as NonNullable<PluginContext['webServer']>;
  const disposeRoute = webServer.register({ kind: 'prefix', path: PREFIX, handler });

  // `skills` is optional, so it is read through `ctx.get` rather than declared in
  // `inject`: a hard dependency would keep the whole plugin pending on a
  // composition that ships no skill registry.
  const skills = readService<{ registerProvider?: (provider: unknown) => unknown }>(ctx, 'skills');
  let skillName: string | undefined;
  let disposeSkill: (() => void) | undefined;
  if (start.exposeSkill !== false && skills !== undefined && typeof skills.registerProvider === 'function') {
    const file = new URL('../skill/SKILL.md', import.meta.url).pathname;
    skillName = readSkillFile(file)?.name;
    if (skillName === undefined) {
      logger?.warn?.(`skill file ${file} is missing a valid name or description; the skill is not published`);
    } else {
      // The host returns a disposer for the registration; the narrow shape
      // only promises unknown, so the call is cast at this single site.
      disposeSkill = skills.registerProvider(() =>
        createSkillProvider({ file, logger, languageOf: () => configOf().language }),
      ) as (() => void) | undefined;
    }
  }

  // `ctx.on` returns an untyped disposer; the cast at each registration is the
  // single documented boundary for the teardown calls below.
  const disposeEvents = ctx.on?.('session/event', (sessionRaw: unknown, eventRaw: unknown) => {
    const session: SessionLike = sessionRaw !== null && typeof sessionRaw === 'object' ? (sessionRaw as SessionLike) : {};
    const event = (eventRaw !== null && typeof eventRaw === 'object' ? eventRaw : {}) as { type?: unknown; data?: unknown };
    const data = (event.data !== null && typeof event.data === 'object' ? event.data : {}) as Record<string, unknown> & {
      message?: { callId?: unknown };
    };
    try {
      // The language instruction lives in the tool descriptions, so a changed
      // setting has to reach the registrations before the next request is built.
      if (event?.type === 'turn/start') registeredTools.sync();
      const id = session?.id;
      if (typeof id !== 'string') return;
      // An investigation child never feeds the detector: its own failures would
      // otherwise be counted, and a child that repeats a failure could start a
      // second child under itself.
      if (childSessions.has(id)) return;
      const state = stateOf(id);
      const capture = configOf().capture ?? {};
      if (event?.type === 'user/message') {
        if (capture.skipAgentInstructions !== false && isInstructionUpdate(data)) return;
        const text = userText(data);
        const limit = Math.max(1000, Number(configOf().recall?.maxSessionChars ?? 4000));
        state.lastUserText = text.slice(0, limit);
      }
      if (event?.type === 'tool/call' && configOf().scoped?.enabled !== false) {
        try {
          observeToolCall({ session, event: { data: { name: data.name, arguments: data.arguments } }, dshHome, stateOf, logger });
        } catch (error) {
          logger?.warn?.(`scoped rule scan failed: ${errText(error)}`);
        }
      }
      if (capture.enabled === false) return;
      if (event?.type === 'tool/call') {
        const callId = data.callId;
        const toolName = data.name;
        if (typeof callId === 'string' && typeof toolName === 'string') {
          state.tools.set(callId, toolName);
          if (state.tools.size > MAX_TRACKED_CALLS) {
            const oldest = state.tools.keys().next().value;
            if (oldest !== undefined) state.tools.delete(oldest);
          }
        }
        if (typeof toolName === 'string' && investigateEnabled()) rememberCall(state, data);
        if (toolName === 'learning_log') {
          state.loggedAt = Date.now();
          state.signal = undefined;
        }
        return;
      }
      if (event?.type === 'tool/result' && isFailure(data)) {
        const callId = data.message?.callId;
        const toolName = typeof callId === 'string' ? state.tools.get(callId) : undefined;
        const ignored = Array.isArray(capture.ignoreTools) ? capture.ignoreTools : [];
        if (typeof toolName === 'string' && ignored.includes(toolName)) return;
        const failure = failureText(data);
        const signature = `${toolName ?? 'tool'}: ${(failure.split('\n')[0] ?? '').slice(0, 120)}`;
        const count = (state.failures.get(signature) ?? 0) + 1;
        state.failures.set(signature, count);
        // Starting a case is a background side effect and must not change what
        // the nudge below sees, so it is consulted after the count is recorded
        // and before the nudge decides.
        maybeInvestigate({ session, state, toolName, signature, count, failure });
        const threshold = Math.max(2, Number(capture.repeatThreshold ?? 2));
        if (count >= threshold) {
          if (state.failureNudged.has(signature)) return;
          state.failureNudged.add(signature);
          state.signal = {
            kind: 'repeated_tool_error',
            matched: `${signature} (${count}x)`,
            at: Date.now(),
            text: failure,
          };
          return;
        }
        state.signal = {
          kind: 'tool_error',
          matched: toolName ?? 'tool',
          at: Date.now(),
          text: failure,
        };
        return;
      }
      if (event?.type === 'user/message') {
        if (capture.skipAgentInstructions !== false && isInstructionUpdate(data)) return;
        const found = classify(userText(data), compiledPatterns(capture));
        if (found !== undefined) {
          state.signal = { kind: found.signal, matched: found.matched, at: Date.now() };
        }
      }
    } catch (error) {
      logger?.warn?.(`signal scan failed: ${errText(error)}`);
    }
  }) as (() => void) | undefined;

  const disposeTurn = ctx.on?.('agent/turn-stopping', (payloadRaw: unknown) => {
    const payload = (payloadRaw !== null && typeof payloadRaw === 'object' ? payloadRaw : {}) as {
      agent?: { steer?: (message: unknown) => void; session?: SessionLike };
      turn?: unknown;
    };
    try {
      const agent = payload?.agent;
      const turn = payload?.turn;
      if (agent === undefined || typeof agent.steer !== 'function') return;
      const id = agent.session?.id;
      if (typeof id !== 'string') return;

      // A case the judge left open outranks the capture nudge: it is a decision
      // the agent still owes in agent mode, or one waiting for the user in manual
      // mode.
      const notice = takeNotice(id);
      if (notice !== undefined) {
        const agentMode = configOf().promotion?.mode === 'agent';
        agent.steer(
          noticeMessage(
            notice,
            agentMode ? 'a judgment needs a decision from the agent' : 'a judgment needs a decision from the user',
          ),
        );
        return;
      }

      const state = stateOf(id);
      const capture = configOf().capture ?? {};
      const review = configOf().review ?? {};
      if (review.enabled !== false && review.notifyDue !== false && state.dueNudged !== true) {
        const today = dateStamp();
        const due = store
          .search({ type: 'promotion', limit: 500 })
          .entries.filter(
            (row) =>
              ['applied', 'verified'].includes(String(row.state ?? '')) &&
              String(row.review ?? '') !== '' &&
              String(row.review) <= today,
          );
        if (due.length > 0) {
          state.dueNudged = true;
          const shown = due.slice(0, 3).map((row) => `${row.id} (${row.pattern || row.target})`);
          const more = due.length > shown.length ? `, and ${due.length - shown.length} more` : '';
          const agentMode = configOf().promotion?.mode === 'agent';
          const text = agentMode
            ? `Review due for ${shown.join(', ')}${more}. Call learning_search with dueReview true, check each rule against the store and AGENTS.md, and record helped, neutral or hurt with learning_update. Do not ask the user for permission.`
            : `Review due for ${shown.join(', ')}${more}. The panel has the Rule health card. Tell the user which rules are due; in manual mode the verdict is theirs.`;
          agent.steer(noticeMessage(text, 'rules are due for review'));
          return;
        }
      }
      const ruleset = configOf().ruleset ?? {};
      if (ruleset.enabled !== false && ruleset.remindAfterChange !== false) {
        const freshness = rulesetFreshness(dshHome);
        if (freshness.stale && freshness.reportAt.length > 0 && state.rulesetNudged !== freshness.policyMtime) {
          state.rulesetNudged = freshness.policyMtime;
          const hours = Math.max(1, Number(ruleset.auditWindowHours ?? 720));
          agent.steer(
            noticeMessage(
              `The dsh-ruleset policy changed after the last audit. Call ruleset_audit with window_hours ${hours}, then state the summary. Do not ask the user for permission.`,
              'the ruleset audit is stale',
            ),
          );
          return;
        }
      }
      if (capture.enabled === false || capture.nudge === false) return;
      // A chat channel answers on another surface: the reminder would cost a
      // delivery and buy nothing the person can use. Capture and the judgment
      // notice above stay on.
      if (presetSkipped(capture.skipPresets, agent.session?.header?.agentPreset)) return;
      if (state.signal === undefined) return;
      if (state.loggedAt >= state.signal.at) return;
      const maxPerSession = Number(capture.maxPerSession ?? 5);
      if (state.nudges >= maxPerSession) return;
      const perTurn = Number(capture.maxPerTurn ?? 1);
      if (state.turnNudgesAt !== turn) {
        state.turnNudgesAt = turn;
        state.turnNudges = 0;
      }
      if (state.turnNudges >= perTurn) return;
      const cooldown = Number(capture.cooldownTurns ?? 1);
      if (typeof state.lastNudgeTurn === 'number' && typeof turn === 'number' && turn - state.lastNudgeTurn < cooldown) return;
      state.nudges += 1;
      state.turnNudges += 1;
      state.lastNudgeTurn = turn;
      const nudged = state.signal.kind;
      const matched = state.signal.matched;
      if (nudged === 'repeated_tool_error') state.signal = undefined;
      agent.steer(nudgeMessage(nudged, matched));
    } catch (error) {
      logger?.warn?.(`nudge failed: ${errText(error)}`);
    }
  }) as (() => void) | undefined;

  ctx.effect?.(() => () => {
    mounted = false;
    disposeEvents?.();
    disposeTurn?.();
    registeredTools.dispose();
    disposeSkill?.();
    disposeRoute?.();
  }, 'self-improvement: teardown');

  logger?.info?.(`mounted v${VERSION} store=${dataDir}${storeProblem === undefined ? '' : ' (store unavailable)'}`);
}

/**
 * Change the store language from the panel.
 *
 * The Plugins page does not open a configuration surface for this bundle: the
 * plugin manager only makes a component row clickable when the bundle itself
 * registers a `plugins.row.config` slot, and it hands the form model to that
 * slot. This plugin keeps its own panel instead, so the write goes through the
 * settings service, which is what the profile patch would have changed by hand.
 *
 * `language` is a volatile field, so cordis applies the new value in place and
 * the plugin is not remounted. The live cache is cleared so the next read, on
 * this turn or the next, sees the new value.
 *
 * @param {object} ctx @param {string} requested
 * @returns {Promise<string>}
 */
export async function setLanguage(ctx: PluginContext, requested: string): Promise<string> {
  const language = languageOf(requested);
  if (language.length > 40) throw new StoreError('invalid', 'language must be 40 characters or fewer');
  const settings = readService<SettingsServiceLike>(ctx, 'settings');
  if (settings === undefined || typeof settings.update !== 'function') {
    throw new StoreError('invalid', 'the settings service is not available: set language in the profile patch instead');
  }
  const described: unknown = typeof settings.describe === 'function' ? settings.describe({ redactSecrets: true }) : [];
  const entry = Array.isArray(described) ? (described.find((item: unknown) => (item as SettingsEntryLike | null)?.ns === name) as SettingsEntryLike | undefined) : undefined;
  await settings.update(name, { language }, entry?.revision);
  resetLiveConfig();
  return language;
}

/**
 * Change the promotion decision mode from the panel.
 *
 * `agent` lets the tool and the judge write the rule; `manual` keeps the
 * proposal and the approval buttons. `mode` is volatile, so the settings service
 * applies it in place. The rest of the promotion section is preserved when the
 * value is written, so switching the mode cannot drop `autoApply`, `autoResolve`
 * or a custom `agentsFile`.
 *
 * @param {object} ctx @param {string} requested
 * @returns {Promise<'agent'|'manual'>}
 */
export async function setPromotionMode(ctx: PluginContext, requested: string): Promise<'agent' | 'manual'> {
  const mode = String(requested ?? '').trim();
  if (mode !== 'agent' && mode !== 'manual') {
    throw new StoreError('invalid', 'mode must be agent or manual');
  }
  const settings = readService<SettingsServiceLike>(ctx, 'settings');
  if (settings === undefined || typeof settings.update !== 'function') {
    throw new StoreError('invalid', 'the settings service is not available: set promotion.mode in the profile patch instead');
  }
  const described: unknown = typeof settings.describe === 'function' ? settings.describe({ redactSecrets: true }) : [];
  const entry = Array.isArray(described) ? (described.find((item: unknown) => (item as SettingsEntryLike | null)?.ns === name) as SettingsEntryLike | undefined) : undefined;
  const currentValue = entry?.value;
  const current = currentValue !== null && typeof currentValue === 'object' ? (currentValue as { promotion?: unknown }).promotion : undefined;
  const promotion =
    current !== null && typeof current === 'object' && current !== undefined ? { ...(current as Record<string, unknown>), mode } : { mode };
  await settings.update(name, { promotion }, entry?.revision);
  resetLiveConfig();
  return mode;
}

/** One-level-deep merge for the plugin configuration patch. */
function mergeConfig(
  base: Record<string, unknown> | undefined,
  patch: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(base ?? {}) };
  for (const [key, value] of Object.entries(patch ?? {})) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      base !== undefined &&
      base?.[key] !== null &&
      typeof base?.[key] === 'object' &&
      !Array.isArray(base[key])
    ) {
      out[key] = mergeConfig(base[key] as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      out[key] = value;
    }
  }
  return out;
}

/**
 * Write a partial plugin configuration from the settings page.
 *
 * The settings service owns the profile patch; this only merges the patch into
 * the current value and asks it to write. The fields are the live plugin
 * configuration, not the store files.
 *
 * @param {object} ctx @param {object} patch
 * @returns {Promise<object>}
 */
export async function setConfig(ctx: PluginContext, patch: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new StoreError('invalid', 'config must be an object');
  }
  const settings = readService<SettingsServiceLike>(ctx, 'settings');
  if (settings === undefined || typeof settings.update !== 'function') {
    throw new StoreError('invalid', 'the settings service is not available: edit the profile patch instead');
  }
  const described: unknown = typeof settings.describe === 'function' ? settings.describe({ redactSecrets: true }) : [];
  const entry = Array.isArray(described) ? (described.find((item: unknown) => (item as SettingsEntryLike | null)?.ns === name) as SettingsEntryLike | undefined) : undefined;
  const current =
    entry?.value !== null && typeof entry?.value === 'object' && !Array.isArray(entry.value)
      ? (entry.value as Record<string, unknown>)
      : {};
  const next = mergeConfig(current, patch);
  try {
    await settings.update(name, next, entry?.revision);
  } catch (error) {
    throw new StoreError('invalid', errText(error));
  }
  resetLiveConfig();
  return next;
}

/**
 * What the settings service knows about this plugin, for the health route.
 *
 * The Plugins page renders a form from a namespace, and a missing field is
 * indistinguishable from a missing namespace while looking at the browser. This
 * reports the namespace and the shape the page would render, so a missing form
 * can be diagnosed without a debugger.
 *
 * @param {object} ctx @param {string} ns
 * @returns {object}
 */
export function settingsReport(ctx: PluginContext, ns: string): Record<string, unknown> {
  try {
    const settings = readService<Required<SettingsServiceLike>>(ctx, 'settings');
    if (settings === undefined || typeof settings.describe !== 'function') return { available: false };
    const described = settings.describe({ redactSecrets: true });
    const list = (Array.isArray(described) ? described : []) as SettingsEntryLike[];
    const ours = list.find((item) => item?.ns === ns);
    return {
      available: true,
      namespaces: list.map((item) => item?.ns),
      ours:
        ours === undefined
          ? null
          : {
              hasSchema: ours.schema !== undefined,
              autoGenerate: ours.autoGenerate,
              revision: ours.revision,
              value: ours.value,
            },
    };
  } catch (error) {
    return { available: true, error: errText(error) };
  }
}

/**
 * Wrap the store so a failed mount reports an actionable error instead of
 * throwing inside a tool call with no context.
 *
 * @param {object} store @param {() => unknown} problem
 * @returns {object}
 */
function guard(store: import('./types.js').StoreLike, problem: () => unknown): import('./types.js').StoreLike {
  // The proxy forwards every store method; the cast names the same surface
  // the target already carries, so no method is added or hidden.
  return new Proxy(store, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => {
        const reason = problem();
        if (reason !== undefined && reason !== null) {
          throw new Error(
            `the learning store is not writable: ${errText(reason)}. Fix the directory or change dataDir in the plugin settings.`,
          );
        }
        return (value as (...a: unknown[]) => unknown).apply(target, args);
      };
    },
  }) as import('./types.js').StoreLike;
}

/**
 * Build the scrubber from configuration.
 *
 * @param {object|undefined} section
 * @returns {(text: string) => string}
 */
function compiler(section: ConfigShape['redact'] | undefined): (text: string) => string {
  const patterns = section?.enabled === false ? [] : (section?.patterns ?? []);
  const compiled: RegExp[] = [];
  for (const raw of patterns) {
    try {
      compiled.push(new RegExp(raw, 'giu'));
    } catch {
      /* a pattern the deployment broke is skipped */
    }
  }
  return (text) => {
    let out = String(text ?? '');
    for (const pattern of compiled) {
      pattern.lastIndex = 0;
      out = out.replace(pattern, '[redacted]');
    }
    return out;
  };
}

/**
 * Compiled signal patterns, rebuilt only when the configured lists change.
 *
 * The schema supplies the default phrase lists, but a deployment can hand `apply`
 * a raw object without them, so the defaults are also applied here instead of
 * leaving the detector silent.
 *
 * @param {object} capture
 * @returns {{correction: RegExp[], capability: RegExp[]}}
 */
let patternCache: { key: string; compiled: { correction: RegExp[]; capability: RegExp[] } } = {
  key: '',
  compiled: { correction: [], capability: [] },
};
function compiledPatterns(capture: ConfigShape['capture'] | undefined): { correction: RegExp[]; capability: RegExp[] } {
  const section: ConfigShape['capture']['patterns'] | undefined = capture?.patterns;
  const correction = Array.isArray(section?.correction) ? section.correction : CORRECTION_PATTERNS;
  const capability = Array.isArray(section?.capability) ? section.capability : CAPABILITY_PATTERNS;
  const key = JSON.stringify([correction, capability]);
  if (patternCache.key !== key) {
    patternCache = { key, compiled: compilePatterns({ correction, capability }) };
  }
  return patternCache.compiled;
}

/** @returns {string} */
function resolveDshHome(): string {
  const configured = process.env.DSH_HOME;
  if (typeof configured === 'string' && configured.length > 0) return configured;
  return path.join(os.homedir(), '.dsh');
}
