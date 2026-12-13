/**
 * The maintenance pass and the shared promotion writer.
 *
 * Two paths settle a promotion. The maintenance pass (`autoApply`) is the
 * original opt-in path and writes the global agents file. The agent mode added
 * later calls `applyPromotion` from `learning_promote` and from the judge, for
 * `agents-global`, `agents-project` and `skill`. Both paths share the bar, the
 * deduplication, the backup and the record updates; they differ only in where
 * the path and the snippet come from.
 *
 * The manual mode keeps the original proposal flow: nothing here writes until a
 * person approves, and the sweep only runs when `autoApply` says so.
 *
 * @module dsh-self-improvement/sweep
 */

import fs from 'node:fs';
import path from 'node:path';
import { dateAfter, dateStamp, daysBetween, nowIso } from './ids.js';
import { agentsSnippet, findRuleLine, ruleLine, rulePresent, ruleProblem } from './rules.js';
import { withLock } from './lock.js';

/** Backups of the agents file kept beside it, newest last. */
export const AGENTS_BACKUPS_KEPT = 20;

/** Promotion states a sweep may act on. `applied` and `rejected` are settled. */
const OPEN_STATES = ['pending', 'proposed', 'approved'];

/**
 * The agents file a sweep writes, or `''` when automatic application is off.
 *
 * @param {object} config - plugin configuration.
 * @param {string} dshHome
 * @returns {string}
 */
export function agentsTargetOf(config, dshHome) {
  const promotion = config?.promotion ?? {};
  if (promotion.autoApply !== true) return '';
  const configured = String(promotion.agentsFile ?? '').trim();
  return configured.length > 0 ? path.resolve(configured) : path.join(dshHome, 'AGENTS.md');
}

/** @param {string} file @returns {string} */
function readOrEmpty(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return '';
    throw error;
  }
}

/**
 * Keep the newest backups of the agents file and drop the rest.
 *
 * @param {string} target
 * @param {object} [logger]
 */
function pruneBackups(target, logger) {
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
      logger?.warn?.(`could not prune ${name}: ${error?.message ?? error}`);
    }
  }
}

/**
 * Keep the previous file beside the target.
 *
 * @param {string} target @param {string} current @param {object} [logger]
 */
function backupFile(target, current, logger) {
  if (current.length === 0) return undefined;
  const backup = `${target}.bak-${nowIso().replace(/[:.]/g, '-')}`;
  try {
    fs.writeFileSync(backup, current, 'utf8');
    return backup;
  } catch (error) {
    logger?.warn?.(`could not back up ${target}: ${error?.message ?? error}`);
    return undefined;
  }
}

/**
 * Replace the target through a temp file and a rename.
 *
 * Every session reads this file at startup: a half-written file breaks the next
 * conversation, not just this plugin.
 *
 * @param {string} target @param {string} next
 */
function writeAtomic(target, next) {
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
 * @param {string} current @param {string} snippet
 * @returns {string}
 */
function insertRule(current, snippet) {
  const heading = /^##[ \t]+(Regras aprendidas|Learned rules)[ \t]*$/im.exec(current);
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
 * Append one rule to the agents file and read it back.
 *
 * @param {string} target @param {string} snippet @param {string} rule @param {string} entryId
 * @param {object} [logger]
 * @returns {{path: string, created: boolean}}
 */
function appendRuleRaw(target, snippet, rule, entryId, logger) {
  const current = readOrEmpty(target);
  if (rulePresent(current, rule)) return { path: target, created: false };
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const backup = backupFile(target, current, logger);
  const head = current.replace(/\s*$/, '');
  const tail = head.length > 0 ? '\n\n' : '';
  writeAtomic(target, `${head}${tail}${snippet}\n`);
  pruneBackups(target, logger);
  logger?.info?.(`applied ${entryId} to ${target}`);
  return { path: target, created: true, backup };
}

function appendRule(target, snippet, rule, entryId, logger) {
  return withLock(target, () => appendRuleRaw(target, snippet, rule, entryId, logger));
}

/**
 * Insert one rule in the learned-rules section and read it back.
 *
 * @param {string} target @param {string} snippet @param {string} rule @param {string} entryId
 * @param {object} [logger]
 * @returns {{path: string, created: boolean}}
 */
function insertUnderHeadingRaw(target, snippet, rule, entryId, logger) {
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
 *
 * @param {string} target @param {string} rule @param {object} [logger]
 * @returns {{path: string, changed: boolean, reason?: string}}
 */
export function removeRuleRaw(target, rule, logger) {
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

export function removeRule(target, rule, logger) {
  return withLock(target, () => removeRuleRaw(target, rule, logger));
}

/**
 * Replace the rule text of one bullet, keeping its indentation and provenance.
 *
 * @param {string} target @param {string} oldRule @param {string} newRule @param {object} [logger]
 * @returns {{path: string, changed: boolean, reason?: string}}
 */
export function replaceRuleRaw(target, oldRule, newRule, logger) {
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

function insertUnderHeading(target, snippet, rule, entryId, logger) {
  return withLock(target, () => insertUnderHeadingRaw(target, snippet, rule, entryId, logger));
}

export function replaceRule(target, oldRule, newRule, logger) {
  return withLock(target, () => replaceRuleRaw(target, oldRule, newRule, logger));
}

/**
 * Flatten text to the characters that carry meaning, for a presence check.
 *
 * @param {string} text
 * @returns {string}
 */
function flat(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[\u2014\u2013]/g, ',')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Create one skill file and read it back.
 *
 * A skill is a whole document, not a bullet, so it is never appended to and
 * never overwrites a file that already exists. An existing file that already
 * carries the rule counts as present; an existing file with a different rule is
 * refused, because replacing a skill the person may have written is not a
 * promotion.
 *
 * @param {string} target @param {string} snippet @param {string} rule @param {string} entryId
 * @param {object} [logger]
 * @returns {{path: string, created: boolean}}
 */
function writeSkillRaw(target, snippet, rule, entryId, logger) {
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

function writeSkill(target, snippet, rule, entryId, logger) {
  return withLock(target, () => writeSkillRaw(target, snippet, rule, entryId, logger));
}

/**
 * Create one scoped rule file. The file carries its own path globs, so it is
 * written whole and never appended to.
 *
 * @param {string} target @param {string} snippet @param {string} rule @param {string} entryId
 * @param {object} [logger]
 * @returns {{path: string, created: boolean}}
 */
function writeScopedRuleRaw(target, snippet, rule, entryId, logger) {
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

function writeScopedRule(target, snippet, rule, entryId, logger) {
  return withLock(target, () => writeScopedRuleRaw(target, snippet, rule, entryId, logger));
}

/**
 * Apply one promotion and settle both records.
 *
 * The agent path calls this for `agents-global`, `agents-project` and `skill`.
 * The maintenance pass calls it for `agents-global` with `automated: true`, so
 * the existing behaviour and wording stay the same. A write failure is
 * returned, not thrown: the promotion stays as it was so the agent can retry or
 * choose another target. A rule that fails the bar, or an entry that is gone,
 * closes the promotion as `rejected` with the reason.
 *
 * @param {object} store
 * @param {object} promo - promotion row from the store.
 * @param {object} options
 * @param {'agents'|'skill'|'scoped'} options.kind
 * @param {string} options.path - exact file to write.
 * @param {string} options.snippet - exact text built by the caller.
 * @param {string} [options.rule] - rule line; defaults to the promotion summary.
 * @param {string} [options.entryId] - source entry; defaults to `seeAlso`.
 * @param {'append'|'heading'} [options.section] - where the agents rule goes.
 * @param {object} [options.config]
 * @param {boolean} [options.automated] - use the maintenance pass wording.
 * @param {string} [options.decidedBy] - `agent`, `auto-apply`, or the judge label.
 * @param {object} [options.logger]
 * @returns {{ok: boolean, applied: boolean, created: boolean, alreadyPresent: boolean, state: string, review: string|null, problem?: string, writeFailed?: boolean}}
 */
export function applyPromotion(store, promo, options = {}) {
  const config = options.config ?? {};
  const logger = options.logger;
  const automated = options.automated === true;
  const decidedBy = String(options.decidedBy ?? 'agent');
  const target = String(options.path ?? '').trim();
  const base = { ok: false, applied: false, created: false, alreadyPresent: false, state: String(promo?.state ?? ''), review: null };
  if (target.length === 0) {
    return { ...base, problem: 'the promotion has no target path' };
  }
  const entryId = String(options.entryId ?? promo?.seeAlso ?? '');
  const entry = entryId.length > 0 ? store.get(entryId) : undefined;
  const rule = ruleLine(String(options.rule ?? promo?.summary ?? entry?.action ?? '').trim());
  if (entry === undefined) {
    const stamped = nowIso();
    const problem = 'the entry it came from is gone';
    store.update(promo.id, {
      state: 'rejected',
      decided: stamped,
      resolution: automated ? `Refused automatically on ${stamped}: ${problem}.` : `Refused on ${stamped}: ${problem}.`,
    });
    return { ...base, state: 'rejected', problem };
  }
  const problem = ruleProblem(rule);
  if (problem !== undefined) {
    const stamped = nowIso();
    store.update(promo.id, {
      state: 'rejected',
      decided: stamped,
      resolution: automated ? `Refused automatically on ${stamped}: ${problem}.` : `Refused on ${stamped}: ${problem}.`,
    });
    return { ...base, state: 'rejected', problem };
  }
  let written;
  try {
    if (options.kind === 'skill') written = writeSkill(target, options.snippet, rule, entry.id, logger);
    else if (options.kind === 'scoped') written = writeScopedRule(target, options.snippet, rule, entry.id, logger);
    else if (options.section === 'heading') written = insertUnderHeading(target, options.snippet, rule, entry.id, logger);
    else written = appendRule(target, options.snippet, rule, entry.id, logger);
  } catch (error) {
    logger?.warn?.(`${automated ? 'automatic application' : 'application'} stopped at ${promo.id}: ${error?.message ?? error}`);
    return { ...base, problem: String(error?.message ?? error), writeFailed: true };
  }
  const stamped = nowIso();
  const review = dateAfter(Number(config?.promotion?.reviewAfterDays ?? 30));
  const resolution = written.created
    ? automated
      ? `Applied automatically on ${stamped}.`
      : `Applied on ${stamped} by ${decidedBy}.`
    : automated
      ? `Already present in the file, recorded on ${stamped}.`
      : `Already present in the target, recorded on ${stamped} by ${decidedBy}.`;
  const promoPatch = { state: 'applied', path: written.path, decided: stamped, review, resolution };
  if (!automated) promoPatch.decidedBy = decidedBy;
  const entryPatch = {
    status: 'promoted',
    resolution: automated ? `Promoted automatically on ${stamped}.` : `Promoted on ${stamped} by ${decidedBy}.`,
  };
  if (!automated) entryPatch.decidedBy = decidedBy;
  try {
    store.updateMany([
      { id: promo.id, patch: promoPatch },
      { id: entry.id, patch: entryPatch },
    ]);
  } catch (error) {
    try {
      if (written.created === true && written.backup !== undefined) fs.copyFileSync(written.backup, target);
      else if (written.created === true) fs.rmSync(target, { force: true });
    } catch (rollbackError) {
      logger?.warn?.(`could not restore ${target}: ${rollbackError?.message ?? rollbackError}`);
    }
    logger?.warn?.(`application rolled back for ${promo.id}: ${error?.message ?? error}`);
    return { ...base, problem: String(error?.message ?? error), writeFailed: true };
  }
  try {
    options.onApplied?.({ promo, entry, written });
  } catch (error) {
    logger?.warn?.(`post-apply hook failed for ${promo.id}: ${error?.message ?? error}`);
  }
  return { ok: true, applied: written.created, created: written.created, alreadyPresent: !written.created, state: 'applied', review };
}

/**
 * Apply pending promotions to the agents file.
 *
 * The original opt-in path: only the global target, only when `autoApply` is on,
 * and only the append-at-the-end writer. A promotion whose rule fails the bar is
 * closed as rejected with the reason instead of sitting in the pending list.
 *
 * @param {object} store
 * @param {object} options
 * @returns {{applied: number, skipped: number, refused: number, path: string}}
 */
function applyPromotions(store, options) {
  const { target, config, logger, onApplied } = options;
  const report = { applied: 0, skipped: 0, refused: 0, path: target };
  if (target.length === 0) return report;
  const maxPerRun = Math.max(1, Number(config?.promotion?.maxPerRun ?? 5));
  const candidates = store
    .search({ type: 'promotion', limit: 500 })
    .entries.filter((row) => {
      if (!OPEN_STATES.includes(row.state)) return false;
      const rowTarget = String(row.target ?? '').trim();
      return rowTarget.length === 0 || rowTarget === 'agents-global';
    })
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  for (const promo of candidates) {
    if (report.applied + report.skipped >= maxPerRun) break;
    const entry = String(promo.seeAlso ?? '').length > 0 ? store.get(promo.seeAlso) : undefined;
    const rule = ruleLine(String(promo.summary ?? '').trim() || String(entry?.action ?? '').trim());
    const result = applyPromotion(store, promo, {
      kind: 'agents',
      path: target,
      snippet: entry === undefined ? '' : agentsSnippet(entry, rule),
      rule,
      entryId: promo.seeAlso,
      section: 'append',
      automated: true,
      config,
      logger,
      onApplied,
    });
    if (result.writeFailed === true) break;
    if (result.state === 'rejected') report.refused += 1;
    else if (result.created) report.applied += 1;
    else if (result.ok) report.skipped += 1;
  }
  return report;
}

/**
 * Close pending entries that aged without repeating.
 *
 * The promotion threshold is what normally retires a lesson; an entry that never
 * reaches it would otherwise sit in `pending` forever. This closes a single
 * sighting past `afterDays`, and a repeat that never crossed the day threshold
 * and sat out the whole window. Anything a live promotion covers is left alone.
 *
 * @param {object} store
 * @param {object} options
 * @returns {number}
 */
function resolveAged(store, options) {
  const { config } = options;
  const auto = config?.autoResolve ?? {};
  if (auto.enabled !== true) return 0;
  const afterDays = Math.max(1, Number(auto.afterDays ?? 7));
  const windowDays = Math.max(1, Number(config?.promotion?.windowDays ?? 30));
  const minTasks = Math.max(1, Number(config?.promotion?.minTasks ?? 2));
  const today = dateStamp();
  let closed = 0;
  const rows = store.search({ status: 'pending', limit: 500 }).entries;
  for (const row of rows) {
    if (store.promotionFor(row.pattern) !== undefined) continue;
    const age = daysBetween(row.last || row.first || '', today);
    if (!Number.isFinite(age)) continue;
    let why;
    if (row.count === 1 && age >= afterDays) {
      why = `${age} days passed without a repeat`;
    } else if (row.count >= 2 && row.tasks < minTasks && age >= windowDays) {
      why = `it repeated only on the same day and did not cross the threshold within ${windowDays} days`;
    }
    if (why === undefined) continue;
    store.update(row.id, {
      status: 'resolved',
      decidedBy: 'auto-resolve',
      resolution: `Closed automatically on ${nowIso()}: ${why}. Not a verdict on the lesson: a later sighting reopens it.`,
    });
    closed += 1;
  }
  return closed;
}

/**
 * Run one maintenance pass: close stale entries, then apply rules.
 *
 * @param {object} store
 * @param {{config: object, dshHome: string, logger?: object}} options
 * @returns {{resolved: number, applied: number, skipped: number, refused: number, path: string}}
 */
export function sweep(store, options) {
  const config = options?.config ?? {};
  const target = agentsTargetOf(config, options?.dshHome ?? '');
  const resolved = resolveAged(store, { config });
  const report = applyPromotions(store, { target, config, logger: options?.logger, onApplied: options?.onApplied });
  return { resolved, ...report };
}
