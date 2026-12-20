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
import { dateAfter, dateStamp, daysBetween, nowIso } from './ids.js';
import { agentsSnippet, ruleLine, ruleProblem } from './rules.js';
import { agentsTargetOf, errorMessage, insertUnderHeading } from './agents-file.js';
import { writeScopedRule, writeSkill } from './target-files.js';
import type { EntryPatch, EntryRow, LoggerLike, StoreLike } from './types.js';
import type { SweepConfigLike, WrittenFile } from './agents-file.js';

export { agentsTargetOf, AGENTS_BACKUPS_KEPT, removeRule, removeRuleRaw, replaceRule, replaceRuleRaw } from './agents-file.js';
export type { SweepConfigLike, WrittenFile } from './agents-file.js';

/** A promotion record, as `applyPromotion` reads it. */
export interface PromotionRecordLike {
  id: string;
  state?: string;
  summary?: string;
  seeAlso?: string;
}

/** Options accepted by `applyPromotion`. */
export interface ApplyPromotionOptions {
  kind?: 'agents' | 'skill' | 'scoped';
  path?: string;
  snippet?: string;
  rule?: string;
  entryId?: string;
  config?: SweepConfigLike;
  automated?: boolean;
  decidedBy?: string;
  logger?: LoggerLike;
  onApplied?: (context: { promo: PromotionRecordLike; entry: EntryRow; written: WrittenFile }) => void;
}

/** Result of `applyPromotion`. */
export interface ApplyPromotionResult {
  ok: boolean;
  applied: boolean;
  created: boolean;
  alreadyPresent: boolean;
  state: string;
  review: string | null;
  problem?: string;
  writeFailed?: boolean;
}

/** Options accepted by `sweep`. */
export interface SweepOptions {
  config?: SweepConfigLike;
  dshHome?: string;
  logger?: LoggerLike;
  onApplied?: ApplyPromotionOptions['onApplied'];
}

/** Result of `sweep`. */
export interface SweepResult {
  resolved: number;
  applied: number;
  skipped: number;
  refused: number;
  path: string;
}

/** Promotion states a sweep may act on. `applied` and `rejected` are settled. */
const OPEN_STATES: string[] = ['pending', 'proposed', 'approved'];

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
 */
export function applyPromotion(
  store: StoreLike,
  promo: PromotionRecordLike,
  options: ApplyPromotionOptions = {},
): ApplyPromotionResult {
  const config: SweepConfigLike = options.config ?? {};
  const logger = options.logger;
  const automated = options.automated === true;
  const decidedBy = String(options.decidedBy ?? 'agent');
  const target = String(options.path ?? '').trim();
  const base: ApplyPromotionResult = {
    ok: false,
    applied: false,
    created: false,
    alreadyPresent: false,
    state: String(promo?.state ?? ''),
    review: null,
  };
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
  let written: WrittenFile;
  try {
    if (options.kind === 'skill') written = writeSkill(target, options.snippet as string, rule, entry.id, logger);
    else if (options.kind === 'scoped') written = writeScopedRule(target, options.snippet as string, rule, entry.id, logger);
    else written = insertUnderHeading(target, options.snippet as string, rule, entry.id, logger);
  } catch (error) {
    logger?.warn?.(`${automated ? 'automatic application' : 'application'} stopped at ${promo.id}: ${errorMessage(error)}`);
    return { ...base, problem: errorMessage(error), writeFailed: true };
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
  const promoPatch: EntryPatch = { state: 'applied', path: written.path, decided: stamped, review, resolution };
  if (!automated) promoPatch.decidedBy = decidedBy;
  const entryPatch: EntryPatch = {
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
      logger?.warn?.(`could not restore ${target}: ${errorMessage(rollbackError)}`);
    }
    logger?.warn?.(`application rolled back for ${promo.id}: ${errorMessage(error)}`);
    return { ...base, problem: errorMessage(error), writeFailed: true };
  }
  try {
    options.onApplied?.({ promo, entry, written });
  } catch (error) {
    logger?.warn?.(`post-apply hook failed for ${promo.id}: ${errorMessage(error)}`);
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
 */
function applyPromotions(
  store: StoreLike,
  options: { target: string; config?: SweepConfigLike; logger?: LoggerLike; onApplied?: ApplyPromotionOptions['onApplied'] },
): { applied: number; skipped: number; refused: number; path: string } {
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
 */
function resolveAged(store: StoreLike, options: { config?: SweepConfigLike }): number {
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
    let why: string | undefined;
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
 */
export function sweep(store: StoreLike, options: SweepOptions): SweepResult {
  const config = options?.config ?? {};
  const target = agentsTargetOf(config, options?.dshHome ?? '');
  const resolved = resolveAged(store, { config });
  const report = applyPromotions(store, { target, config, logger: options?.logger, onApplied: options?.onApplied });
  return { resolved, ...report };
}
