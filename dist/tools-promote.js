/**
 * Promotion tool: turn a pattern into a rule for permanent behaviour.
 *
 * @module dsh-self-improvement/tools-promote
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { StoreError } from './store.js';
import { buildProposal, normalizePaths } from './promote.js';
import { applyPromotion } from './sweep.js';
import { normalizeCheck } from './ruleset.js';
import { cwdOf, jsonSafe, OUTPUT } from './tools-support.js';
/**
 * Which decision path this deployment uses.
 *
 * @param {object|undefined} config
 * @returns {'agent'|'manual'}
 */
export function modeOf(config) {
    return config?.promotion?.mode === 'agent' ? 'agent' : 'manual';
}
/**
 * `learning_promote`: turn a pattern into permanent behaviour.
 *
 * @param {{store: object, configOf: () => object, dshHome: string, directive: string}} deps
 * @returns {object} a tool definition.
 */
export function promoteTool(deps) {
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
            check: { type: 'string', description: 'Optional dsh-ruleset bind as JSON, e.g. {"type":"regex","sources":"commands","pattern":"^git push","target":"cmd"}. For a mechanically checkable rule, generate the bind with ruleset_parse and pass it here; semantic rules stay unbound. Only a rule with a check can be judged; without one the audit reads unknown.' },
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
