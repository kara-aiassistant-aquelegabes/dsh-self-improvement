/**
 * The maintenance pass and the single validated writer.
 *
 * The agent owns the decision now: the maintenance pass, `learning_promote` and
 * the judge all write through `applyPromotion`, so there is one place that
 * validates the rule, deduplicates, backs the file up and settles both records.
 * A second write path is where a schema check goes missing.
 *
 * Both halves are on by default. They can be switched off explicitly
 * (`promotion.autoApply: false` and `autoResolve.enabled: false`), which leaves
 * a promotion staged for the next session instead of applied.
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
 * On unless the deployment says otherwise: the default is the agent deciding,
 * and an explicit `false` is the opt-out that keeps the old staged flow.
 *
 * @param {object} config - plugin configuration.
 * @param {string} dshHome
 * @returns {string}
 */
export function agentsTargetOf(config, dshHome) {
  const promotion = config?.promotion ?? {};
  if (promotion.autoApply === false) return '';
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
 * Insert one rule into the file's learned-rules section.
 *
 * Appending at the very end would put the rule under whatever section the file
 * happens to end with. The agent files here have a dedicated heading for learned
 * rules, so the rule belongs at the end of that section; a file without one gets
 * the heading, and the rule under it.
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
    // A new bullet follows the last bullet without a blank line; a section that
    // ends in prose keeps the blank line so the markdown list still starts.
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
  const next = insertRule(current, snippet);
  const temp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temp, next, 'utf8');
  fs.renameSync(temp, target);
  pruneBackups(target, logger);
  logger?.info?.(`applied ${entryId} to ${target}`);
  return { path: target, created: true };
}

/**
 * Create one skill file and read it back.
 *
 * A skill is a whole document, not a bullet, so it is never appended to and
 * never overwrites a file that already exists. An existing file that already
 * carries the rule counts as present and the record is settled without a second
 * write; an existing file with a different rule is refused, because replacing a
 * skill the person may have written is not a promotion.
 *
 * @param {string} target @param {string} snippet @param {string} rule @param {string} entryId
 * @param {object} [logger]
 * @returns {{path: string, created: boolean}}
 */
function writeSkill(target, snippet, rule, entryId, logger) {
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

/**
 * Flatten text to the characters that carry meaning, for a presence check.
 *
 * A rule can reach a skill through the tool (raw) or the sweep (normalized), and
 * a dash becomes a comma on the way. Comparing the flattened forms means the
 * same instruction counts as present whichever path wrote it.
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
 * Apply one promotion and settle both records.
 *
 * The callers differ only in where they got the path and the snippet: the
 * maintenance pass builds them from the configuration, the tool builds them from
 * the session working directory, and the judge builds them from the verdict.
 * The bar, the deduplication, the backup and the record updates are the same.
 *
 * A write failure is returned, never thrown: the promotion stays as it was, so
 * the agent can retry or choose another target. A rule that fails the bar, or an
 * entry that is gone, closes the promotion as `rejected` with the reason.
 *
 * @param {object} store
 * @param {object} promo - promotion row from the store.
 * @param {object} options
 * @param {'agents'|'skill'} options.kind
 * @param {string} options.path - exact file to write.
 * @param {string} options.snippet - exact text built by the caller.
 * @param {string} [options.rule] - rule line; defaults to the promotion summary.
 * @param {string} [options.entryId] - source entry; defaults to `seeAlso`.
 * @param {object} [options.config]
 * @param {string} [options.decidedBy] - `agent`, `auto-apply`, or the judge label.
 * @param {object} [options.logger]
 * @returns {{ok: boolean, applied: boolean, created: boolean, alreadyPresent: boolean, state: string, review: string|null, problem?: string, writeFailed?: boolean}}
 */
export function applyPromotion(store, promo, options = {}) {
  const config = options.config ?? {};
  const logger = options.logger;
  const decidedBy = String(options.decidedBy ?? 'agent');
  const target = String(options.path ?? '').trim();
  if (target.length === 0) {
    return {
      ok: false,
      applied: false,
      created: false,
      alreadyPresent: false,
      state: String(promo?.state ?? ''),
      review: null,
      problem: 'the promotion has no target path',
    };
  }
  const entryId = String(options.entryId ?? promo?.seeAlso ?? '');
  const entry = entryId.length > 0 ? store.get(entryId) : undefined;
  const rule = ruleLine(String(options.rule ?? promo?.summary ?? entry?.action ?? '').trim());
  const base = { ok: false, applied: false, created: false, alreadyPresent: false, state: String(promo?.state ?? ''), review: null };

  if (entry === undefined) {
    const stamped = nowIso();
    const problem = 'the entry it came from is gone';
    store.update(promo.id, {
      state: 'rejected',
      decided: stamped,
      resolution: `Refused on ${stamped}: ${problem}.`,
    });
    return { ...base, state: 'rejected', problem };
  }

  const problem = ruleProblem(rule);
  if (problem !== undefined) {
    const stamped = nowIso();
    store.update(promo.id, {
      state: 'rejected',
      decided: stamped,
      resolution: `Refused on ${stamped}: ${problem}.`,
    });
    return { ...base, state: 'rejected', problem };
  }

  let written;
  try {
    written =
      options.kind === 'skill'
        ? writeSkill(target, options.snippet, rule, entry.id, logger)
        : appendRule(target, options.snippet, rule, entry.id, logger);
  } catch (error) {
    logger?.warn?.(`application stopped at ${promo.id}: ${error?.message ?? error}`);
    return { ...base, problem: String(error?.message ?? error), writeFailed: true };
  }

  const stamped = nowIso();
  const review = dateAfter(Number(config?.promotion?.reviewAfterDays ?? 30));
  store.update(promo.id, {
    state: 'applied',
    decided: stamped,
    decidedBy,
    review,
    resolution: written.created
      ? `Applied on ${stamped} by ${decidedBy}.`
      : `Already present in the target, recorded on ${stamped} by ${decidedBy}.`,
  });
  store.update(entry.id, {
    status: 'promoted',
    decidedBy,
    resolution: `Promoted on ${stamped} by ${decidedBy}.`,
  });
  return {
    ok: true,
    applied: written.created,
    created: written.created,
    alreadyPresent: !written.created,
    state: 'applied',
    review,
  };
}

/**
 * Apply pending promotions to the global agents file.
 *
 * Only the global target qualifies for the unattended pass: a skill promotion is
 * applied by the tool or the judge that proposed it, and a project target means
 * picking a workspace, which a background pass has no business doing. Every
 * promotion goes through `applyPromotion`, so the quality bar, the
 * deduplication and the backup are identical to the tool path.
 *
 * @param {object} store
 * @param {object} options
 * @returns {{applied: number, skipped: number, refused: number, path: string}}
 */
function applyPromotions(store, options) {
  const { target, config, logger } = options;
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
      config,
      logger,
      decidedBy: 'auto-apply',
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
 * reaches it would otherwise sit in `pending` for good. This closes a single
 * sighting past `afterDays`, and a repeat that never crossed the day threshold
 * and sat out the whole window. Anything a live promotion covers is left alone,
 * because the decision there belongs to the promotion, not to the clock.
 *
 * The status is `resolved`, with `decided-by: auto-resolve`, so a closure by
 * time is distinguishable from a verdict by the agent: the lesson was not judged
 * wrong, it simply stopped being worth a decision.
 *
 * @param {object} store
 * @param {object} options
 * @returns {number}
 */
function resolveAged(store, options) {
  const { config } = options;
  const auto = config?.autoResolve ?? {};
  if (auto.enabled === false) return 0;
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
