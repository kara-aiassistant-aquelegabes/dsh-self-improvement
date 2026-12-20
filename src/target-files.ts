/**
 * Whole-file promotion targets: one skill file, one scoped rule file.
 *
 * Split mechanically from `sweep.ts`. Both writers create the file whole and
 * refuse to overwrite a file that does not already carry the rule.
 *
 * @module dsh-self-improvement/target-files
 */

import fs from 'node:fs';
import path from 'node:path';
import { withLock } from './lock.js';
import { flat, readOrEmpty } from './agents-file.js';
import type { WrittenFile } from './agents-file.js';
import type { LoggerLike } from './types.js';

/**
 * Create one skill file and read it back.
 *
 * A skill is a whole document, not a bullet, so it is never appended to and
 * never overwrites a file that already exists. An existing file that already
 * carries the rule counts as present; an existing file with a different rule is
 * refused, because replacing a skill the person may have written is not a
 * promotion.
 */
function writeSkillRaw(target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike): WrittenFile {
  const current = readOrEmpty(target);
  if (current.length > 0) {
    if (flat(current).includes(flat(rule))) return { path: target, created: false };
    throw new Error(`${target} already exists and does not contain this rule; choose agents-global or edit that skill by hand`);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, `${String(snippet).trimEnd()}\n`, 'utf8');
  fs.renameSync(temp, target);
  logger?.info?.(`created skill ${target} from ${entryId}`);
  return { path: target, created: true };
}

/** Create one whole skill file under the target's lock, refusing to overwrite a different existing skill. */
export function writeSkill(target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike): WrittenFile {
  return withLock(target, () => writeSkillRaw(target, snippet, rule, entryId, logger));
}

/**
 * Create one scoped rule file. The file carries its own path globs, so it is
 * written whole and never appended to.
 */
function writeScopedRuleRaw(
  target: string,
  snippet: string,
  rule: string,
  entryId: string,
  logger?: LoggerLike,
): WrittenFile {
  const current = readOrEmpty(target);
  if (current.length > 0) {
    if (current.includes(String(rule).trim())) return { path: target, created: false };
    throw new Error(`${target} already exists and does not contain this rule; revise the existing scoped rule or choose another target`);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, `${String(snippet).trimEnd()}\n`, 'utf8');
  fs.renameSync(temp, target);
  logger?.info?.(`created scoped rule ${target} from ${entryId}`);
  return { path: target, created: true };
}

/** Create one whole scoped rule file under the target's lock, refusing to overwrite a different existing rule. */
export function writeScopedRule(target: string, snippet: string, rule: string, entryId: string, logger?: LoggerLike): WrittenFile {
  return withLock(target, () => writeScopedRuleRaw(target, snippet, rule, entryId, logger));
}
