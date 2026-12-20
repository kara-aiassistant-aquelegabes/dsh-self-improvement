/**
 * Maintenance tools: show near-duplicate groups and merge one explicitly.
 *
 * @module dsh-self-improvement/tools-maintenance
 */
import type { ConfigShape, StoreLike } from './types.js';
/**
 * `learning_consolidate`: show near-duplicate active entries without merging.
 *
 * @param {{store: object, configOf: () => object}} deps
 * @returns {object} a tool definition.
 */
export declare function consolidateTool(deps: {
    store: StoreLike;
    configOf: () => ConfigShape;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
/**
 * `learning_merge`: merge one consolidation group explicitly.
 *
 * @param {{store: object, directive: string}} deps
 * @returns {object} a tool definition.
 */
export declare function mergeTool(deps: {
    store: StoreLike;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
