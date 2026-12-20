/**
 * Entry tools: record a lesson, read what the store knows, update an entry.
 *
 * @module dsh-self-improvement/tools-entries
 */
import type { ToolExecLike, NoteResult } from './tools-support.js';
import type { ConfigShape, StoreLike } from './types.js';
/**
 * `learning_log`: record one lesson.
 *
 * @param {{store: object, note: (exec: object) => void, directive: string}} deps
 * @returns {object} a tool definition.
 */
export declare function logTool(deps: {
    store: StoreLike;
    note: (exec: ToolExecLike, info: {
        id: string;
        promotion: string | undefined;
    }) => NoteResult | undefined | null | void;
    directive: string;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
/**
 * `learning_search`: read what the store already knows.
 *
 * @param {{store: object}} deps
 * @returns {object} a tool definition.
 */
export declare function searchTool(deps: {
    store: StoreLike;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
/**
 * `learning_update`: change one entry or move a promotion.
 *
 * @param {{store: object, configOf: () => object, directive: string}} deps
 * @returns {object} a tool definition.
 */
export declare function updateTool(deps: {
    store: StoreLike;
    configOf: () => ConfigShape;
    directive: string;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
