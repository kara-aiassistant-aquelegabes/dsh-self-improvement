/**
 * Actions on an accepted rule under review: keep, retire, revise and apply.
 *
 * Split from review.ts, which owns candidate selection; this half owns
 * the writes each decision performs.
 */

import fs from 'node:fs';
import path from 'node:path';
import { dateAfter, dateStamp, daysBetween, nowIso } from './ids.js';
import { readJudgeConfig } from './judge/settings.js';
import { withLock } from './lock.js';
import { agentsSnippet, normalizePaths, resolveTarget, scopedDocument, skillDocument } from './promote.js';
import { ruleCount, rulePresent, ruleProblem } from './rules.js';
import { applyPromotion, removeRule, replaceRule } from './sweep.js';
import { slug } from './store.js';
import type { ConfigShape, EntryRow, LoggerLike, StoreLike } from './types.js';

/** States the review can act on. */
import { errorMessage, isLockError, readIfFile, resolveReviewPath } from './review.js';
import type { ApplyAcceptedResult, ReviewActionOptions, ReviewItem } from './review.js';

/**
 * Keep a rule and record the verdict.
 */
export function keepApplied(
  store: StoreLike,
  item: ReviewItem,
  { verdict, note, config = {} }: { verdict: string; note?: string; config?: Partial<ConfigShape> } = {} as {
    verdict: string;
    note?: string;
    config?: Partial<ConfigShape>;
  },
): { ok: boolean; state: string; review: string } {
  const allowed = ['helped', 'neutral', 'hurt'];
  if (!allowed.includes(String(verdict))) throw new Error('verdict must be helped, neutral or hurt');
  const stamped = nowIso();
  const review = dateAfter(Number(config?.promotion?.reviewAfterDays ?? 30));
  const state = item.state === 'approved' ? 'approved' : 'verified';
  store.update(item.id, {
    state,
    verdict,
    review,
    decided: stamped,
    decidedBy: 'panel',
    resolution: String(note ?? '').trim() || `Kept on ${stamped}: ${verdict}.`,
  });
  return { ok: true, state, review };
}

/** Move a skill file aside as `.retired-<ts>`; whether it existed. */
function retireSkill(file: string): boolean {
  return withLock(file, () => {
    if (!fs.existsSync(file)) return false;
    const retired = `${file}.retired-${Date.now()}`;
    fs.renameSync(file, retired);
    return true;
  });
}

/** Replace the old rule text inside a skill file, keeping a `.bak-<ts>` copy. */
function reviseSkill(file: string, oldRule: string, newRule: string): boolean {
  return withLock(file, () => {
    const text = readIfFile(file);
    if (text.length === 0 || !text.includes(oldRule)) return false;
    const backup = `${file}.bak-${Date.now()}`;
    fs.copyFileSync(file, backup);
    const temp = `${file}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(temp, text.replaceAll(oldRule, newRule), 'utf8');
    fs.renameSync(temp, file);
    return true;
  });
}

/**
 * Retire a rule: remove it from the target with a backup, close the promotion
 * as rejected and close its source entry as resolved.
 */
export function retireApplied(
  store: StoreLike,
  item: ReviewItem,
  { note, config = {}, logger }: ReviewActionOptions = {},
): { ok: boolean; changed: boolean; problem?: string } {
  if (!item.path) return { ok: false, changed: false, problem: 'the target path is unknown' };
  let changed = false;
  try {
    if (item.target === 'skill' || item.target === 'agents-scoped') changed = retireSkill(item.path);
    else changed = removeRule(item.path, item.rule, logger).changed;
  } catch (error) {
    if (isLockError(error)) return { ok: false, changed: false, problem: errorMessage(error) };
    throw error;
  }
  const stamped = nowIso();
  const resolution = String(note ?? '').trim() || `Retired during review on ${stamped}.`;
  store.update(item.id, { state: 'rejected', decided: stamped, decidedBy: 'panel', resolution });
  if (item.entry?.id) {
    try {
      store.update(item.entry.id, { status: 'resolved', resolution: `Rule retired during review on ${stamped}.` });
    } catch {
      // The source entry may already be gone; the promotion record is enough.
    }
  }
  return { ok: true, changed };
}

/**
 * Revise a rule in place, keeping the promotion applied.
 */
export function reviseApplied(
  store: StoreLike,
  item: ReviewItem,
  { rule, note, config = {}, logger }: { rule: string; note?: string; config?: Partial<ConfigShape>; logger?: LoggerLike },
): { ok: boolean; changed: boolean; problem?: string; rule?: string } {
  const value = String(rule ?? '').replace(/\s*\n\s*/g, ' ').trim();
  const problem = ruleProblem(value);
  if (problem !== undefined) return { ok: false, changed: false, problem };
  if (!item.path) return { ok: false, changed: false, problem: 'the target path is unknown' };
  let changed = false;
  try {
    if (item.target === 'skill' || item.target === 'agents-scoped') changed = reviseSkill(item.path, item.rule, value);
    else changed = replaceRule(item.path, item.rule, value, logger).changed;
  } catch (error) {
    if (isLockError(error)) return { ok: false, changed: false, problem: errorMessage(error) };
    throw error;
  }
  if (!changed) return { ok: false, changed: false, problem: 'the rule line was not found in the target' };
  const stamped = nowIso();
  const review = dateAfter(Number(config?.promotion?.reviewAfterDays ?? 30));
  const entry = item.entry?.id ? store.get(item.entry.id) : undefined;
  const snippet =
    item.target === 'skill'
      ? skillDocument(entry ?? { id: item.entry?.id }, value, slug(item.pattern, 40) || 'learned-rule')
      : agentsSnippet(entry ?? { id: item.entry?.id }, value);
  store.update(item.id, {
    state: 'applied',
    summary: value,
    action: snippet,
    path: item.path,
    review,
    decided: stamped,
    decidedBy: 'panel',
    resolution: String(note ?? '').trim() || `Revised during review on ${stamped}.`,
  });
  return { ok: true, changed: true, rule: value };
}

/**
 * Apply a promotion that was accepted but never written.
 */
export function applyAccepted(
  store: StoreLike,
  item: ReviewItem,
  { config = {}, logger, onApplied }: ReviewActionOptions & { onApplied?: (result: unknown) => void } = {},
): ApplyAcceptedResult {
  if (item.state !== 'approved') return { ok: false, problem: 'only an approved promotion can be applied' };
  if (!item.path) return { ok: false, problem: 'the target path is unknown' };
  const entry = item.entry?.id ? store.get(item.entry.id) : undefined;
  if (entry === undefined) return { ok: false, problem: 'the source entry is gone' };
  const rule = String(item.rule ?? '').trim();
  const paths = normalizePaths(item.paths);
  if (item.target === 'agents-scoped' && paths.length === 0) return { ok: false, problem: 'the scoped rule has no path globs' };
  const kind = item.target === 'skill' ? 'skill' : item.target === 'agents-scoped' ? 'scoped' : 'agents';
  const snippet =
    kind === 'skill'
      ? skillDocument(entry, rule, slug(item.pattern, 40) || 'learned-rule')
      : kind === 'scoped'
        ? scopedDocument(entry, rule, slug(item.pattern, 40) || 'learned-rule', paths)
        : agentsSnippet(entry, rule);
  return applyPromotion(store, item, {
    kind,
    path: item.path,
    snippet,
    rule,
    entryId: entry.id,
    config,
    decidedBy: 'panel',
    logger,
    onApplied,
  });
}
