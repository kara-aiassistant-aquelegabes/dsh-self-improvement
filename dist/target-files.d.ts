/**
 * Whole-file promotion targets: one skill file, one scoped rule file.
 *
 * Split mechanically from `sweep.ts`. Both writers create the file whole and
 * refuse to overwrite a file that does not already carry the rule.
 *
 * @module dsh-self-improvement/target-files
 */
import type { WrittenFile } from './agents-file.js';
import type { LoggerLike } from './types.js';
/** Create one whole skill file under the target's lock, refusing to overwrite a different existing skill. */
export declare function writeSkill(target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike): WrittenFile;
/** Create one whole scoped rule file under the target's lock, refusing to overwrite a different existing rule. */
export declare function writeScopedRule(target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike): WrittenFile;
