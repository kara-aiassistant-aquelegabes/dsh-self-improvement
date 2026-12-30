/**
 * Model-callable tools.
 *
 * Eight tools, and the names say what they do. The model logs a lesson, searches
 * what is already there, updates an entry or a promotion, turns a promotion into
 * a rule, inspects duplicates, asks the judge and edits journal categories. In
 * manual mode the promotion tool returns a proposal and a person decides. In
 * agent mode the same tool writes the rule through the validated writer and
 * settles the records, and the panel has no approval controls.
 *
 * Every tool that writes prose carries the store's language instruction in its
 * description, because that is the text the model reads on each turn.
 *
 * @module dsh-self-improvement/tools
 */
import { languageDirective, languageOf } from './language.js';
import { logTool, searchTool, updateTool } from './tools-entries.js';
import { promoteTool } from './tools-promote.js';
import { consolidateTool, mergeTool } from './tools-maintenance.js';
import { judgeTool } from './tools-judge.js';
import { journalConfigTool } from './journal/tool.js';
import type { ToolExecLike, NoteResult } from './tools-support.js';
import type { ConfigShape, PluginContext, StoreLike } from './types.js';
import type { createJudge } from './judge/index.js';

export type { ToolExecLike, NoteResult, JsonValue } from './tools-support.js';

/** Judge engine shape, as built by `createJudge` in judge/index.ts. */
export type JudgeEngine = ReturnType<typeof createJudge>;

/**
 * Register the four tools, and keep the descriptions current.
 *
 * A tool description is fixed when the tool is registered, and the language
 * instruction lives in those descriptions, so a language change swaps the
 * registrations: the returned `sync` disposes the set and registers it again
 * with the new instruction. Registering is cheap, and a turn boundary is the
 * earliest point where a new description reaches the model.
 *
 * @param {object} ctx - a context carrying the `tools` service.
 * @param {object} deps
 * @param {() => object} deps.configOf
 * @param {object} deps.store
 * @param {string} deps.dshHome
 * @param {(exec: object) => void} [deps.note] - records that the agent logged something.
  * @returns {{sync: () => void, dispose: () => void}} `sync` re-registers the tools
 *   when the configured language changed; `dispose` unregisters them, which the
 *   plugin calls on teardown so a patch reload does not collide with itself.
 */
/** Dependencies for `registerTools`. */
export interface RegisterToolsDeps {
  store: StoreLike;
  configOf: () => ConfigShape;
  dshHome: string;
  judge?: JudgeEngine;
  onApplied?: () => void;
  note?: (exec: ToolExecLike, info: { id: string; promotion: string | undefined }) => NoteResult | undefined | null | void;
}

/** Handle returned by `registerTools`. */
export interface RegisteredTools {
  sync(): void;
  dispose(): void;
}

/** Register the model-callable learning tools and return sync and dispose handles for language changes and teardown. */
export function registerTools(ctx: PluginContext, deps: RegisterToolsDeps): RegisteredTools {
  if (ctx.tools === undefined) return { sync: () => {}, dispose: () => {} };
  const { store, configOf, dshHome, judge, onApplied } = deps;
  const note = typeof deps.note === 'function' ? deps.note : () => {};

  let disposeMounted: (() => void) | undefined;
  let mountedLanguage: string | undefined;

  /** Register every tool once with the current language directive. */
  function mount(language: string): void {
    if (typeof disposeMounted === 'function') disposeMounted();
    const directive = languageDirective(language);
    const tools = [
      logTool({ store, note, directive }),
      searchTool({ store }),
      updateTool({ store, configOf, directive }),
      promoteTool({ store, configOf, dshHome, directive, onApplied }),
      consolidateTool({ store, configOf }),
      mergeTool({ store }),
    ];
    if (judge !== undefined) tools.push(judgeTool({ judge, configOf, directive }));
    tools.push(journalConfigTool({ dataDir: store.dir, language }));
    const toolsService = ctx.tools as NonNullable<PluginContext['tools']>;
    const disposers = tools.map((tool) => toolsService.register(tool));
    disposeMounted = () => {
      for (const dispose of disposers) if (typeof dispose === 'function') dispose();
    };
    mountedLanguage = language;
  }

  mount(languageOf(configOf()?.language));

  /** Re-register the tools when the configured language changed. */
  function sync(): void {
    const language = languageOf(configOf()?.language);
    if (language === mountedLanguage) return;
    try {
      mount(language);
    } catch (error) {
      ctx.logger?.('self-improvement')?.warn?.(`tool re-registration failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    sync,
    dispose: () => {
      if (typeof disposeMounted === 'function') disposeMounted();
      disposeMounted = undefined;
      mountedLanguage = undefined;
    },
  };
}
