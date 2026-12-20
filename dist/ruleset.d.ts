/**
 * Integration with dsh-ruleset.
 *
 * The ruleset owns a `policy.yaml` and audits native DSH events against the
 * predicates in it. This plugin owns the store and the promotion ledger. The
 * bridge is deliberately narrow:
 *
 * 1. Read the ruleset's last report from `~/.dsh/workspace/.ruleset/report.json`.
 * 2. Export the applied rules as a policy. A rule can carry an optional `check`,
 *    which is a dsh-ruleset bind object; without it the ruleset marks the rule
 *    `unknown`, never `pass`.
 *
 * The bridge never runs the ruleset, never edits AGENTS.md and never overwrites a
 * YAML policy it cannot parse. An existing YAML policy gets a sidecar instead.
 *
 * @module dsh-self-improvement/ruleset
 */
import type { EntryRow, LoggerLike, StoreLike } from './types.js';
export { readRulesetReport, reportSummary, rulesetFreshness, rulesetPaths } from './ruleset-report.js';
export type { ReportSummary, ReportSummaryRow, RulesetFreshness, RulesetPaths, RulesetReportResult } from './ruleset-report.js';
/** Options of `buildRulesetPolicy` and `exportRulesetPolicy`. */
export interface RulesetExportOptions {
    onlyChecked?: boolean;
}
/** One policy rule this plugin generates for an applied promotion. */
export interface RulesetPolicyRule {
    id: string;
    kind: string;
    title: string;
    text: string;
    observe: {
        metric: string;
        expect: number;
        bind?: unknown;
        binds?: unknown;
    };
    evidence: string;
    meta: {
        managedBy: string;
        source: string;
    };
}
/** The generated policy document. */
export interface RulesetPolicy {
    version: number;
    rules: RulesetPolicyRule[];
}
/** Result of `exportRulesetPolicy`. */
export interface RulesetExportResult {
    written: boolean;
    unchanged?: boolean;
    path: string;
    merged: boolean;
    sidecar?: boolean;
    reason?: string;
    count: number;
    conflicts: {
        id: string;
        reason: string;
    }[];
    removed: string[];
    preserved: string[];
    instructions: string;
}
/** How many applied or verified promotions carry a ruleset check. */
export interface RulesetCoverage {
    applied: number;
    checked: number;
    unchecked: number;
}
/** One applied or verified promotion that carries no check yet. */
export interface RulesetCandidate {
    id: string;
    pattern: string;
    summary: string;
    state: string;
}
/**
 * Normalize an optional predicate for a rule. The value is the bind object from
 * a dsh-ruleset policy; the plugin does not evaluate it.
 */
export declare function normalizeCheck(value: unknown): string | undefined;
/**
 * Build the policy entries for the applied and verified promotions.
 *
 * A rule without a check is exported without a bind: dsh-ruleset keeps it
 * `unknown`, which is the correct outcome for a semantic rule.
 */
/**
 * Every promotion in the store, paging past the search page cap of 200.
 *
 * @param store - the learning store.
 * @returns all promotion rows in store order.
 */
export declare function allPromotions(store: StoreLike): EntryRow[];
export declare function buildRulesetPolicy(store: StoreLike, options?: RulesetExportOptions): RulesetPolicy;
/**
 * Count check coverage over every applied or verified promotion.
 *
 * @param store - the learning store.
 * @returns totals of applied promotions, with and without a check.
 */
export declare function rulesetCoverage(store: StoreLike): RulesetCoverage;
/**
 * Applied or verified promotions that carry no check yet, ordered by id.
 *
 * @param store - the learning store.
 * @returns candidate rows for the panel's check workflow.
 */
export declare function rulesetCandidates(store: StoreLike): RulesetCandidate[];
/**
 * Write the policy for the ruleset.
 *
 * - no policy: writes JSON (valid YAML) to the policy path;
 * - a JSON policy: merges the managed rules and backs up the old file, but
 *   only when the merged content actually differs from what is on disk;
 * - a YAML policy: writes a sidecar and never touches the user's file, with
 *   the same no-change skip when the sidecar already matches.
 */
export declare function exportRulesetPolicy(dshHome: string, store: StoreLike, logger?: LoggerLike, options?: RulesetExportOptions): RulesetExportResult;
