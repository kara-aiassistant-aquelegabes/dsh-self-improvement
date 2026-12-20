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
import type { LoggerLike, StoreLike } from './types.js';
/** The policy and report files of the ruleset workspace. */
export interface RulesetPaths {
    policy: string;
    report: string;
}
/** Result of reading the ruleset report: the report, or why it is unavailable. */
export interface RulesetReportResult {
    available: boolean;
    path: string;
    report?: Record<string, unknown>;
    reason?: string;
}
/** Freshness of the last ruleset audit against the policy and sidecar on disk. */
export interface RulesetFreshness {
    policyMtime: string;
    reportAt: string;
    stale: boolean;
    sidecar: boolean;
    policyExists: boolean;
}
/** One mapped row of the report summary. */
export interface ReportSummaryRow {
    id: unknown;
    title: unknown;
    kind: unknown;
    status: unknown;
    detail: unknown;
    hits: unknown;
    base: unknown;
    rate: unknown;
    tier: unknown;
    bindTypes: unknown[];
    samples: unknown[];
}
/** The summary of a ruleset report the panel can show. */
export interface ReportSummary {
    at: unknown;
    windowHours: unknown;
    source: unknown;
    summary: unknown;
    rows: ReportSummaryRow[];
    total: number;
}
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
    instructions: string;
}
/** Files the ruleset uses by default. */
export declare function rulesetPaths(dshHome: string): RulesetPaths;
/**
 * Normalize an optional predicate for a rule. The value is the bind object from
 * a dsh-ruleset policy; the plugin does not evaluate it.
 */
export declare function normalizeCheck(value: unknown): string | undefined;
/**
 * Read the ruleset's last report.
 */
export declare function readRulesetReport(file: string): RulesetReportResult;
/**
 * Whether the last audit is older than the policy it should reflect.
 */
export declare function rulesetFreshness(dshHome: string): RulesetFreshness;
/** Summarize a ruleset report for the panel: header fields plus the first 100 rows. */
export declare function reportSummary(report: Record<string, unknown> | undefined): ReportSummary;
/**
 * Build the policy entries for the applied and verified promotions.
 *
 * A rule without a check is exported without a bind: dsh-ruleset keeps it
 * `unknown`, which is the correct outcome for a semantic rule.
 */
export declare function buildRulesetPolicy(store: StoreLike, options?: RulesetExportOptions): RulesetPolicy;
/**
 * Write the policy for the ruleset.
 *
 * - no policy: writes JSON (valid YAML) to the policy path;
 * - a JSON policy: merges the `si-` rules and backs up the old file;
 * - a YAML policy: writes a sidecar and never touches the user's file.
 */
export declare function exportRulesetPolicy(dshHome: string, store: StoreLike, logger?: LoggerLike, options?: RulesetExportOptions): RulesetExportResult;
