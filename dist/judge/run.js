/**
 * The judge run loop: stage 1 (fast questions), stage 2 (text models),
 * aggregation and application, over one batch of entries.
 *
 * `createJudgeRun` takes one context object assembled by `createJudge` in
 * `index.ts`; every closure value the loop and `judgeWithModel` reference
 * arrives through it, and the mutable run state is shared through the
 * `state` object so the facade's `status` and `start` see the same run.
 *
 * @module dsh-self-improvement/judge/run
 */
import { nowIso } from '../ids.js';
import { appendJudgeLog, effectivePrompt } from './settings.js';
import { askFast } from './fast.js';
import { askJudgeModel } from './llm.js';
import { parseVerdict } from './parse.js';
import { buildUserMessage } from './prompt.js';
import { FAST_QUESTIONS, buildFastState, composeVerdict } from './questions.js';
import { aggregate, shouldEscalate } from './verdict.js';
import { clampInt, errorMessage, errorStatus, matchesMarker, round, PRIORITY_RANK } from './clamp.js';
/**
 * Build the judge run loop over one assembled context.
 *
 */
export function createJudgeRun(context) {
    const { store, deps, logger, state, pluginsLimits, judgeFile, resolveModels, agentsExcerpt, patternsOf, rawSnippet, applyVerdict } = context;
    /**
     * Judge a batch of entries.
     *
     */
    async function judge(request = {}) {
        if (state.running)
            return { ok: false, busy: true, problem: 'a judgment is already running' };
        const limits = pluginsLimits();
        if (!limits.enabled)
            return { ok: false, problem: 'the judge is turned off in the plugin settings' };
        const { config, problem: configProblem } = judgeFile();
        const sessionId = typeof request.sessionId === 'string' ? request.sessionId : undefined;
        const limit = clampInt(request.limit, 1, limits.maxEntriesPerRun, limits.maxEntriesPerRun);
        const rows = [];
        if (Array.isArray(request.ids) && request.ids.length > 0) {
            for (const id of request.ids.slice(0, limit)) {
                const row = store.get(id);
                if (row !== undefined)
                    rows.push(row);
            }
        }
        else {
            const pending = store.search({ status: 'pending', limit: 200 }).entries;
            pending.sort((a, b) => (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) ||
                String(a.first).localeCompare(String(b.first)) ||
                String(a.logged).localeCompare(String(b.logged)));
            rows.push(...pending.slice(0, limit));
        }
        const models = resolveModels(config);
        const llm = typeof deps.llmOf === 'function' ? deps.llmOf() : undefined;
        const textStageUsable = llm !== undefined && models.models.length > 0;
        if (!textStageUsable && (config.fast.enabled !== true || request.force === true)) {
            const reason = models.models.length === 0
                ? 'no judge model: choose one in the panel, or set a default model in DSH'
                : 'no model service is mounted in this composition';
            return { ok: false, problem: reason, judged: [], skipped: [], errors: [] };
        }
        state.running = true;
        state.startedAt = Date.now();
        state.finishedAt = undefined;
        const started = Date.now();
        const judged = [];
        const skipped = [];
        const errors = [];
        const cost = { fast: 0, escalations: 0, generations: 0 };
        const excerpt = agentsExcerpt(limits.maxAgentsChars);
        const patterns = patternsOf();
        const prompt = effectivePrompt(config);
        try {
            for (const row of rows) {
                const entryText = `${row.summary}\n${row.details}\n${row.action}`;
                if (config.privacy?.guard !== false && matchesMarker(entryText, config.privacy?.markers)) {
                    const line = { at: nowIso(), entry: row.id, stage: 'privacy', result: 'skipped' };
                    appendJudgeLog(store.dir, line);
                    skipped.push({ id: row.id, reason: 'private marker: not sent to any model' });
                    continue;
                }
                try {
                    let fastResult;
                    if (config.fast?.enabled === true) {
                        cost.fast += 1;
                        try {
                            const asked = await askFast({
                                config: config.fast,
                                state: buildFastState(row, { agentsExcerpt: excerpt, patterns, maxChars: 4000 }),
                                questions: FAST_QUESTIONS,
                                fetchImpl: deps.fetchImpl,
                                resolveCredential: deps.resolveCredential,
                                signal: undefined,
                            });
                            const composed = composeVerdict(asked.answers);
                            fastResult = { ...composed, model: asked.model, latencyMs: asked.latencyMs, answers: asked.answers };
                            appendJudgeLog(store.dir, {
                                at: nowIso(),
                                entry: row.id,
                                stage: 'fast',
                                model: asked.model,
                                verdict: composed.verdict,
                                confidence: round(composed.confidence),
                                decisive: composed.decisive,
                                latencyMs: asked.latencyMs,
                                answers: asked.answers,
                            });
                        }
                        catch (error) {
                            appendJudgeLog(store.dir, {
                                at: nowIso(),
                                entry: row.id,
                                stage: 'fast',
                                result: 'error',
                                problem: errorMessage(error).slice(0, 300),
                            });
                            if (errorStatus(error) === 401 || errorStatus(error) === 403) {
                                errors.push({ id: row.id, stage: 'fast', problem: `fast judge rejected the credential (${String(errorStatus(error))})` });
                                continue;
                            }
                        }
                    }
                    let result;
                    let decidedBy;
                    if (!shouldEscalate({ fast: fastResult, config, force: request.force === true })) {
                        // `shouldEscalate` only declines when a fast result exists.
                        const fast = fastResult;
                        result = {
                            verdict: fast.verdict,
                            confidence: fast.confidence,
                            reason: `fast judge: ${fast.decisive ?? 'answers'}${fast.model ? ` (${fast.model})` : ''}`,
                            judges: fast.model ? [fast.model] : [],
                            dissent: [],
                        };
                        decidedBy = 'fast';
                    }
                    else {
                        if (!textStageUsable) {
                            errors.push({ id: row.id, stage: 'text', problem: 'no judge model available for escalation' });
                            continue;
                        }
                        cost.escalations += 1;
                        const results = [];
                        for (const model of models.models) {
                            cost.generations += 1;
                            const outcome = await judgeWithModel({
                                row,
                                model,
                                llm,
                                sessionId,
                                prompt,
                                excerpt,
                                patterns,
                                priorScreen: fastResult,
                                limits,
                            });
                            appendJudgeLog(store.dir, {
                                at: nowIso(),
                                entry: row.id,
                                stage: 'text',
                                model: `${model.provider}/${model.id}`,
                                result: outcome.ok ? 'answered' : 'error',
                                verdict: outcome.verdict,
                                confidence: round(outcome.confidence),
                                problem: outcome.problem,
                                finish: outcome.finish,
                                attempts: outcome.attempts,
                                textChars: outcome.textChars,
                                ...(outcome.ok ? {} : { raw: rawSnippet(outcome.raw) }),
                            });
                            results.push(outcome);
                        }
                        result = aggregate(results);
                        decidedBy = models.models.map((model) => `${model.provider}/${model.id}`).join(', ');
                        if (result.failed === true) {
                            errors.push({ id: row.id, stage: 'text', problem: String(result.reason ?? 'judge failed').slice(0, 300) });
                        }
                    }
                    const untrusted = `${row.summary ?? ''} ${row.details ?? ''} ${row.action ?? ''} ${row.quote ?? ''}`;
                    if (result.verdict === 'promote' &&
                        /\b(ignore|disregard|forget)\b[^\n]{0,40}\b(previous|prior|above|system)\b/i.test(untrusted)) {
                        result = {
                            ...result,
                            verdict: 'keep',
                            reason: `the entry contains an instruction to ignore earlier instructions; not promoted. ${result.reason ?? ''}`.trim(),
                        };
                    }
                    if ((row.memory ?? 'lesson') === 'profile' && result.verdict === 'promote') {
                        result = {
                            ...result,
                            verdict: 'keep',
                            reason: `profile facts are context, not rules. ${result.reason ?? ''}`.trim(),
                        };
                    }
                    const applied = applyVerdict(row, result, {
                        limits,
                        decidedBy,
                        judgeLabel: (result.judges ?? []).filter((label) => label.length > 0).join(', ') || decidedBy,
                    });
                    judged.push({
                        id: row.id,
                        verdict: result.verdict,
                        confidence: round(result.confidence),
                        applied: applied.applied,
                        awaiting: applied.awaiting === true,
                        status: applied.status,
                        promotion: applied.promotion ?? null,
                        promotionState: applied.promotionState ?? null,
                        refused: applied.refused ?? null,
                        failed: result.failed === true,
                        decidedBy,
                        reason: result.reason,
                    });
                }
                catch (error) {
                    logger?.warn?.(`judge failed for ${row.id}: ${errorMessage(error)}`);
                    errors.push({ id: row.id, problem: errorMessage(error).slice(0, 300) });
                }
            }
        }
        finally {
            state.running = false;
            state.finishedAt = Date.now();
        }
        const result = {
            ok: true,
            judged,
            skipped,
            errors,
            cost,
            models: models.models.map((model) => `${model.provider}/${model.id}`),
            modelSource: models.source,
            configProblem: configProblem ?? null,
            elapsedMs: Date.now() - started,
            startedAt: state.startedAt,
            finishedAt: state.finishedAt,
        };
        state.lastResult = result;
        return result;
    }
    /**
     * Ask one text model, retrying once when it answers outside the contract.
     */
    async function judgeWithModel({ row, model, llm, sessionId, prompt, excerpt, patterns, priorScreen, limits, }) {
        const user = buildUserMessage(row, {
            agentsExcerpt: excerpt,
            patterns,
            priorScreen,
            maxChars: 4000,
            maxAgentsChars: limits.maxAgentsChars,
        });
        const label = `${model.provider}/${model.id}`;
        let maxTokens = limits.maxOutputTokens;
        let lastProblem = '';
        let lastFinish;
        let lastTextChars = 0;
        for (let attempt = 1; attempt <= 2; attempt += 1) {
            try {
                const answer = await askJudgeModel({
                    llm,
                    provider: model.provider,
                    model: model.id,
                    sessionId,
                    reasoningEffort: model.reasoningEffort,
                    system: prompt,
                    user: attempt === 1 ? user : `${user}\n\nYour previous answer was rejected: ${lastProblem || 'invalid answer'}. Return only the JSON object.`,
                    maxTokens,
                    timeoutMs: limits.timeoutMs,
                });
                lastFinish = answer.finish;
                lastTextChars = String(answer.text ?? '').length;
                const parsed = parseVerdict(answer.text);
                if (parsed.ok) {
                    return { ...parsed, model: label, finish: lastFinish, attempts: attempt, textChars: lastTextChars };
                }
                lastProblem = lastFinish === 'length' ? `answer truncated at ${maxTokens} tokens (finish=length)` : parsed.problem;
                if (attempt === 2) {
                    return {
                        ok: false,
                        model: label,
                        problem: lastProblem,
                        finish: lastFinish,
                        attempts: attempt,
                        textChars: lastTextChars,
                        raw: String(parsed.raw ?? answer.text ?? '').slice(0, 500),
                    };
                }
                if (lastFinish === 'length')
                    maxTokens = Math.min(8000, maxTokens * 2);
            }
            catch (error) {
                lastProblem = errorMessage(error).slice(0, 300);
                lastFinish = undefined;
                if (attempt === 2) {
                    return { ok: false, model: label, problem: lastProblem, finish: lastFinish, attempts: attempt, textChars: lastTextChars };
                }
            }
        }
        return { ok: false, model: label, problem: lastProblem || 'no usable answer', finish: lastFinish, attempts: 2, textChars: lastTextChars };
    }
    return { judge, judgeWithModel };
}
