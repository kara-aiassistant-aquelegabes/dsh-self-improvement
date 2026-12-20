/**
 * Reading and rewriting the global agents file for a promotion.
 *
 * Split mechanically from `sweep.ts`: target resolution, backup keeping,
 * atomic writes, and the insert/remove/replace rule operations. `flat` lives
 * here and is imported by `target-files.ts` for its presence check.
 *
 * @module dsh-self-improvement/agents-file
 */

import fs from 'node:fs';
import path from 'node:path';
import { nowIso } from './ids.js';
import { findRuleLine, rulePresent } from './rules.js';
import { withLock } from './lock.js';
import { LIMITS } from './config-loader.js';
import type { LoggerLike } from './types.js';

/** Plugin configuration fields the sweep reads. */
export interface SweepConfigLike {
  promotion?: {
    autoApply?: boolean;
    agentsFile?: string;
    maxPerRun?: number | string;
    windowDays?: number | string;
    minTasks?: number | string;
    reviewAfterDays?: number | string;
  };
  autoResolve?: {
    enabled?: boolean;
    afterDays?: number | string;
  };
}

/** File written by one apply path. */
export interface WrittenFile {
  path: string;
  created: boolean;
  backup?: string | undefined;
}

/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
export function errorMessage(error: unknown): string {
  if (error !== null && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (message !== null && message !== undefined) return String(message);
  }
  return String(error);
}

/** The `code` of an unknown thrown value (`ENOENT` and friends). */
function errorCode(error: unknown): string | undefined {
  if (error !== null && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : undefined;
  }
  return undefined;
}

/** Backups of the agents file kept beside it, newest last. */
export const AGENTS_BACKUPS_KEPT = LIMITS.backups.agentsKept;

/**
 * The agents file a sweep writes, or `''` when automatic application is off.
 */
export function agentsTargetOf(config: SweepConfigLike | undefined | null, dshHome: string): string {
  const promotion = config?.promotion ?? {};
  if (promotion.autoApply !== true) return '';
  const configured = String(promotion.agentsFile ?? '').trim();
  return configured.length > 0 ? path.resolve(configured) : path.join(dshHome, 'AGENTS.md');
}

/** Read a file as UTF-8 text, returning an empty string when it does not exist and rethrowing any other error. */
export function readOrEmpty(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return '';
    throw error;
  }
}

/**
 * Keep the newest backups of the agents file and drop the rest.
 */
function pruneBackups(target: string, logger?: LoggerLike): void {
  const dir = path.dirname(target);
  const base = `${path.basename(target)}.bak-`;
  let names;
  try {
    names = fs.readdirSync(dir).filter((name) => name.startsWith(base)).sort();
  } catch {
    return;
  }
  const doomed = names.slice(0, Math.max(0, names.length - AGENTS_BACKUPS_KEPT));
  for (const name of doomed) {
    try {
      fs.unlinkSync(path.join(dir, name));
    } catch (error) {
      logger?.warn?.(`could not prune ${name}: ${errorMessage(error)}`);
    }
  }
}

/**
 * Keep the previous file beside the target.
 */
function backupFile(target: string, current: string, logger?: LoggerLike): string | undefined {
  if (current.length === 0) return undefined;
  const backup = `${target}.bak-${nowIso().replace(/[:.]/g, '-')}`;
  try {
    fs.writeFileSync(backup, current, 'utf8');
    return backup;
  } catch (error) {
    logger?.warn?.(`could not back up ${target}: ${errorMessage(error)}`);
    return undefined;
  }
}

/**
 * Replace the target through a temp file and a rename.
 *
 * Every session reads this file at startup: a half-written file breaks the next
 * conversation, not just this plugin.
 */
function writeAtomic(target: string, next: string): void {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, next, 'utf8');
  fs.renameSync(temp, target);
}

/**
 * Insert one rule under the learned-rules heading, or create the heading.
 *
 * The agents file has a dedicated section for learned rules. Appending at the
 * end would put the rule under whatever section happens to be last.
 *
 * The heading is matched with an optional parenthetical suffix, because a
 * maintained file dates its section: `## Learned rules (applied 2026-12-12)`.
 * Matching the bare form only would miss that heading and append a second,
 * duplicate section at the end of the file every session reads.
 */
function insertRule(current: string, snippet: string): string {
  const heading = /^##[ \t]+(?:Regras aprendidas|Learned rules)(?:[ \t]*\([^)\n]*\))?[ \t]*$/im.exec(current);
  if (heading !== null) {
    const headingEnd = heading.index + heading[0].length;
    const rest = current.slice(headingEnd);
    const nextHeading = /^\n## [^\n]*$/m.exec(rest);
    const sectionEnd = nextHeading === null ? current.length : headingEnd + nextHeading.index;
    const before = current.slice(0, headingEnd);
    const body = current.slice(headingEnd, sectionEnd).replace(/\s*$/, '');
    const after = current.slice(sectionEnd);
    const tail = after.length > 0 ? `\n\n${after.replace(/^\n+/, '')}` : '\n';
    const lastLine = body.split('\n').filter((line) => line.trim().length > 0).at(-1) ?? '';
    const separator = /^\s*[-*]\s+/.test(lastLine) ? '\n' : '\n\n';
    return `${before}${body}${separator}${snippet}${tail}`;
  }
  const head = current.replace(/\s*$/, '');
  return `${head}${head.length > 0 ? '\n\n' : ''}## Learned rules\n\n${snippet}\n`;
}

/**
 * Insert one rule in the learned-rules section and read it back.
 */
function insertUnderHeadingRaw(
  target: string,
  snippet: string,
  rule: string,
  entryId: string,
  logger?: LoggerLike,
): WrittenFile {
  const current = readOrEmpty(target);
  if (rulePresent(current, rule)) return { path: target, created: false };
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const backup = backupFile(target, current, logger);
  writeAtomic(target, insertRule(current, snippet));
  pruneBackups(target, logger);
  logger?.info?.(`applied ${entryId} to ${target}`);
  return { path: target, created: true, backup };
}

/**
 * Remove one bullet from an agents file, with the same backup and atomic write
 * the apply path uses. A missing line is reported, never treated as success.
 */
export function removeRuleRaw(
  target: string,
  rule: string,
  logger?: LoggerLike,
): { path: string; changed: boolean; reason?: string } {
  const current = readOrEmpty(target);
  const found = findRuleLine(current, rule);
  if (found === undefined) return { path: target, changed: false, reason: 'the rule line was not found' };
  backupFile(target, current, logger);
  const lines = current.split('\n');
  lines.splice(found.index, 1);
  writeAtomic(target, lines.join('\n').replace(/\n{3,}/g, '\n\n'));
  pruneBackups(target, logger);
  logger?.info?.(`review removed a rule from ${target}`);
  return { path: target, changed: true };
}

/** Remove one rule bullet from a file under its lock, reporting a missing line instead of treating it as success. */
export function removeRule(
  target: string,
  rule: string,
  logger?: LoggerLike,
): { path: string; changed: boolean; reason?: string } {
  return withLock(target, () => removeRuleRaw(target, rule, logger));
}

/**
 * Replace the rule text of one bullet, keeping its indentation and provenance.
 */
export function replaceRuleRaw(
  target: string,
  oldRule: string,
  newRule: unknown,
  logger?: LoggerLike,
): { path: string; changed: boolean; reason?: string } {
  const current = readOrEmpty(target);
  const found = findRuleLine(current, oldRule);
  if (found === undefined) return { path: target, changed: false, reason: 'the rule line was not found' };
  const value = String(newRule ?? '').replace(/\s*\n\s*/g, ' ').trim();
  backupFile(target, current, logger);
  const lines = current.split('\n');
  lines[found.index] = `${found.prefix}${value}${found.provenance}`;
  writeAtomic(target, lines.join('\n'));
  pruneBackups(target, logger);
  logger?.info?.(`review revised a rule in ${target}`);
  return { path: target, changed: true };
}

/** Insert one rule under the learned-rules heading under the target's lock, skipping a rule already present. */
export function insertUnderHeading(
  target: string,
  snippet: string,
  rule: string,
  entryId: string,
  logger?: LoggerLike,
): WrittenFile {
  return withLock(target, () => insertUnderHeadingRaw(target, snippet, rule, entryId, logger));
}

/** Replace one rule bullet's text under the target's lock, keeping its indentation and provenance. */
export function replaceRule(
  target: string,
  oldRule: string,
  newRule: unknown,
  logger?: LoggerLike,
): { path: string; changed: boolean; reason?: string } {
  return withLock(target, () => replaceRuleRaw(target, oldRule, newRule, logger));
}

/**
 * Flatten text to the characters that carry meaning, for a presence check.
 */
export function flat(text: unknown): string {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\u2014\u2013]/g, ',')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
