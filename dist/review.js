/**
 * Review of rules that were already accepted.
 *
 * A promotion is a promise that a line in AGENTS.md or a skill still earns its
 * context. The plugin got better since that promise was made, so this module
 * re-runs the current checks over the accepted set, lets a person keep, retire
 * or revise a rule, and gives the agent judge the same batch.
 *
 * It never deletes without a backup: AGENTS.md lines go through the sweep
 * writer, a skill file is moved aside, and every decision is recorded on the
 * promotion.
 *
 * @module dsh-self-improvement/review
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
/** States the review can act on. */
export const REVIEW_STATES = ['approved', 'applied', 'verified'];
/** Read a file, treating absence or any read failure as empty. */
function readIfFile(file) {
    try {
        return fs.readFileSync(file, 'utf8');
    }
    catch {
        return '';
    }
}
/** Whether any marker appears in the text (case-insensitive). */
function hasMarker(markers, text) {
    if (!Array.isArray(markers) || markers.length === 0)
        return false;
    const haystack = String(text ?? '').toLowerCase();
    return markers.some((marker) => typeof marker === 'string' && marker.length > 0 && haystack.includes(marker.toLowerCase()));
}
/** The message of a thrown `Error`, for lock-failure reporting. */
function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
/** Whether a thrown value is the store lock failing to be acquired. */
function isLockError(error) {
    return error instanceof Error && error.name === 'LockError';
}
/**
 * Resolve the file a promotion wrote, including the legacy rows that predate
 * the stored `path` field.
 */
export function resolveReviewPath(row, { config, dshHome, allowedRoots = [] }) {
    const target = String(row.target ?? '');
    const stored = typeof row.path === 'string' && row.path.length > 0 ? row.path : undefined;
    const globalPath = resolveTarget('agents-global', {
        dshHome,
        pattern: row.pattern,
        agentsFile: config?.promotion?.agentsFile,
    }).path;
    try {
        if (stored !== undefined) {
            if (target === 'agents-global') {
                if (canonical(stored) !== canonical(globalPath))
                    return { path: undefined, inferred: false };
            }
            else if (target === 'skill') {
                if (!inside(path.join(dshHome, 'skills'), stored))
                    return { path: undefined, inferred: false };
            }
            else if (target === 'agents-scoped') {
                if (!inside(path.join(dshHome, 'rules'), stored))
                    return { path: undefined, inferred: false };
            }
            else if (target === 'agents-project') {
                if (!Array.isArray(allowedRoots) || !allowedRoots.some((root) => inside(root, stored))) {
                    return { path: undefined, inferred: false };
                }
            }
            return { path: stored, inferred: false };
        }
        if (target === 'agents-global')
            return { path: globalPath, inferred: true };
        if (target === 'skill')
            return { path: resolveTarget('skill', { dshHome, pattern: row.pattern }).path, inferred: true };
        if (target === 'agents-scoped') {
            return { path: resolveTarget('agents-scoped', { dshHome, pattern: row.pattern }).path, inferred: true };
        }
        if (target === 'agents-project') {
            const scope = String(row.scope ?? '');
            if (scope.startsWith('workspace:')) {
                const root = scope.slice('workspace:'.length).replace(/\/+$/, '');
                if (root.length > 0 && Array.isArray(allowedRoots) && allowedRoots.some((allowed) => canonical(allowed) === canonical(root))) {
                    return { path: path.join(root, 'AGENTS.md'), inferred: true };
                }
            }
        }
    }
    catch {
        return { path: undefined, inferred: true };
    }
    return { path: undefined, inferred: true };
}
/** The real path of a file, falling back to the resolved path when it is absent. */
function canonical(file) {
    try {
        return fs.realpathSync(file);
    }
    catch {
        return path.resolve(file);
    }
}
/** Whether a file is the root directory or lives under it. */
function inside(root, file) {
    const base = canonical(root);
    const target = canonical(file);
    return target === base || target.startsWith(`${base}${path.sep}`);
}
/**
 * Build the review list.
 */
export function reviewCandidates(store, { config = {}, dshHome, markers, allowedRoots = [] } = {}) {
    const review = config?.review ?? {};
    const includeSkill = review.includeSkill !== false;
    const staleDays = Math.max(1, Number(review.staleDays ?? 90));
    const privacy = Array.isArray(markers)
        ? markers
        : (() => {
            try {
                // Boundary: `judge/settings` is untyped JS; its config carries privacy markers.
                const judge = readJudgeConfig(store.dir);
                return Array.isArray(judge?.config?.privacy?.markers) ? judge.config.privacy.markers : [];
            }
            catch {
                return [];
            }
        })();
    const today = dateStamp();
    const rows = store.search({ type: 'promotion', limit: 500 }).entries ?? [];
    const items = [];
    for (const row of rows) {
        if (!REVIEW_STATES.includes(String(row.state ?? '')))
            continue;
        if (row.target === 'skill' && !includeSkill)
            continue;
        const rule = String(row.summary ?? '').trim();
        const resolved = resolveReviewPath(row, { config, dshHome, allowedRoots });
        const targetText = resolved.path ? readIfFile(resolved.path) : '';
        const wholeFile = row.target === 'skill' || row.target === 'agents-scoped';
        const present = targetText.length > 0 && (wholeFile ? targetText.includes(rule) : rulePresent(targetText, rule));
        const occurrences = targetText.length > 0 && !wholeFile ? ruleCount(targetText, rule) : 0;
        const quality = ruleProblem(rule);
        const entry = row.seeAlso ? store.get(row.seeAlso) : undefined;
        const entryText = entry ? `${entry.summary ?? ''} ${entry.action ?? ''} ${entry.details ?? ''}` : '';
        const isPrivate = hasMarker(privacy, `${rule} ${entryText}`);
        const due = String(row.review ?? '') !== '' && String(row.review) <= today;
        const age = entry ? daysBetween(String(entry.last || entry.first || ''), today) : Number.POSITIVE_INFINITY;
        const stale = entry === undefined || ['resolved', 'wont-fix'].includes(String(entry.status ?? '')) || (Number.isFinite(age) && age > staleDays);
        const checks = [];
        if (resolved.path === undefined)
            checks.push('target path is unknown');
        else if (targetText.length === 0)
            checks.push('target file is missing');
        else if (!present)
            checks.push('rule line is not in the target');
        if (quality !== undefined)
            checks.push(`quality: ${quality}`);
        if (occurrences > 1)
            checks.push(`rule appears ${occurrences} times in the target`);
        if (due)
            checks.push('review date has passed');
        if (stale)
            checks.push('source entry is stale or closed');
        if (isPrivate)
            checks.push('source is marked private; the agent review skips it');
        if (row.state === 'approved')
            checks.push('accepted but not applied yet');
        items.push({
            id: row.id,
            pattern: row.pattern ?? '',
            rule,
            target: row.target ?? '',
            path: resolved.path ?? '',
            paths: row.paths ?? '',
            pathInferred: resolved.inferred,
            state: row.state ?? '',
            scope: row.scope ?? '',
            review: row.review ?? '',
            verdict: row.verdict ?? '',
            // Boundary: rows carry the persisted `decided` field, which `EntryRow` does not declare.
            decided: row.decided ?? '',
            present,
            occurrences,
            due,
            stale,
            private: isPrivate,
            quality: quality ?? '',
            entry: entry
                ? {
                    id: entry.id,
                    status: entry.status,
                    count: entry.count,
                    last: entry.last,
                    summary: entry.summary ?? '',
                    action: entry.action ?? '',
                }
                : undefined,
            excerpt: targetText.slice(0, 4000),
            checks,
        });
    }
    const summary = {
        total: items.length,
        due: items.filter((item) => item.due).length,
        duplicate: items.filter((item) => item.occurrences > 1).length,
        missing: items.filter((item) => !item.present).length,
        stale: items.filter((item) => item.stale).length,
        private: items.filter((item) => item.private).length,
        approved: items.filter((item) => item.state === 'approved').length,
    };
    return { items, summary };
}
/**
 * Keep a rule and record the verdict.
 */
export function keepApplied(store, item, { verdict, note, config = {} } = {}) {
    const allowed = ['helped', 'neutral', 'hurt'];
    if (!allowed.includes(String(verdict)))
        throw new Error('verdict must be helped, neutral or hurt');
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
function retireSkill(file) {
    return withLock(file, () => {
        if (!fs.existsSync(file))
            return false;
        const retired = `${file}.retired-${Date.now()}`;
        fs.renameSync(file, retired);
        return true;
    });
}
/** Replace the old rule text inside a skill file, keeping a `.bak-<ts>` copy. */
function reviseSkill(file, oldRule, newRule) {
    return withLock(file, () => {
        const text = readIfFile(file);
        if (text.length === 0 || !text.includes(oldRule))
            return false;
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
export function retireApplied(store, item, { note, config = {}, logger } = {}) {
    if (!item.path)
        return { ok: false, changed: false, problem: 'the target path is unknown' };
    let changed = false;
    try {
        if (item.target === 'skill' || item.target === 'agents-scoped')
            changed = retireSkill(item.path);
        else
            changed = removeRule(item.path, item.rule, logger).changed;
    }
    catch (error) {
        if (isLockError(error))
            return { ok: false, changed: false, problem: errorMessage(error) };
        throw error;
    }
    const stamped = nowIso();
    const resolution = String(note ?? '').trim() || `Retired during review on ${stamped}.`;
    store.update(item.id, { state: 'rejected', decided: stamped, decidedBy: 'panel', resolution });
    if (item.entry?.id) {
        try {
            store.update(item.entry.id, { status: 'resolved', resolution: `Rule retired during review on ${stamped}.` });
        }
        catch {
            // The source entry may already be gone; the promotion record is enough.
        }
    }
    return { ok: true, changed };
}
/**
 * Revise a rule in place, keeping the promotion applied.
 */
export function reviseApplied(store, item, { rule, note, config = {}, logger }) {
    const value = String(rule ?? '').replace(/\s*\n\s*/g, ' ').trim();
    const problem = ruleProblem(value);
    if (problem !== undefined)
        return { ok: false, changed: false, problem };
    if (!item.path)
        return { ok: false, changed: false, problem: 'the target path is unknown' };
    let changed = false;
    try {
        if (item.target === 'skill' || item.target === 'agents-scoped')
            changed = reviseSkill(item.path, item.rule, value);
        else
            changed = replaceRule(item.path, item.rule, value, logger).changed;
    }
    catch (error) {
        if (isLockError(error))
            return { ok: false, changed: false, problem: errorMessage(error) };
        throw error;
    }
    if (!changed)
        return { ok: false, changed: false, problem: 'the rule line was not found in the target' };
    const stamped = nowIso();
    const review = dateAfter(Number(config?.promotion?.reviewAfterDays ?? 30));
    const entry = item.entry?.id ? store.get(item.entry.id) : undefined;
    const snippet = item.target === 'skill'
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
export function applyAccepted(store, item, { config = {}, logger, onApplied } = {}) {
    if (item.state !== 'approved')
        return { ok: false, problem: 'only an approved promotion can be applied' };
    if (!item.path)
        return { ok: false, problem: 'the target path is unknown' };
    const entry = item.entry?.id ? store.get(item.entry.id) : undefined;
    if (entry === undefined)
        return { ok: false, problem: 'the source entry is gone' };
    const rule = String(item.rule ?? '').trim();
    const paths = normalizePaths(item.paths);
    if (item.target === 'agents-scoped' && paths.length === 0)
        return { ok: false, problem: 'the scoped rule has no path globs' };
    const kind = item.target === 'skill' ? 'skill' : item.target === 'agents-scoped' ? 'scoped' : 'agents';
    const snippet = kind === 'skill'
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
/**
 * Whether the judge may see this item. A private item stays manual.
 */
export function judgeEligible(item) {
    return item.private !== true;
}
