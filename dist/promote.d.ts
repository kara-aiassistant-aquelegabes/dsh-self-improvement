/**
 * Promotion proposals.
 *
 * A promotion is the moment a pattern stops being a note and becomes behaviour:
 * a line in AGENTS.md, a project rule, or a skill. The plugin never writes those
 * files itself. It builds the exact snippet, names the exact path, hashes what
 * is there now, and hands the decision to a person; the agent applies the edit
 * with its ordinary file tools after that person says yes.
 *
 * @module dsh-self-improvement/promote
 */
import { RULE_MAX_CHARS, agentsSnippet, ruleProblem } from './rules.js';
import type { RuleSourceEntry } from './rules.js';
/** Destinations a promotion can target. */
export declare const TARGETS: string[];
/** Where a promotion target lives, given the plugin and workspace context. */
export interface ResolveTargetContext {
    dshHome: string;
    cwd?: string;
    pattern?: string;
    agentsFile?: string;
}
/** The file a promotion target resolves to; scoped and skill targets carry a name. */
export type ResolvedTarget = {
    path: string;
    kind: 'agents';
} | {
    path: string;
    kind: 'scoped';
    name: string;
} | {
    path: string;
    kind: 'skill';
    name: string;
};
/** The parts of a store entry a proposal document reads. */
export interface ProposalEntry extends RuleSourceEntry {
    id?: string;
    summary?: string;
    details?: string;
    action?: string;
    pattern?: string;
    area?: string;
    memory?: string;
    quote?: string;
    session?: string;
    sections?: {
        details?: string;
    };
    fields?: {
        count?: unknown;
        memory?: string;
        pattern?: string;
        id?: string;
    };
}
/** Context for `buildProposal`: where the target lives and the rule text. */
export interface BuildProposalContext {
    dshHome: string;
    cwd?: string;
    rule: string;
    paths?: string | string[];
    pattern?: string;
    agentsFile?: string;
}
/** A built promotion proposal: snippet, target path and application instructions. */
export interface Proposal {
    target: string;
    path: string;
    paths: string[];
    exists: boolean;
    alreadyPresent: boolean;
    currentHash: string;
    snippet: string;
    instructions: string;
}
export { RULE_MAX_CHARS, agentsSnippet, ruleProblem };
/**
 * Where a target lives.
 *
 * `agents-global` follows the configured agents file when there is one: the
 * automatic path writes to `promotion.agentsFile`, and a proposal that named a
 * different file would hand the agent an instruction pointing at a path the
 * plugin does not use.
 */
export declare function resolveTarget(target: string, context: ResolveTargetContext): ResolvedTarget;
/**
 * Read a target file, treating absence as empty.
 */
export declare function readTarget(file: string): string;
/**
 * Stable short hash, so a proposal can be checked against the file it read.
 */
export declare function hashOf(text: string): string;
/**
 * A whole SKILL.md, for a rule that is too big for one line.
 */
export declare function skillDocument(entry: ProposalEntry, rule: string, name: string): string;
/**
 * Normalize the paths a scoped rule applies to.
 */
export declare function normalizePaths(value: string | string[] | null | undefined): string[];
/**
 * A scoped rule file, with its path globs in the frontmatter.
 */
export declare function scopedDocument(entry: ProposalEntry, rule: string, name: string, paths: string[]): string;
/**
 * Build the proposal for one entry.
 *
 * The entry is an entry row from the store.
 */
export declare function buildProposal(entry: ProposalEntry, target: string, context: BuildProposalContext): Proposal;
