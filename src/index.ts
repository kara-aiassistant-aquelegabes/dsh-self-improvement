/**
 * Host half of the self-improvement bundle.
 *
 * Four responsibilities, in the order they matter:
 *
 * 1. Own the store: one directory of Markdown the person can read and edit.
 * 2. Give the model eight tools so capture costs one call and never a paragraph.
 * 3. Watch the session for signals, and remind the agent once when it closes a
 *    turn with a lesson still unlogged.
 * 4. Serve the panel and publish the bundled skill.
 *
 * Everything local, no network call and no telemetry of this plugin's own. The
 * only model calls are session journaling (on by default) and failure
 * investigation (off by default), both through the judge selection.
 *
 * @module dsh-self-improvement
 */

import fs from 'node:fs';
import path from 'node:path';
import { Config } from './config.js';
import { liveConfig } from './live.js';
import { LANGUAGE_NAMES } from './language.js';
import { openStore } from './store.js';
import { registerTools } from './tools.js';
import { PREFIX, createRouteHandler } from './route.js';
import { createSkillProvider, readSkillFile } from './provider.js';
import { recallText } from './recall.js';
import { scopedPrompt } from './scoped.js';
import { exportRulesetPolicy } from './ruleset.js';
import { createJudge, listJudgeModels } from './judge/index.js';
import { sweep } from './sweep.js';
import { compiler, errText, guard, resolveDshHome } from './host-helpers.js';
import { ENTRY_ID, setConfig, setLanguage, setPromotionMode, settingsReport } from './settings-writes.js';
import { createSessionWatch } from './session-watch.js';
import { registerSessionEvents, registerTurnNotices } from './session-events.js';
import { mountJournal } from './journal/mount.js';
import type { ConfigShape, PluginContext } from './types.js';
import { readService } from './types.js';
import type { RecallContext } from './recall.js';
import type { ToolExecLike } from './tools.js';
import type { JudgeLlmService } from './judge/llm.js';
import type { DefaultModelSelection } from './judge/index.js';
import type { SessionLike, SessionWatch } from './session-watch.js';

export { Config, setConfig, setLanguage, setPromotionMode, settingsReport };

/** Profile entry id; also the settings namespace and the panel id. */
export const name = ENTRY_ID;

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

/** System prompt section service, as read through `ctx.get`. */
interface SystemPromptLike {
  section(spec: { name: string; order: number; interpolate: boolean; text: (context: unknown) => string }): unknown;
}

/** Mount the plugin: open the store, run maintenance, wire the judge, tools, session watch, prompt sections, routes and skills, and register teardown. */
export function apply(ctx: PluginContext, applied?: unknown): void {
  const logger = ctx.logger?.('self-improvement');
  // The loader hands apply the parsed configuration; anything else is treated
  // as an empty object and the schema defaults in live reads take over.
  const fallbackConfig = (applied !== null && typeof applied === 'object' ? applied : {}) as ConfigShape;
  /** Return the effective plugin configuration, reading live overrides over the applied fallback. */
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

  // Reconcile once on mount: promotions applied before a policy existed (or
  // while the policy file was emptied) reach the ruleset without waiting for
  // the next application. The export is idempotent, so a policy already in
  // sync costs no write, no backup and no stale-audit reminder.
  if (storeProblem === undefined) rulesetAutoExport();

  const safeStore = guard(store, () => storeProblem);

  // The judge talks to two optional services: the model service for the text
  // stage and the default-model selection for the default judge. Both are read
  // through `ctx.get`, and both may be absent in a bare composition.
  const llmOf = (): JudgeLlmService | undefined => readService<JudgeLlmService>(ctx, 'llm');
  /** Read the host's current default-model selection for the default judge, returning undefined when that service is unavailable. */
  const defaultModelOf = (): DefaultModelSelection | null | undefined => {
    try {
      const service = readService<{ currentSelection?: () => DefaultModelSelection | null | undefined }>(ctx, 'agentDefaultModel');
      return service?.currentSelection?.();
    } catch {
      return undefined;
    }
  };
  /** Resolve a named credential through the host credentials service, returning undefined when it is absent or malformed. */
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

  let watchRef: SessionWatch | undefined;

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
      /** Forward one notice to the session watch for delivery to a session when it is known. */
      const notify = (sessionId: string | undefined, text: string): void => watchRef?.notify(sessionId, text);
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

  watchRef = createSessionWatch({
    configOf,
    storeDir: store.dir,
    judge,
    scrub,
    logger,
    servicesOf: () => ({ subagents: readService(ctx, 'subagents'), agents: readService(ctx, 'agents') }),
  });
  const watch = watchRef;

  const journalMount = mountJournal({
    ctx,
    configOf,
    dataDir,
    dshHome,
    store: safeStore,
    judge,
    llmOf,
    scrub,
    logger,
    onApplied: rulesetAutoExport,
    isChildSession: (id) => watch.isChildSession(id),
  });
  const journal = journalMount.engine;

  // A small, dynamic prompt section: the store is useful only when the agent
  // sees a relevant lesson without having to remember to search. The section
  // returns an empty string when nothing clears the bar, so an unrelated task
  // pays no context for it.
  const systemPrompt = readService<SystemPromptLike>(ctx, 'systemPrompt');
  if (typeof systemPrompt?.section === 'function') {
    /** Register the recall system-prompt section that injects relevant stored lessons into a turn. */
    const register = () =>
      systemPrompt.section({
        name: 'self-improvement:recall',
        // 9000 is the reserved DELIVERABLE_FILE_REFERENCES slot; the nudge after
        // the first-party sections belongs just past it, before the harness source.
        order: 9050,
        interpolate: false,
        // The host hands the section an untyped prompt context; recall narrows
        // the fields it reads, so the cast stays at this boundary.
        text: (context: unknown) => recallText({ store: safeStore, config: configOf(), context: context as RecallContext, stateOf: watch.stateOf }),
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
    /** Register the scoped-rules system-prompt section that injects rules activated in the current session. */
    const registerScoped = () =>
      systemPrompt.section({
        name: 'self-improvement:scoped',
        order: 9100,
        interpolate: false,
        text: (context: unknown) => scopedPrompt({ dshHome, config: configOf(), context: context as { agent?: { session?: { id?: unknown } } }, stateOf: watch.stateOf }),
      });
    try {
      if (typeof ctx.effect === 'function') ctx.effect(registerScoped);
      else registerScoped();
    } catch (error) {
      logger?.warn?.(`scoped section was not registered: ${errText(error)}`);
    }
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
      const state = watch.stateOf(id);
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
    journal,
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
      sessions: watch.sessions.size,
      skill: skillName ?? null,
      recall: recallRegistered,
      journal: journal.summary(),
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

  const disposeEvents = registerSessionEvents({ ctx, configOf, watch, registeredTools, dshHome, logger });

  const disposeTurn = registerTurnNotices({ ctx, configOf, watch, store, dshHome, logger });

  ctx.effect?.(() => () => {
    mounted = false;
    journalMount.dispose();
    disposeEvents?.();
    disposeTurn?.();
    registeredTools.dispose();
    disposeSkill?.();
    disposeRoute?.();
  }, 'self-improvement: teardown');

  logger?.info?.(`mounted v${VERSION} store=${dataDir}${storeProblem === undefined ? '' : ' (store unavailable)'}`);
}
