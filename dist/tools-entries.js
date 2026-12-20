/**
 * Entry tools: record a lesson, read what the store knows, update an entry.
 *
 * @module dsh-self-improvement/tools-entries
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { MEMORY_ROLES, PRIORITIES, STATUSES, StoreError } from './store.js';
import { normalizePaths } from './promote.js';
import { normalizeCheck } from './ruleset.js';
import { dateAfter, nowIso } from './ids.js';
import { jsonSafe, OUTPUT, sessionOf } from './tools-support.js';
/**
 * `learning_log`: record one lesson.
 *
 * @param {{store: object, note: (exec: object) => void, directive: string}} deps
 * @returns {object} a tool definition.
 */
export function logTool(deps) {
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
export function searchTool(deps) {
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
export function updateTool(deps) {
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
            check: { type: 'string', description: 'Optional dsh-ruleset bind as JSON for this promotion. For a mechanically checkable rule, generate the bind with ruleset_parse and pass it here; semantic rules stay unbound.' },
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
