/**
 * Verdict aggregation, escalation and application: the pure decision pieces
 * of the judge engine, plus the one function that writes a verdict to the
 * store.
 *
 * @module dsh-self-improvement/judge/verdict
 */
import { nowIso } from '../ids.js';
import { buildProposal } from '../promote.js';
import { applyPromotion } from '../sweep.js';
import { VERDICTS } from './prompt.js';
import { errorMessage } from './clamp.js';
/**
 * Aggregate several text judges into one verdict.
 *
 * Majority wins; a tie goes to the side with the higher mean confidence. A judge
 * that failed does not vote, and a run where fewer than half answered is not a
 * decision at all.
 *
 */
export function aggregate(results) {
    const all = Array.isArray(results) ? results : [];
    const ok = all.filter((item) => item.ok === true && item.verdict !== undefined && VERDICTS.includes(item.verdict));
    const failed = all.filter((item) => item.ok !== true);
    if (all.length === 0) {
        return { verdict: 'needs-evidence', confidence: 0, reason: 'no judge answered', judges: [], dissent: [], failed: true };
    }
    if (ok.length === 0) {
        return {
            verdict: 'needs-evidence',
            confidence: 0,
            reason: `every judge failed: ${failed.map((item) => item.problem ?? 'unknown').join('; ').slice(0, 400)}`,
            judges: [],
            dissent: [],
            failed: true,
        };
    }
    if (all.length > 1 && ok.length * 2 <= all.length) {
        return {
            verdict: 'needs-evidence',
            confidence: 0,
            reason: `${failed.length} of ${all.length} judges failed, so the majority is not a decision`,
            judges: ok.map((item) => item.model ?? '').filter(Boolean),
            dissent: [],
            failed: true,
        };
    }
    const byVerdict = new Map();
    for (const item of ok) {
        const bucket = byVerdict.get(item.verdict) ?? { verdict: item.verdict, items: [] };
        bucket.items.push(item);
        byVerdict.set(item.verdict, bucket);
    }
    let winner;
    for (const bucket of byVerdict.values()) {
        const mean = bucket.items.reduce((sum, item) => sum + Number(item.confidence ?? 0), 0) / bucket.items.length;
        const score = { bucket, count: bucket.items.length, mean };
        if (winner === undefined ||
            score.count > winner.count ||
            (score.count === winner.count && score.mean > winner.mean)) {
            winner = score;
        }
    }
    // `ok` is non-empty here, so a winner was picked.
    const winning = winner;
    const items = winning.bucket.items;
    const confidence = items.reduce((sum, item) => sum + Number(item.confidence ?? 0), 0) / items.length;
    const primary = items[0];
    const dissent = ok
        .filter((item) => item.verdict !== winning.bucket.verdict)
        .map((item) => `${item.model ?? 'judge'}: ${item.verdict} (${item.reason ?? ''})`.trim());
    const reason = byVerdict.size === 1
        ? String(primary.reason ?? '').trim()
        : `${String(primary.reason ?? '').trim()}${dissent.length > 0 ? ` | dissent: ${dissent.join(' ; ').slice(0, 400)}` : ''}`;
    const result = {
        verdict: winning.bucket.verdict,
        confidence,
        reason,
        judges: items.map((item) => item.model ?? '').filter(Boolean),
        dissent,
        failed: false,
    };
    const withRule = items.find((item) => typeof item.rule === 'string' && item.rule.length > 0);
    if (withRule !== undefined) {
        result.rule = withRule.rule;
        result.target = withRule.target;
    }
    return result;
}
/**
 * Whether stage 2 has to run.
 *
 */
export function shouldEscalate({ fast, config, force }) {
    if (force === true)
        return true;
    if (fast === undefined || fast === null)
        return true;
    if (config?.fast?.enabled !== true)
        return true;
    const escalation = config.escalation ?? {};
    const confidence = Number(fast.confidence ?? 0);
    if (fast.verdict === 'promote' && escalation.alwaysForPromote !== false)
        return true;
    if (confidence < Number(escalation.escalateBelow ?? 0.65))
        return escalation.escalateWhenUnsure === true;
    if (confidence >= Number(escalation.applyAbove ?? 0.85))
        return false;
    return true;
}
/**
 * Mark the entry as judged and apply what the verdict allows.
 *
 * In manual mode a promote verdict creates a proposal and the entry waits for
 * a person. In agent mode the same verdict is applied through the shared
 * writer, and only a rule that could not be written is handed back.
 *
 */
export function applyVerdict(row, result, options, context) {
    const { store, configOf, dshHome, logger } = context;
    if (result.failed === true) {
        // Infrastructure failure is not a verdict. The row stays exactly as it
        // was, so the next run retries it and no false "needs-evidence" sticks.
        return { applied: false, status: row.status, awaiting: true, failed: true };
    }
    const confidence = Number(result.confidence ?? 0);
    const passes = confidence >= options.limits.minConfidenceToApply && result.verdict !== 'needs-evidence';
    const patch = {
        judged: nowIso(),
        judgement: result.verdict,
        confidence,
        judge: options.judgeLabel,
        decidedBy: options.decidedBy,
        judgeReason: result.reason,
    };
    let status = row.status;
    let promotion;
    let promotionState;
    let refused;
    const pluginConfig = typeof configOf === 'function' ? (configOf() ?? {}) : {};
    const agentMode = pluginConfig?.promotion?.mode === 'agent';
    if (passes && result.verdict === 'deny') {
        status = 'wont-fix';
        patch.status = status;
        patch.resolution = `Refused by judge: ${result.reason}`.slice(0, 900);
    }
    else if (passes && result.verdict === 'keep') {
        status = 'approved';
        patch.status = status;
    }
    else if (passes && result.verdict === 'promote') {
        status = 'approved';
        patch.status = status;
        const rule = String(result.rule ?? '').trim();
        const target = result.target === 'skill' ? 'skill' : 'agents-global';
        try {
            const proposal = buildProposal(row, target, {
                dshHome,
                cwd: dshHome,
                rule,
                agentsFile: pluginConfig?.promotion?.agentsFile ?? '',
            });
            const record = store.proposePromotion(row.id, {
                target,
                rule,
                snippet: proposal.snippet,
                details: `Proposed by the judge. ${result.reason}`.slice(0, 1200),
            });
            promotion = record?.id;
            patch.target = target;
            if (agentMode) {
                const written = applyPromotion(store, record, {
                    kind: target === 'skill' ? 'skill' : 'agents',
                    path: proposal.path,
                    snippet: proposal.snippet,
                    rule,
                    entryId: row.id,
                    config: pluginConfig,
                    decidedBy: options.judgeLabel,
                    logger,
                });
                if (written.ok === true) {
                    promotionState = written.state;
                    status = 'promoted';
                    patch.status = status;
                }
                else {
                    refused = written.problem ?? 'the rule could not be applied';
                    logger?.warn?.(`promotion could not be applied for ${row.id}: ${refused}`);
                }
            }
        }
        catch (error) {
            // A rule that fails the bar produces no proposal, and the verdict said
            // promote. Swallowing that leaves the entry approved with no rule
            // anywhere, which reads as settled. It is not, so the failure is
            // recorded and the case is handed back.
            refused = errorMessage(error);
            logger?.warn?.(`promotion could not be proposed for ${row.id}: ${refused}`);
        }
    }
    // The store serializes `confidence` as written; the patch shape is the host boundary.
    store.update(row.id, patch);
    // Manual mode waits for a person on any proposal. Agent mode only awaits
    // when the rule could not be written or the verdict was below the bar.
    const awaiting = !passes ||
        (promotion !== undefined && (agentMode ? promotionState !== 'applied' : true)) ||
        refused !== undefined;
    return { applied: passes, status, promotion, promotionState, awaiting, refused };
}
