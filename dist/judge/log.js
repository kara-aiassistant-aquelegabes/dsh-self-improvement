/**
 * Judge log lines for the panel's "what happened" line.
 *
 * @module dsh-self-improvement/judge/log
 */
import { LOG_FILE } from './settings.js';
import fs from 'node:fs';
import path from 'node:path';
/**
 * The last few judgment lines, for the panel's "what happened" line.
 *
 * @param {string} dir @param {number} count
 * @returns {Array<object>}
 */
export function readJudgeLog(dir, count = 6) {
    try {
        const text = fs.readFileSync(path.join(dir, LOG_FILE), 'utf8').trimEnd();
        if (text.length === 0)
            return [];
        return text
            .split('\n')
            .slice(-Math.max(1, count))
            .map((line) => {
            try {
                return JSON.parse(line);
            }
            catch {
                return { raw: line.slice(0, 200) };
            }
        });
    }
    catch {
        return [];
    }
}
