/**
 * Model-callable tools.
 *
 * Four tools, and the names say what they do. The model logs a lesson, searches
 * what is already there, updates an entry or a promotion, and turns a promotion
 * into a rule. In manual mode the promotion tool returns a proposal and a person
 * decides. In agent mode the same tool writes the rule through the validated
 * writer and settles the records, and the panel has no approval controls.
 *
 * Every tool that writes prose carries the store's language instruction in its
 * description, because that is the text the model reads on each turn.
 *
 * @module dsh-self-improvement/tools
 */
import type { ConfigShape, PluginContext, StoreLike } from './types.js';
import type { createJudge } from './judge/index.js';
/** Judge engine shape, as built by `createJudge` in judge/index.ts. */
export type JudgeEngine = ReturnType<typeof createJudge>;
/** JSON value accepted by the tool output schema. */
export type JsonValue = null | boolean | number | string | JsonValue[] | {
    [key: string]: JsonValue;
};
/** Structural view of a tool execution context: only the session fields read here. */
export interface ToolExecLike {
    agent?: unknown;
    session?: unknown;
    cwd?: unknown;
}
/** What the judge-queue note returns for one logged entry. */
export interface NoteResult {
    queued?: boolean;
    reason?: string;
}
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
export declare function registerTools(ctx: PluginContext, deps: RegisterToolsDeps): RegisteredTools;
