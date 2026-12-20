/**
 * Model-callable tools.
 *
 * Four tools, and the names say what they do. The model logs a lesson, searches
 * what is already there, updates an entry or a promotion, and turns a promotion
 * into a rule. In manual mode the promotion tool returns a proposal and a person
 * decides. In agent mode the same tool writes the rule through the validated
 * writer and settles the records, and the panel has no approval controls.
 *
 * Every tool that writes prose carries the store's language instruction in its
 * description, because that is the text the model reads on each turn.
 *
 * @module dsh-self-improvement/tools
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { MEMORY_ROLES, PRIORITIES, STATUSES, StoreError } from './store.js';
import { buildProposal, normalizePaths } from './promote.js';
import { applyPromotion } from './sweep.js';
import { clusterEntries } from './consolidate.js';
import { normalizeCheck } from './ruleset.js';
import { dateAfter, nowIso } from './ids.js';
import { languageDirective, languageOf } from './language.js';
/**
 * Recursively drop undefined fields so the result satisfies the JSON schema.
 *
 * @param value - freshly built tool result.
 * @returns JSON-safe value.
 */
function jsonSafe(value) {
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value;
    }
    if (Array.isArray(value))
        return value.map(jsonSafe);
    if (typeof value === 'object') {
        const result = {};
        for (const [key, child] of Object.entries(value)) {
            if (child !== undefined)
                result[key] = jsonSafe(child);
        }
        return result;
    }
    return null;
}
/** Render one JSON value as a single text block for the model. */
function renderJson(_args, value) {
    return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}
/** The output schema shared by every tool here: one JSON value. */
const OUTPUT = { schema: { type: 'json' }, render: renderJson };
/** Read a nested string field from an untyped execution object. */
function strAt(value, keys) {
    let current = value;
    for (const key of keys) {
        if (current === null || typeof current !== 'object')
            return '';
        current = current[key];
    }
    return typeof current === 'string' ? current : '';
}
/**
 * The session working directory, when the caller has one.
 *
 * @param {object} exec
 * @returns {string}
 */
function cwdOf(exec) {
    const candidates = [strAt(exec, ['agent', 'session', 'cwd']), strAt(exec, ['session', 'cwd']), strAt(exec, ['cwd'])];
    for (const value of candidates) {
        if (typeof value === 'string' && value.length > 0)
            return value;
    }
    return process.cwd();
}
/** The session id, when the host exposes one. */
function sessionOf(exec) {
    const candidates = [strAt(exec, ['agent', 'session', 'id']), strAt(exec, ['session', 'id'])];
    for (const value of candidates) {
        if (typeof value === 'string' && value.length > 0)
            return value;
    }
    return '';
}
/**
 * `learning_log`: record one lesson.
 *
 * @param {{store: object, note: (exec: object) => void, directive: string}} deps
 * @returns {object} a tool definition.
 */
function logTool(deps) {
    const { store, note, directive } = deps;
    return defineTool({
        name: 'learning_log',
        description: 'Record one lesson in the self-improvement store. Use it when the user corrects you, a tool or command fails, you discover a convention nobody documented, a document you trusted was outdated, or the user asks for a capability that does not exist. Log one entry per distinct lesson, in the moment, before the context is gone. The entry is queued for the judge automatically, so you do not need another call to keep the store clean. Pass a stable `pattern` slug: logging the same pattern again updates that entry and raises its recurrence count instead of creating a near duplicate, which is what makes a rule promotable later. Never paste secrets; the store scrubs the obvious ones and refuses very long entries. Skip typos and one-off noise that will never repeat. Set `memory` when the entry is more than a heuristic: directive for a method that must be followed, failure for a path to avoid, profile for a durable fact about the user or the environment. Add `evidence` with a short literal quote when one exists. ' +
            directive,
        parameters: {
            type: {
                type: 'string',
                required: true,
                description: 'One of: correction, knowledge-gap, best-practice, capability-gap, environment.',
            },
            summary: { type: 'string', required: true, description: 'One line: what was learned, in the form a future session can act on.' },
            details: { type: 'string', required: true, description: 'What happened, what was wrong, what is correct. Facts, not feelings.' },
            action: { type: 'string', required: true, description: 'The rule that prevents it next time. Imperative, concrete, one or two lines.' },
            pattern: { type: 'string', description: 'Stable slug for the recurrence key, e.g. verify-exit-code-before-claiming-tests. Without it the entry can never be promoted.' },
            area: { type: 'string', description: 'Free-form area slug, e.g. tests, build, docs, cli, deploy. Defaults to general.' },
            priority: { type: 'string', description: 'low, medium, high or critical. Defaults to medium.' },
            scope: { type: 'string', description: 'global, or workspace:<path> when the lesson is about one project. Defaults to global.' },
            kind: { type: 'string', description: 'learning (default) or error. Errors go to ERRORS.md with the exact failure text.' },
            memory: { type: 'string', description: `How to use the entry: ${MEMORY_ROLES.join(', ')}. Defaults to lesson. profile never becomes a rule.` },
            evidence: { type: 'string', description: 'A short literal quote that supports the entry. Optional; do not paste secrets.' },
            source: { type: 'string', description: 'user_feedback, tool_error or self_observation.' },
            related: { type: 'string', description: 'Comma-separated file paths this lesson touches.' },
            tags: { type: 'string', description: 'Comma-separated tags for filtering.' },
        },
        output: OUTPUT,
        async execute(args, exec) {
            const result = store.log({
                kind: args.kind,
                memory: args.memory,
                type: args.type,
                summary: args.summary,
                details: args.details,
                action: args.action,
                pattern: args.pattern,
                area: args.area,
                priority: args.priority,
                scope: args.scope,
                source: args.source,
                quote: args.evidence,
                session: sessionOf(exec),
                related: args.related,
                tags: args.tags,
            });
            const auto = note(exec, { id: result.entry.id, promotion: result.promotion?.id });
            const entry = result.entry;
            return jsonSafe({
                id: entry.id,
                created: result.created,
                file: entry.fields.type === 'tool-error' ? 'ERRORS.md' : 'LEARNINGS.md',
                pattern: entry.fields.pattern ?? null,
                memory: entry.fields.memory ?? 'lesson',
                count: Number(entry.fields.count ?? 1),
                tasks: Number(entry.fields.tasks ?? 1),
                status: entry.fields.status,
                judge: auto === undefined || auto === null
                    ? null
                    : auto.queued === true
                        ? { queued: true, note: 'The judge was queued for this entry. Its verdict lands in the store; if it needs your decision, it comes back to this chat at the end of the turn.' }
                        : { queued: false, reason: auto.reason ?? 'not queued' },
                promotion: result.promotion === undefined
                    ? null
                    : {
                        id: result.promotion.id,
                        state: result.promotion.fields.state,
                        note: 'The pattern crossed the promotion threshold. Call learning_promote to draft the rule. In manual mode it returns a proposal for the user; in agent mode it writes the rule and records the promotion.',
                    },
            });
        },
    });
}
/**
 * `learning_search`: read what the store already knows.
 *
 * @param {{store: object}} deps
 * @returns {object} a tool definition.
 */
function searchTool(deps) {
    const { store } = deps;
    return defineTool({
        name: 'learning_search',
        description: 'Read what the store already knows. Use it before starting work in an area with past lessons, before logging something that may already be there, and when the user asks what has been learned. Returns matching entries newest first, with counts by status and type so one call answers "is there anything about this" without paging. Set dueReview to list promotions whose review date has passed.',
        parameters: {
            query: { type: 'string', description: 'Free text matched against id, pattern, area, tags and every prose section.' },
            type: { type: 'string', description: 'Filter by entry type.' },
            memory: { type: 'string', description: `Filter by memory role: ${MEMORY_ROLES.join(', ')}.` },
            status: { type: 'string', description: 'Filter by status: pending, resolved, promoted or wont-fix.' },
            pattern: { type: 'string', description: 'Filter by pattern slug.' },
            area: { type: 'string', description: 'Filter by area slug.' },
            state: { type: 'string', description: 'Promotion state: pending, proposed, approved, applied, rejected or verified. Use approved to find proposals a person already accepted but no session has applied yet. In agent mode, applied is the settled state.' },
            dueReview: { type: 'boolean', description: 'Only promotions applied long enough ago to be due for review.' },
            limit: { type: 'number', description: 'Entries per page, 1 to 100. Defaults to 20.' },
            offset: { type: 'number', description: 'Entries to skip.' },
        },
        output: OUTPUT,
        async execute(args) {
            const result = store.search({
                query: args.query,
                type: args.type,
                memory: args.memory,
                status: args.status,
                pattern: args.pattern,
                area: args.area,
                state: args.state,
                dueReview: args.dueReview === true,
                limit: args.limit,
                offset: args.offset,
            });
            const stats = store.stats();
            return jsonSafe({
                total: result.total,
                entries: result.entries,
                counts: {
                    total: stats.total,
                    byStatus: stats.byStatus,
                    byType: stats.byType,
                    byMemory: stats.byMemory,
                    promotions: stats.promotions,
                },
            });
        },
    });
}
/**
 * `learning_update`: change one entry or move a promotion.
 *
 * @param {{store: object, configOf: () => object, directive: string}} deps
 * @returns {object} a tool definition.
 */
function updateTool(deps) {
    const { store, configOf, directive } = deps;
    return defineTool({
        name: 'learning_update',
        description: 'Change one entry, or move a promotion through its states. Use it to mark an entry resolved when the fix landed, to correct a summary you wrote badly, or to record a promotion outcome: state applied once the file edit happened, rejected when the user said no (or when the rule should not exist), verified with a verdict later. Entry ids start with LRN or ERR; promotion ids start with PMO and go in promotionId, not id. ' +
            directive,
        parameters: {
            id: { type: 'string', description: 'Entry id to update (LRN-… or ERR-…).' },
            status: { type: 'string', description: `One of: ${STATUSES.join(', ')}.` },
            priority: { type: 'string', description: `One of: ${PRIORITIES.join(', ')}.` },
            area: { type: 'string', description: 'New area slug.' },
            memory: { type: 'string', description: `New memory role: ${MEMORY_ROLES.join(', ')}.` },
            evidence: { type: 'string', description: 'Replacement supporting quote.' },
            tags: { type: 'string', description: 'Comma-separated tags.' },
            summary: { type: 'string', description: 'Replacement summary.' },
            details: { type: 'string', description: 'Replacement details.' },
            action: { type: 'string', description: 'Replacement prevention rule.' },
            resolution: { type: 'string', description: 'How it was resolved, or why a promotion was rejected.' },
            promotionId: { type: 'string', description: 'Promotion id (PMO-…) whose state you are recording.' },
            state: { type: 'string', description: 'pending, proposed, applied, rejected or verified.' },
            target: { type: 'string', description: 'agents-global, agents-project, agents-scoped or skill.' },
            paths: { type: 'string', description: 'Comma-separated globs for a scoped promotion.' },
            check: { type: 'string', description: 'Optional dsh-ruleset bind as JSON for this promotion.' },
            verdict: { type: 'string', description: 'Review verdict: helped, neutral or hurt.' },
            note: { type: 'string', description: 'Free text recorded with the promotion decision.' },
        },
        output: OUTPUT,
        async execute(args) {
            const config = configOf();
            if (typeof args.promotionId === 'string' && args.promotionId.length > 0) {
                const row = store.get(args.promotionId);
                if (row === undefined || row.type !== 'promotion') {
                    throw new StoreError('missing', `no promotion ${args.promotionId}`);
                }
                const patch = {};
                if (args.state !== undefined)
                    patch.state = args.state;
                if (args.target !== undefined)
                    patch.target = args.target;
                if (args.paths !== undefined)
                    patch.paths = normalizePaths(args.paths).join(', ');
                if (args.check !== undefined) {
                    try {
                        patch.check = normalizeCheck(args.check) ?? '';
                    }
                    catch (error) {
                        throw new StoreError('invalid', error instanceof Error ? error.message : String(error));
                    }
                }
                if (args.verdict !== undefined)
                    patch.verdict = args.verdict;
                const stamp = nowIso();
                if (args.state === 'applied' || args.state === 'rejected')
                    patch.decided = stamp;
                if (args.state === 'applied') {
                    patch.review = dateAfter(Number(config.promotion?.reviewAfterDays ?? 30));
                }
                if (args.note !== undefined)
                    patch.resolution = args.note;
                const updated = store.update(args.promotionId, patch);
                return jsonSafe({ id: updated.id, state: updated.fields.state, review: updated.fields.review ?? null, verdict: updated.fields.verdict ?? null });
            }
            if (typeof args.id !== 'string' || args.id.length === 0) {
                throw new StoreError('invalid', 'pass id for an entry or promotionId for a promotion');
            }
            if (args.id.startsWith('PMO-')) {
                throw new StoreError('invalid', `${args.id} is a promotion: put it in promotionId, not id`);
            }
            const updated = store.update(args.id, {
                status: args.status,
                priority: args.priority,
                area: args.area,
                memory: args.memory,
                quote: args.evidence,
                tags: args.tags,
                summary: args.summary,
                details: args.details,
                action: args.action,
                resolution: args.resolution,
            });
            return jsonSafe({
                id: updated.id,
                status: updated.fields.status,
                priority: updated.fields.priority,
                memory: updated.fields.memory ?? 'lesson',
                summary: updated.sections.summary ?? '',
            });
        },
    });
}
/**
 * `learning_consolidate`: show near-duplicate active entries without merging.
 *
 * @param {{store: object, configOf: () => object}} deps
 * @returns {object} a tool definition.
 */
function consolidateTool(deps) {
    const { store, configOf } = deps;
    return defineTool({
        name: 'learning_consolidate',
        description: 'Find active entries that say nearly the same thing under different patterns, plus possible contradictions between rules. Read-only: it returns groups and a suggested canonical entry; nothing is merged. Use it when the user asks to clean up the store or when you suspect a duplicate. Then call learning_merge with an explicit canonical and ids, after the user agrees in manual mode or when the group is clearly the same lesson.',
        parameters: {
            threshold: { type: 'number', description: 'Token overlap from 0.3 to 0.95. Defaults to the plugin setting, usually 0.55.' },
            area: { type: 'string', description: 'Only entries in this area.' },
            scope: { type: 'string', description: 'Only entries in this scope.' },
            limit: { type: 'number', description: 'Groups to return, 1 to 50.' },
        },
        output: OUTPUT,
        async execute(args) {
            return jsonSafe(clusterEntries(store, configOf(), {
                threshold: args.threshold,
                area: args.area,
                scope: args.scope,
                limit: args.limit,
            }));
        },
    });
}
/**
 * `learning_merge`: merge one consolidation group explicitly.
 *
 * @param {{store: object, directive: string}} deps
 * @returns {object} a tool definition.
 */
function mergeTool(deps) {
    const { store } = deps;
    return defineTool({
        name: 'learning_merge',
        description: 'Merge a group returned by learning_consolidate into one canonical entry. The merged entries are marked resolved with a pointer to the canonical; counts, tags, related files and supersedes are combined, and every write keeps a backup. Entries with a live promotion are refused, because the rule still points at the source. This is destructive in the sense that the other entries stop being active, so only merge a group you have checked.',
        parameters: {
            canonical: { type: 'string', required: true, description: 'Entry id to keep.' },
            ids: { type: 'string', required: true, description: 'Comma-separated ids to merge into the canonical, or a JSON array.' },
        },
        output: OUTPUT,
        async execute(args) {
            let ids = args.ids;
            if (typeof ids === 'string') {
                const text = ids.trim();
                if (text.startsWith('[')) {
                    try {
                        ids = JSON.parse(text);
                    }
                    catch {
                        throw new StoreError('invalid', 'ids must be an array or a comma-separated list');
                    }
                }
                else {
                    ids = text.split(',').map((id) => id.trim()).filter((id) => id.length > 0);
                }
            }
            if (!Array.isArray(ids))
                throw new StoreError('invalid', 'ids must be an array or a comma-separated list');
            const list = ids.filter((value) => typeof value === 'string');
            return jsonSafe(store.mergeEntries(String(args.canonical ?? ''), list));
        },
    });
}
/**
 * Which decision path this deployment uses.
 *
 * @param {object|undefined} config
 * @returns {'agent'|'manual'}
 */
function modeOf(config) {
    return config?.promotion?.mode === 'agent' ? 'agent' : 'manual';
}
/**
 * `learning_promote`: turn a pattern into permanent behaviour.
 *
 * @param {{store: object, configOf: () => object, dshHome: string, directive: string}} deps
 * @returns {object} a tool definition.
 */
function promoteTool(deps) {
    const { store, configOf, dshHome, directive, onApplied } = deps;
    return defineTool({
        name: 'learning_promote',
        description: 'Turn a pattern into a rule for permanent behaviour. It builds the path, the snippet and the hash, and records the promotion. In manual mode it returns the proposal for the user and writes nothing: show it, and only after they agree apply the edit with your normal file tools, then call learning_update with the promotionId and state applied. In agent mode it writes the rule itself, for agents-global, agents-project, agents-scoped or skill, and settles both records; apply: false stages it instead. Use it when the entry crossed the threshold, when the user asks to promote something, or when a lesson is better served by its own skill than by a line in AGENTS.md. ' +
            directive,
        parameters: {
            id: { type: 'string', description: 'Entry id to promote.' },
            pattern: { type: 'string', description: 'Pattern slug, when you do not have the entry id.' },
            target: { type: 'string', required: true, description: 'agents-global, agents-project, agents-scoped or skill.' },
            paths: { type: 'string', description: 'Required for agents-scoped: comma-separated globs, e.g. **/*.go,cmd/**/*.go.' },
            check: { type: 'string', description: 'Optional dsh-ruleset bind as JSON, e.g. {"type":"regex","sources":"commands","pattern":"^git push","target":"cmd"}. Only a rule with a check can be judged; without one the audit reads unknown.' },
            rule: { type: 'string', description: 'The rule to install, one or two imperative lines. Defaults to the entry action.' },
            note: { type: 'string', description: 'Why this belongs in the target file, recorded with the proposal.' },
            apply: { type: 'boolean', description: 'Agent mode only. Defaults to true; false records the proposal as staged and writes nothing. Ignored in manual mode.' },
        },
        output: OUTPUT,
        async execute(args, exec) {
            let row;
            if (typeof args.id === 'string' && args.id.length > 0) {
                row = store.get(args.id);
            }
            else if (typeof args.pattern === 'string' && args.pattern.length > 0) {
                row = store.search({ pattern: args.pattern, limit: 1 }).entries[0];
            }
            if (row === undefined) {
                throw new StoreError('missing', 'no entry matched: pass the entry id or a pattern slug that exists');
            }
            if (row.memory === 'profile') {
                throw new StoreError('invalid', 'a profile fact is context, not a rule. Log it as a lesson or a directive if it should become a rule, or update its memory role.');
            }
            const config = configOf();
            const mode = modeOf(config);
            const rule = String(args.rule ?? row.action ?? '').trim();
            const paths = normalizePaths(args.paths);
            let check;
            try {
                check = normalizeCheck(args.check);
            }
            catch (error) {
                throw new StoreError('invalid', error instanceof Error ? error.message : String(error));
            }
            if (args.target === 'agents-scoped' && paths.length === 0) {
                throw new StoreError('invalid', 'a scoped rule needs at least one path glob, for example **/*.go');
            }
            const proposal = buildProposal(row, args.target, {
                dshHome,
                cwd: cwdOf(exec),
                rule,
                paths,
                // The configured path wins over `$DSH_HOME/AGENTS.md`, because the
                // automatic path writes there and a proposal pointing somewhere else
                // would be an instruction about a file nothing else uses.
                agentsFile: config?.promotion?.agentsFile ?? '',
            });
            if (mode === 'agent' && proposal.target === 'skill' && proposal.exists && !proposal.alreadyPresent) {
                throw new StoreError('invalid', `${proposal.path} already exists and does not contain this rule; choose agents-global or edit that skill by hand`);
            }
            if (mode === 'agent' && proposal.target === 'agents-scoped' && proposal.exists && !proposal.alreadyPresent) {
                throw new StoreError('invalid', `${proposal.path} already exists and does not contain this rule; revise that scoped rule or choose another target`);
            }
            const record = store.proposePromotion(row.id, {
                target: args.target,
                rule,
                paths: paths.join(', '),
                check,
                snippet: proposal.snippet,
                details: args.note ?? proposal.instructions,
            });
            const shape = {
                promotionId: record.id,
                entryId: row.id,
                target: proposal.target,
                path: proposal.path,
                paths: proposal.paths ?? [],
                check: check ?? null,
                exists: proposal.exists,
                alreadyPresent: proposal.alreadyPresent,
                currentHash: proposal.currentHash,
                snippet: proposal.snippet,
                instructions: proposal.instructions,
            };
            if (mode !== 'agent') {
                return jsonSafe({
                    ...shape,
                    applied: false,
                    state: record.fields.state,
                    requiresApproval: true,
                    next: 'Show this to the user. On approval, write the snippet to the path with your normal tools, then call learning_update with promotionId and state=applied. On refusal, call it with state=rejected and the reason.',
                });
            }
            if (args.apply === false) {
                return jsonSafe({
                    ...shape,
                    applied: false,
                    state: 'proposed',
                    requiresApproval: false,
                    next: 'Staged only. Call learning_promote again with apply true, or write the snippet yourself and record learning_update with state applied.',
                });
            }
            const result = applyPromotion(store, record, {
                kind: proposal.target === 'skill' ? 'skill' : proposal.target === 'agents-scoped' ? 'scoped' : 'agents',
                path: proposal.path,
                snippet: proposal.snippet,
                rule,
                entryId: row.id,
                config,
                decidedBy: 'agent',
                onApplied,
            });
            if (result.ok === false) {
                return jsonSafe({
                    ...shape,
                    applied: false,
                    state: result.state,
                    requiresApproval: false,
                    problem: ('problem' in result ? result.problem : undefined) ?? 'the rule could not be applied',
                    next: 'The promotion is still staged. Fix the rule or choose another target, then call learning_promote again.',
                });
            }
            return jsonSafe({
                ...shape,
                applied: result.applied,
                created: result.created,
                alreadyPresent: result.alreadyPresent,
                state: result.state,
                review: result.review,
                requiresApproval: false,
                next: 'The rule was written and both records are settled. Agent mode has no approval step.',
            });
        },
    });
}
/**
 * The judge tool: same engine the panel button uses.
 *
 * @param {object} options
 * @returns {object} a tool definition.
 */
function judgeTool(deps) {
    const { judge, configOf, directive } = deps;
    return defineTool({
        name: 'learning_judge',
        description: 'Ask the judge to validate pending entries and rule on them: promote, keep, deny or needs-evidence. It is the same engine as the Judge section of the panel, and it costs a model call per entry, so use it when the user asks for it rather than on every turn. Entries denied by the judge become wont-fix, entries approved become approved, and a promote verdict creates a promotion proposal that still needs the human to apply it in manual mode. In agent mode, a promote verdict is applied by the plugin and only a rule it could not apply comes back to you. ' +
            directive,
        parameters: {
            ids: { type: 'string', description: 'Comma-separated entry ids to judge. Empty means the pending entries, oldest and most urgent first.' },
            limit: { type: 'number', description: 'Maximum entries to judge in this run, capped by the plugin setting.' },
            force: { type: 'boolean', description: 'Skip the fast judge and go straight to the text judge.' },
            dryRun: { type: 'boolean', description: 'Report what would be judged, and how many calls it would cost, without calling any model.' },
        },
        output: OUTPUT,
        async execute(args, exec) {
            const config = configOf();
            if (config?.judge?.enabled === false) {
                return jsonSafe({ ok: false, problem: 'the judge is turned off in the plugin settings' });
            }
            const ids = typeof args.ids === 'string' && args.ids.trim().length > 0
                ? args.ids
                    .split(',')
                    .map((id) => id.trim())
                    .filter((id) => id.length > 0)
                : undefined;
            if (args.dryRun === true) {
                const resolved = judge.resolveModels(judge.config().config);
                const rows = Array.isArray(ids) && ids.length > 0
                    ? ids.map((id) => judge.entryOf(id)).filter((row) => row !== undefined)
                    : judge.pendingEntries(Number(args.limit) || undefined);
                return jsonSafe({
                    ok: true,
                    dryRun: true,
                    entries: rows.map((row) => ({ id: row.id, status: row.status, priority: row.priority })),
                    models: resolved.models,
                    modelSource: resolved.source,
                });
            }
            return jsonSafe(await judge.judge({ ids, limit: args.limit, force: args.force === true, sessionId: sessionOf(exec) }));
        },
    });
}
export function registerTools(ctx, deps) {
    if (ctx.tools === undefined)
        return { sync: () => { }, dispose: () => { } };
    const { store, configOf, dshHome, judge, onApplied } = deps;
    const note = typeof deps.note === 'function' ? deps.note : () => { };
    let disposeMounted;
    let mountedLanguage;
    /** Register every tool once with the current language directive. */
    function mount(language) {
        if (typeof disposeMounted === 'function')
            disposeMounted();
        const directive = languageDirective(language);
        const tools = [
            logTool({ store, note, directive }),
            searchTool({ store }),
            updateTool({ store, configOf, directive }),
            promoteTool({ store, configOf, dshHome, directive, onApplied }),
            consolidateTool({ store, configOf }),
            mergeTool({ store }),
        ];
        if (judge !== undefined)
            tools.push(judgeTool({ judge, configOf, directive }));
        const toolsService = ctx.tools;
        const disposers = tools.map((tool) => toolsService.register(tool));
        disposeMounted = () => {
            for (const dispose of disposers)
                if (typeof dispose === 'function')
                    dispose();
        };
        mountedLanguage = language;
    }
    mount(languageOf(configOf()?.language));
    /** Re-register the tools when the configured language changed. */
    function sync() {
        const language = languageOf(configOf()?.language);
        if (language === mountedLanguage)
            return;
        try {
            mount(language);
        }
        catch (error) {
            ctx.logger?.('self-improvement')?.warn?.(`tool re-registration failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    return {
        sync,
        dispose: () => {
            if (typeof disposeMounted === 'function')
                disposeMounted();
            disposeMounted = undefined;
            mountedLanguage = undefined;
        },
    };
}
