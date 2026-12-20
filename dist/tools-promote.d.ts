/**
 * Promotion tool: turn a pattern into a rule for permanent behaviour.
 *
 * @module dsh-self-improvement/tools-promote
 */
import type { ConfigShape, StoreLike } from './types.js';
/**
 * Which decision path this deployment uses.
 *
 * @param {object|undefined} config
 * @returns {'agent'|'manual'}
 */
export declare function modeOf(config: ConfigShape | undefined | null): 'agent' | 'manual';
/**
 * `learning_promote`: turn a pattern into permanent behaviour.
 *
 * @param {{store: object, configOf: () => object, dshHome: string, directive: string}} deps
 * @returns {object} a tool definition.
 */
export declare function promoteTool(deps: {
    store: StoreLike;
    configOf: () => ConfigShape;
    dshHome: string;
    directive: string;
    onApplied?: () => void;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
