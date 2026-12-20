/**
 * Judge tool: the same engine the panel button uses.
 *
 * @module dsh-self-improvement/tools-judge
 */
import type { JudgeEngine } from './tools.js';
import type { ConfigShape } from './types.js';
/**
 * The judge tool: same engine the panel button uses.
 *
 * @param {object} options
 * @returns {object} a tool definition.
 */
export declare function judgeTool(deps: {
    judge: JudgeEngine;
    configOf: () => ConfigShape;
    directive: string;
}): import("@deepseek-ai/dsh-tools").ToolDefinition;
