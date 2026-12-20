/**
 * The shape of a rule that goes into an `AGENTS.md` file.
 *
 * One module holds the bar. An automatic write happens without a person reading
 * the line first, so the check it uses is the only thing standing between the
 * store and the file, and a rule drafted by hand has to be refused for exactly
 * the reasons a sweep refuses it. Two copies of this vocabulary drift, and the
 * drift is invisible until a bad rule is already in the context of every
 * session.
 *
 * No imports, on purpose: this is the bottom of the dependency graph, so both
 * the store (which applies a rule) and `promote.js` (which proposes one) can
 * depend on it without a cycle.
 *
 * @module dsh-self-improvement/rules
 */
/** A rule longer than this is a paragraph, and paragraphs do not get followed. */
export declare const RULE_MAX_CHARS = 320;
/** The parts of a store entry `agentsSnippet` reads for its provenance trail. */
export interface RuleSourceEntry {
    id?: unknown;
    count?: unknown;
    first?: unknown;
    fields?: {
        count?: unknown;
        first?: unknown;
        id?: unknown;
    };
}
/** A rule bullet found in a file, with the provenance suffix it carried. */
export interface RuleLineMatch {
    index: number;
    prefix: string;
    content: string;
    provenance: string;
}
/**
 * Why a rule cannot be applied, or `undefined` when it is fine.
 */
export declare function ruleProblem(rule: string): string | undefined;
/**
 * Normalize a rule into the one line the file holds.
 *
 * A line break inside a rule that passed the two-line check would split it into
 * two bullets, so it becomes a semicolon. A long dash becomes a comma because
 * the rest of these files is written without them, and the space the dash left
 * behind goes with it: `code — always` becomes `code, always` and never
 * `code , always`, which is what a naive replacement writes.
 *
 *
 */
export declare function ruleLine(rule: string): string;
/**
 * The bullet that goes into an `AGENTS.md` file.
 *
 * The provenance trail (`id`, `seen Nx since DATE`) is what makes the rule
 * reviewable later: it says which entry it came from and how much evidence
 * stood behind it at the moment it was written.
 *
 * The `rule` is an already normalized rule line.
 */
export declare function agentsSnippet(entry: RuleSourceEntry | undefined, rule: string): string;
/**
 * Whether a normalized rule already appears in a file's text.
 *
 * Comparison ignores the provenance suffix and case, so a second sweep does not
 * write the same instruction twice under a different id, and a rule a person
 * already added by hand counts as present.
 *
 *
 */
export declare function rulePresent(fileText: string, rule: string): boolean;
/**
 * Find the bullet that carries a rule, with its provenance.
 *
 *
 */
export declare function findRuleLine(fileText: string, rule: string): RuleLineMatch | undefined;
/**
 * How many bullet lines carry a rule, so the review can flag a duplicate.
 *
 *
 */
export declare function ruleCount(fileText: string, rule: string): number;
