/**
 * Judge tool: the same engine the panel button uses.
 *
 * @module dsh-self-improvement/tools-judge
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { jsonSafe, OUTPUT, sessionOf } from './tools-support.js';
/**
 * The judge tool: same engine the panel button uses.
 *
 * @param {object} options
 * @returns {object} a tool definition.
 */
export function judgeTool(deps) {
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
