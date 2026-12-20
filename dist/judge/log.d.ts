/**
 * Judge log lines for the panel's "what happened" line.
 *
 * @module dsh-self-improvement/judge/log
 */
/**
 * The last few judgment lines, for the panel's "what happened" line.
 *
 * @param {string} dir @param {number} count
 * @returns {Array<object>}
 */
export declare function readJudgeLog(dir: string, count?: number): unknown[];
