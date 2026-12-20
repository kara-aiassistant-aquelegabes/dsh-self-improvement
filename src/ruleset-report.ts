/**
 * Reading the dsh-ruleset audit report and policy freshness.
 *
 * Split from ruleset.ts: this half only reads files the ruleset owns;
 * the policy export half lives there.
 */

import fs from 'node:fs';
import path from 'node:path';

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

/** The `code` of a thrown filesystem error, when it carries one. */
function errorCode(error: unknown): unknown {
  return error !== null && typeof error === 'object' && 'code' in error ? (error as { code?: unknown }).code : undefined;
}

/** Files the ruleset uses by default. */
export function rulesetPaths(dshHome: string): RulesetPaths {
  const root = path.join(dshHome, 'workspace');
  return {
    policy: path.join(root, 'policy.yaml'),
    report: path.join(root, '.ruleset', 'report.json'),
  };
}

/**
 * Read the ruleset's last report.
 */
export function readRulesetReport(file: string): RulesetReportResult {
  try {
    const text = fs.readFileSync(file, 'utf8');
    const report: unknown = JSON.parse(text);
    if (report === null || typeof report !== 'object') return { available: false, path: file, reason: 'invalid' };
    // Boundary: the report is JSON written by dsh-ruleset, not by this plugin.
    return { available: true, path: file, report: report as Record<string, unknown> };
  } catch (error) {
    return { available: false, path: file, reason: errorCode(error) === 'ENOENT' ? 'not-found' : 'invalid' };
  }
}

/**
 * Whether the last audit is older than the policy it should reflect.
 */
export function rulesetFreshness(dshHome: string): RulesetFreshness {
  const { policy, report } = rulesetPaths(dshHome);
  let policyMtime = 0;
  let policyExists = false;
  try {
    policyMtime = fs.statSync(policy).mtimeMs;
    policyExists = true;
  } catch {
    policyExists = false;
  }
  const read = readRulesetReport(report);
  const reportAt = read.available ? String(read.report?.at ?? '') : '';
  const reportAtMs = Date.parse(reportAt);
  const sidecarPath = `${policy}.self-improvement.yaml`;
  let sidecarMtime = 0;
  try {
    sidecarMtime = fs.statSync(sidecarPath).mtimeMs;
  } catch {
    sidecarMtime = 0;
  }
  const sidecar = sidecarMtime > 0;
  const stale =
    policyExists &&
    (!Number.isFinite(reportAtMs) || policyMtime > reportAtMs || (sidecar && sidecarMtime > reportAtMs));
  return {
    policyMtime: policyMtime > 0 ? new Date(policyMtime).toISOString() : '',
    reportAt,
    stale,
    sidecar,
    policyExists,
  };
}

/** Summarize a ruleset report for the panel: header fields plus the first 100 rows. */
export function reportSummary(report: Record<string, unknown> | undefined): ReportSummary {
  const rows: unknown[] = Array.isArray(report?.rows) ? report.rows : [];
  return {
    at: report?.at ?? '',
    windowHours: report?.windowHours ?? null,
    source: report?.source ?? null,
    summary: report?.summary ?? {},
    rows: rows.slice(0, 100).map((row) => {
      const record: Record<string, unknown> = row !== null && typeof row === 'object' ? (row as Record<string, unknown>) : {};
      return {
        id: record.id,
        title: record.title,
        kind: record.kind,
        status: record.status,
        detail: record.detail,
        hits: record.hits,
        base: record.base,
        rate: record.rate,
        tier: record.tier,
        bindTypes: Array.isArray(record.bindTypes) ? record.bindTypes : [],
        samples: Array.isArray(record.samples) ? record.samples.slice(0, 2) : [],
      };
    }),
    total: rows.length,
  };
}
