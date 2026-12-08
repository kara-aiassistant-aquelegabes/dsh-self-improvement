/**
 * The maintenance pass: close stale entries, apply eligible promotions.
 *
 * Both halves are opt-in and off by default, because both do something the
 * design doc says a person does: writing `AGENTS.md`, and retiring a lesson. The
 * pass lives in its own module rather than inside the store so it goes through
 * the same validated API a panel or a tool call uses. A store-internal shortcut
 * would be a second write path, and the second write path is where a schema
 * check goes missing.
 *
 * Idempotent by construction: a closed entry and an applied promotion both leave
 * the eligible set, so running it twice changes nothing the second time.
 *
 * @module dsh-self-improvement/sweep
 */

import fs from 'node:fs';
import path from 'node:path';
import { dateAfter, dateStamp, daysBetween, nowIso } from './ids.js';
import { agentsSnippet, ruleLine, rulePresent, ruleProblem } from './rules.js';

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
 * Every application leaves a copy so a bad rule can be undone by hand. Without
 * a cap, a store that promotes once a week turns the DSH home into a directory
 * of near-identical snapshots of the file every session reads.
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
 * Append one rule to the agents file and read it back.
 *
 * The write is atomic, through a temp file and a rename, because every session
 * reads this file at startup: a half-written file breaks the next conversation,
 * not just this plugin. The previous content is kept beside it.
 *
 * @param {string} target @param {string} snippet @param {string} rule @param {string} entryId
 * @param {object} [logger]
 * @returns {{path: string, created: boolean}}
 */
function appendRule(target, snippet, rule, entryId, logger) {
  const current = readOrEmpty(target);
  if (rulePresent(current, rule)) return { path: target, created: false };
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (current.length > 0) {
    const stamp = nowIso().replace(/[:.]/g, '-');
    try {
      fs.writeFileSync(`${target}.bak-${stamp}`, current, 'utf8');
    } catch (error) {
      logger?.warn?.(`could not back up ${target}: ${error?.message ?? error}`);
    }
  }
  const head = current.replace(/\s*$/, '');
  const tail = head.length > 0 ? '\n\n' : '';
  const next = `${head}${tail}${snippet}\n`;
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, next, 'utf8');
  fs.renameSync(temp, target);
  pruneBackups(target, logger);
  logger?.info?.(`applied ${entryId} to ${target}`);
  return { path: target, created: true };
}

/**
 * Apply pending promotions to the agents file.
 *
 * Only the global target qualifies: a skill promotion means a second file
 * nothing here can validate, so it keeps the manual flow, and a project target
 * means picking a workspace, which a background pass has no business doing. A
 * promotion whose rule fails the bar is closed as rejected with the reason
 * instead of sitting in the pending list forever.
 *
 * @param {object} store
 * @param {object} options
 * @returns {{applied: number, skipped: number, refused: number, path: string}}
 */
function applyPromotions(store, options) {
  const { target, config, logger } = options;
  const report = { applied: 0, skipped: 0, refused: 0, path: target };
  if (target.length === 0) return report;
  const reviewAfter = Number(config?.promotion?.reviewAfterDays ?? 30);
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
    const entry = promo.seeAlso.length > 0 ? store.get(promo.seeAlso) : undefined;
    if (entry === undefined) {
      store.update(promo.id, {
        state: 'rejected',
        decided: nowIso(),
        resolution: `Refused automatically on ${nowIso()}: the entry it came from is gone.`,
      });
      report.refused += 1;
      continue;
    }
    const raw = String(promo.summary ?? '').trim() || String(entry.action ?? '').trim();
    const rule = ruleLine(raw);
    const problem = ruleProblem(rule);
    if (problem !== undefined) {
      store.update(promo.id, {
        state: 'rejected',
        decided: nowIso(),
        resolution: `Refused automatically on ${nowIso()}: ${problem}.`,
      });
      report.refused += 1;
      continue;
    }
    let written;
    try {
      written = appendRule(target, agentsSnippet(entry, rule), rule, entry.id, logger);
    } catch (error) {
      // A failed write stops the pass instead of burning through the queue:
      // the next candidate would hit the same error.
      logger?.warn?.(`automatic application stopped at ${promo.id}: ${error?.message ?? error}`);
      break;
    }
    const stamped = nowIso();
    store.update(promo.id, {
      state: 'applied',
      decided: stamped,
      review: dateAfter(reviewAfter),
      resolution: written.created
        ? `Applied automatically on ${stamped}.`
        : `Already present in the file, recorded on ${stamped}.`,
    });
    store.update(entry.id, {
      status: 'promoted',
      resolution: `Promoted automatically on ${stamped}.`,
    });
    if (written.created) report.applied += 1;
    else report.skipped += 1;
  }
  return report;
}

/**
 * Close pending entries that aged without repeating.
 *
 * The promotion threshold is what normally retires a lesson; an entry that never
 * reaches it would otherwise sit in `pending` forever and keep counting in the
 * panel's "needs you" meter. This closes a single sighting past `afterDays`, and
 * a repeat that never crossed the day threshold and sat out the whole window.
 * Anything a live promotion covers is left alone, because the decision there
 * belongs to the promotion, not to the clock.
 *
 * The status is `resolved`, with `decided-by` naming the pass, so a person can
 * tell a closure by time from a closure by hand: the lesson was not judged
 * wrong, it simply stopped being worth a decision.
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
  const report = applyPromotions(store, { target, config, logger: options?.logger });
  return { resolved, ...report };
}
