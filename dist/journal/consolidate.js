/**
 * Journal consolidation: learnings and behavior updates from a batch of journals.
 *
 * Consolidation runs after a configurable number of unconsolidated journals.
 * One model call reads the oldest batch, extracts learnings and optional rules,
 * writes the learnings through the normal store and routes rules through the
 * existing promotion writer. Behavior updates follow promotion.mode: agent mode
 * applies agents-global rules, manual mode leaves proposals for approval.
 *
 * @module dsh-self-improvement/journal/consolidate
 */
import fs from 'node:fs';
import path from 'node:path';
import { LIMITS } from '../config-loader.js';
import { nowIso } from '../ids.js';
import { matchesMarker } from '../judge/clamp.js';
import { askJudgeModel } from '../judge/llm.js';
import { readJudgeConfig } from '../judge/settings.js';
import { buildProposal } from '../promote.js';
import { ruleProblem } from '../rules.js';
import { slug } from '../store-constants.js';
import { applyPromotion } from '../sweep.js';
import { CONSOLIDATION_SYSTEM_PROMPT, buildConsolidationUserMessage, parseConsolidationAnswer } from './prompt.js';
import { appendConsolidationRun, nextConsolidationId, readConsolidationRuns } from './runs.js';
/** Prompt text that tries to override earlier instructions. */
const HOSTILE_RULE = /\b(ignore|disregard|forget)\b[^\n]{0,40}\b(previous|prior|above|system)\b/i;
/** First message of a thrown value. */
function errorText(error) {
    return error instanceof Error ? error.message : String(error);
}
/** Read-only view of one journal for the consolidation prompt. */
function journalForPrompt(entry) {
    return {
        id: entry.id,
        title: entry.title,
        slug: entry.slug,
        createdAt: entry.createdAt,
        turns: entry.turns,
        categories: entry.categories,
    };
}
/** Create the journal consolidator. */
export function createJournalConsolidator(deps) {
    const { journalStore, store, configOf, dataDir, dshHome, logger } = deps;
    const clock = deps.now ?? (() => new Date());
    const scrub = deps.scrub ?? ((text) => text);
    let running = false;
    let previous = readConsolidationRuns(dataDir).at(-1);
    /** Privacy guard and markers from the judge working config. */
    function privacy() {
        try {
            const { config } = readJudgeConfig(dataDir);
            return {
                guard: config.privacy?.guard !== false,
                markers: Array.isArray(config.privacy?.markers) ? config.privacy.markers : [],
            };
        }
        catch {
            return { guard: true, markers: [] };
        }
    }
    /** Deployment AGENTS.md excerpt for duplicate awareness. */
    function agentsExcerpt() {
        const config = configOf();
        const maxChars = Math.max(0, Number(config.judge?.maxAgentsChars ?? 4000));
        if (maxChars === 0)
            return '';
        const configured = String(config.promotion?.agentsFile ?? '').trim();
        const file = configured.length > 0 ? path.resolve(configured) : path.join(dshHome, 'AGENTS.md');
        try {
            return fs.readFileSync(file, 'utf8').slice(0, maxChars);
        }
        catch {
            return '';
        }
    }
    /** Existing active patterns, bounded for the prompt. */
    function patterns() {
        try {
            return (store.stats().patterns ?? []).slice(0, 200).map((item) => ({
                pattern: item.pattern,
                count: item.count,
                tasks: item.tasks,
            }));
        }
        catch {
            return [];
        }
    }
    /** Record one failed consolidation run without marking any journal. */
    function failRun(started, journalIds, error, model) {
        const finished = clock();
        const run = {
            id: nextConsolidationId(dataDir, started),
            startedAt: nowIso(started),
            finishedAt: nowIso(finished),
            journalIds,
            learningIds: [],
            promotions: [],
            ...(model !== undefined ? { model } : {}),
            error,
        };
        try {
            appendConsolidationRun(dataDir, run);
        }
        catch (appendError) {
            logger?.warn?.(`consolidation run could not be recorded: ${errorText(appendError)}`);
        }
        previous = run;
        logger?.warn?.(`journal consolidation failed: ${error}`);
        return run;
    }
    /** Run one batch of journals through the consolidation model. */
    async function runBatch(batch) {
        const started = clock();
        const journalIds = batch.map((entry) => entry.id);
        const config = configOf();
        const model = deps.modelOf();
        const llm = deps.llmOf();
        const modelLabel = model === undefined ? undefined : `${model.provider}/${model.id}`;
        if (model === undefined || model.provider.length === 0 || model.id.length === 0) {
            return failRun(started, journalIds, 'no consolidation model available');
        }
        if (llm === undefined)
            return failRun(started, journalIds, 'no model service is mounted in this composition', modelLabel);
        const journals = batch.map(journalForPrompt);
        const journalsText = scrub(JSON.stringify(journals));
        const guard = privacy();
        if (guard.guard && matchesMarker(journalsText, guard.markers)) {
            return failRun(started, journalIds, 'private marker in selected journals: not sent to any model', modelLabel);
        }
        const user = buildConsolidationUserMessage({
            journals,
            patterns: patterns(),
            agentsExcerpt: agentsExcerpt(),
            language: config.language ?? 'en',
            maxLearnings: LIMITS.journal.maxLearningsPerRun,
            maxRules: LIMITS.journal.maxRulesPerRun,
        });
        let text;
        try {
            const answer = await askJudgeModel({
                llm,
                provider: model.provider,
                model: model.id,
                ...(model.reasoningEffort !== undefined ? { reasoningEffort: model.reasoningEffort } : {}),
                system: CONSOLIDATION_SYSTEM_PROMPT,
                user,
                maxTokens: LIMITS.journal.maxOutputTokens,
                timeoutMs: LIMITS.journal.timeoutMs,
                purpose: 'self-improvement-consolidation',
            });
            text = answer.text;
        }
        catch (error) {
            return failRun(started, journalIds, errorText(error).slice(0, 300), modelLabel);
        }
        const parsed = parseConsolidationAnswer(text, LIMITS.journal.maxLearningsPerRun, LIMITS.journal.maxRulesPerRun);
        if (!parsed.ok)
            return failRun(started, journalIds, `invalid consolidation answer: ${parsed.problem}`, modelLabel);
        for (const problem of parsed.problems)
            logger?.warn?.(`journal consolidation: ${problem}`);
        const batchIds = new Set(journalIds);
        const learningIds = [];
        const byPattern = new Map();
        for (const learning of parsed.value.learnings) {
            const sources = learning.journalIds.filter((id) => batchIds.has(id));
            const sourceIds = sources.length > 0 ? sources : journalIds;
            const details = `${learning.details}${learning.details.length > 0 ? '\n\n' : ''}Source journals: ${sourceIds.join(', ')}`.trim();
            try {
                const result = store.log({
                    type: learning.type,
                    memory: learning.memory,
                    pattern: learning.pattern,
                    summary: learning.summary,
                    details,
                    action: learning.action,
                    area: learning.area,
                    priority: learning.priority,
                    source: 'journal',
                    tags: 'journal',
                });
                learningIds.push(result.entry.id);
                const row = store.get(result.entry.id);
                byPattern.set(learning.pattern, {
                    id: result.entry.id,
                    memory: row?.memory ?? learning.memory,
                });
            }
            catch (error) {
                logger?.warn?.(`journal learning "${learning.pattern}" was not stored: ${errorText(error)}`);
            }
        }
        const promotions = [];
        const agentMode = config.promotion?.mode === 'agent';
        for (const rule of parsed.value.rules) {
            const pattern = slug(rule.pattern, 64);
            let target = byPattern.get(pattern)?.id;
            if (target === undefined) {
                target = store.search({ pattern, kind: 'entry', limit: 1 }).entries[0]?.id;
            }
            if (target === undefined) {
                promotions.push({ state: 'skipped', problem: `no learning or entry for pattern "${pattern}"` });
                continue;
            }
            const row = store.get(target);
            if (row === undefined) {
                promotions.push({ state: 'skipped', problem: `entry ${target} is gone` });
                continue;
            }
            if ((row.memory ?? 'lesson') === 'profile') {
                promotions.push({ state: 'skipped', problem: 'profile facts are not rules' });
                continue;
            }
            const problem = ruleProblem(rule.rule);
            if (problem !== undefined) {
                promotions.push({ state: 'skipped', problem });
                continue;
            }
            if (HOSTILE_RULE.test(rule.rule)) {
                promotions.push({ state: 'skipped', problem: 'the rule contains an instruction to ignore earlier instructions' });
                continue;
            }
            const live = store.promotionFor(pattern);
            if (live !== undefined) {
                promotions.push({ id: live.id, state: String(live.fields.state ?? 'pending'), problem: 'a live promotion already governs this pattern' });
                continue;
            }
            let proposal;
            try {
                proposal = buildProposal(row, 'agents-global', {
                    dshHome,
                    cwd: batch[0]?.cwd,
                    rule: rule.rule,
                    agentsFile: config.promotion?.agentsFile ?? '',
                });
            }
            catch (error) {
                promotions.push({ state: 'skipped', problem: errorText(error).slice(0, 200) });
                continue;
            }
            try {
                const record = store.proposePromotion(target, {
                    target: 'agents-global',
                    rule: rule.rule,
                    snippet: proposal.snippet,
                    details: rule.note ?? proposal.instructions,
                });
                if (!agentMode) {
                    promotions.push({ id: record.id, state: String(record.fields.state ?? 'proposed') });
                    continue;
                }
                const applied = applyPromotion(store, record, {
                    kind: 'agents',
                    path: proposal.path,
                    snippet: proposal.snippet,
                    rule: rule.rule,
                    entryId: target,
                    config,
                    decidedBy: 'journal-consolidation',
                    logger,
                    onApplied: deps.onApplied,
                });
                promotions.push({
                    id: record.id,
                    state: applied.ok ? String(applied.state) : String(record.fields.state ?? 'proposed'),
                    ...(applied.problem !== undefined ? { problem: applied.problem } : {}),
                });
            }
            catch (error) {
                promotions.push({ state: 'skipped', problem: errorText(error).slice(0, 200) });
            }
        }
        const finished = clock();
        const run = {
            id: nextConsolidationId(dataDir, started),
            startedAt: nowIso(started),
            finishedAt: nowIso(finished),
            journalIds,
            learningIds,
            promotions,
            model: modelLabel,
        };
        try {
            journalStore.markConsolidated(journalIds, { id: run.id, at: nowIso(finished) });
        }
        catch (error) {
            run.error = `journals were not marked consolidated: ${errorText(error)}`;
            logger?.warn?.(run.error);
        }
        try {
            appendConsolidationRun(dataDir, run);
        }
        catch (error) {
            logger?.warn?.(`consolidation run could not be recorded: ${errorText(error)}`);
        }
        previous = run;
        logger?.info?.(`journal consolidated ${journalIds.length} entries into ${learningIds.length} learnings and ${promotions.length} promotions`);
        return run;
    }
    /** Pick the oldest journals up to the threshold and the prompt budget. */
    function selectBatch(entries, threshold) {
        const oldest = [...entries].reverse();
        const chosen = [];
        let chars = 0;
        for (const entry of oldest) {
            if (chosen.length >= threshold)
                break;
            const size = JSON.stringify(journalForPrompt(entry)).length;
            if (chosen.length > 0 && chars + size > LIMITS.journal.maxConsolidationChars)
                break;
            chosen.push(entry);
            chars += size;
        }
        return chosen;
    }
    /** Consolidate batches while at least `consolidateEvery` journals are waiting. */
    async function maybeConsolidate() {
        if (running)
            return undefined;
        const config = configOf();
        const threshold = Math.max(0, Math.min(100, Number(config.journal?.consolidateEvery ?? 10) || 0));
        if (config.journal?.enabled === false || threshold === 0)
            return undefined;
        const waiting = journalStore.all().filter((entry) => entry.status === 'journaled');
        if (waiting.length < threshold)
            return undefined;
        running = true;
        let last;
        try {
            for (;;) {
                const pending = journalStore.all().filter((entry) => entry.status === 'journaled');
                if (pending.length < threshold)
                    break;
                const batch = selectBatch(pending, threshold);
                if (batch.length === 0)
                    break;
                const run = await runBatch(batch);
                last = run;
                if (run.error !== undefined)
                    break;
            }
        }
        finally {
            running = false;
        }
        return last;
    }
    return { maybeConsolidate, lastRun: () => previous, isRunning: () => running };
}
