/**
 * Maintenance tools: show near-duplicate groups and merge one explicitly.
 *
 * @module dsh-self-improvement/tools-maintenance
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { StoreError } from './store.js';
import { clusterEntries } from './consolidate.js';
import { jsonSafe, OUTPUT } from './tools-support.js';
/**
 * `learning_consolidate`: show near-duplicate active entries without merging.
 *
 * @param {{store: object, configOf: () => object}} deps
 * @returns {object} a tool definition.
 */
export function consolidateTool(deps) {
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
export function mergeTool(deps) {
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
