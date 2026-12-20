/**
 * Reading the dsh-ruleset audit report and policy freshness.
 *
 * Split from ruleset.ts: this half only reads files the ruleset owns;
 * the policy export half lives there.
 */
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
/** Files the ruleset uses by default. */
export declare function rulesetPaths(dshHome: string): RulesetPaths;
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
