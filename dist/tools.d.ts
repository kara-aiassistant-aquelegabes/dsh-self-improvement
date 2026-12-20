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
 * registrations: the returned `sync` disposes the four and registers them again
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
    note?: (exec: ToolExecLike, info: {
        id: string;
        promotion: string | undefined;
    }) => NoteResult | undefined | null | void;
}
/** Handle returned by `registerTools`. */
export interface RegisteredTools {
    sync(): void;
    dispose(): void;
}
/** Register the model-callable learning tools and return sync and dispose handles for language changes and teardown. */
export declare function registerTools(ctx: PluginContext, deps: RegisterToolsDeps): RegisteredTools;
