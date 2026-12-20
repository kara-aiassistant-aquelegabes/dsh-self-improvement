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

import fs from 'node:fs';
import path from 'node:path';
import { withLock } from './lock.js';
import { slug } from './store.js';
import { LIMITS } from './config-loader.js';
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
  observe: { metric: string; expect: number; bind?: unknown; binds?: unknown };
  evidence: string;
  meta: { managedBy: string; source: string };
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
  conflicts: { id: string; reason: string }[];
  removed: string[];
  instructions: string;
}

/** A rule already present in a policy on disk, as parsed from JSON. */
interface ExistingPolicyRule {
  id: string;
  text?: unknown;
  meta?: { managedBy?: unknown };
  observe?: { bind?: unknown; binds?: unknown };
  [key: string]: unknown;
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
 * Normalize an optional predicate for a rule. The value is the bind object from
 * a dsh-ruleset policy; the plugin does not evaluate it.
 */
export function normalizeCheck(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new Error('check must be a JSON object with a type, for example {"type":"regex","sources":"commands","pattern":"^git push","target":"cmd"}');
    }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('check must be a JSON object with a type');
  }
  const record = parsed as Record<string, unknown>;
  if (typeof record.type !== 'string' || record.type.length === 0) {
    throw new Error('check needs a type, for example regex, path-boundary or count-threshold');
  }
  return JSON.stringify(record);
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

/** The policy rule id generated for one promotion. */
function ruleId(pattern: string, id: string): string {
  const base = slug(pattern ?? '', 40);
  const suffix = String(id ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `si-${base || 'rule'}${suffix ? `-${suffix}` : ''}`.slice(0, 80).replace(/-+$/, '');
}

/**
 * Build the policy entries for the applied and verified promotions.
 *
 * A rule without a check is exported without a bind: dsh-ruleset keeps it
 * `unknown`, which is the correct outcome for a semantic rule.
 */
export function buildRulesetPolicy(store: StoreLike, options: RulesetExportOptions = {}): RulesetPolicy {
  const onlyChecked = options.onlyChecked !== false;
  const rows = store
    .search({ type: 'promotion', limit: 500 })
    .entries.filter((row) => ['applied', 'verified'].includes(String(row.state ?? '')))
    .filter((row) => !onlyChecked || (typeof row.check === 'string' && row.check.trim().length > 0))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const rules: RulesetPolicyRule[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    const text = String(row.summary ?? '').trim();
    if (text.length === 0) continue;
    const id = ruleId(row.pattern, row.id);
    if (seen.has(id)) continue;
    seen.add(id);
    const entry = row.seeAlso ? store.get(row.seeAlso) : undefined;
    const memory = entry?.memory ?? 'lesson';
    const rule: RulesetPolicyRule = {
      id,
      kind: memory === 'directive' || memory === 'failure' ? 'constraint' : 'protocol',
      title: String(row.pattern || text).slice(0, 120),
      text,
      observe: { metric: slug(row.pattern ?? id, 40) || id, expect: 0 },
      evidence: row.seeAlso ? `self-improvement ${row.id}` : `self-improvement ${row.id}`,
      meta: { managedBy: 'dsh-self-improvement', source: row.id },
    };
    if (typeof row.check === 'string' && row.check.trim().length > 0) {
      try {
        rule.observe.bind = JSON.parse(row.check);
      } catch {
        // A malformed check must not make the whole export fail; leave it unbound.
      }
    }
    rules.push(rule);
  }
  return { version: 1, rules };
}

/** Whether a policy rule belongs to this plugin (issue #30: see the note in the later fix task). */
function managed(rule: ExistingPolicyRule): boolean {
  return rule?.meta?.managedBy === 'dsh-self-improvement' || String(rule?.id ?? '').startsWith('si-');
}

/** Whether two versions of one rule differ in text or bind. */
function ruleDiff(a: ExistingPolicyRule, b: RulesetPolicyRule): boolean {
  if (String(a?.text ?? '') !== String(b?.text ?? '')) return true;
  const bindA = JSON.stringify(a?.observe?.bind ?? a?.observe?.binds ?? null);
  const bindB = JSON.stringify(b?.observe?.bind ?? b?.observe?.binds ?? null);
  return bindA !== bindB;
}

/** Merge the generated rules into an existing policy, keeping foreign and edited rules. */
function mergePolicy(
  policy: Record<string, unknown>,
  rules: RulesetPolicyRule[],
): { policy: Record<string, unknown>; conflicts: { id: string; reason: string }[]; removed: string[] } {
  // Boundary: `policy` is JSON parsed from the ruleset's policy file on disk.
  const existing: ExistingPolicyRule[] = Array.isArray(policy?.rules) ? (policy.rules as ExistingPolicyRule[]) : [];
  const generated = new Map(rules.map((rule) => [rule.id, rule]));
  const kept: (ExistingPolicyRule | RulesetPolicyRule)[] = [];
  const conflicts: { id: string; reason: string }[] = [];
  const removed: string[] = [];
  for (const rule of existing) {
    if (!managed(rule)) {
      kept.push(rule);
      continue;
    }
    const next = generated.get(rule.id);
    if (next === undefined) {
      removed.push(rule.id);
      continue;
    }
    if (ruleDiff(rule, next)) {
      conflicts.push({ id: rule.id, reason: 'edited in the ruleset; the export kept your version' });
      kept.push(rule);
    } else {
      kept.push(next);
    }
    generated.delete(rule.id);
  }
  for (const rule of generated.values()) kept.push(rule);
  return { policy: { ...policy, version: Number(policy?.version ?? 1) || 1, rules: kept }, conflicts, removed };
}

/** Keep the newest policy backups beside the policy and drop the rest. */
function pruneBackups(policyPath: string, keep: number = LIMITS.backups.rulesetPolicyKept): void {
  const dir = path.dirname(policyPath);
  const prefix = `${path.basename(policyPath)}.bak-`;
  let names: string[] = [];
  try {
    names = fs.readdirSync(dir).filter((name) => name.startsWith(prefix)).sort();
  } catch {
    return;
  }
  for (const name of names.slice(0, Math.max(0, names.length - keep))) {
    try {
      fs.unlinkSync(path.join(dir, name));
    } catch {
      // A backup that cannot be removed is not a reason to fail the export.
    }
  }
}

/**
 * Write the policy for the ruleset.
 *
 * - no policy: writes JSON (valid YAML) to the policy path;
 * - a JSON policy: merges the `si-` rules and backs up the old file;
 * - a YAML policy: writes a sidecar and never touches the user's file.
 */
export function exportRulesetPolicy(
  dshHome: string,
  store: StoreLike,
  logger?: LoggerLike,
  options: RulesetExportOptions = {},
): RulesetExportResult {
  const { policy: policyPath } = rulesetPaths(dshHome);
  const onlyChecked = options.onlyChecked !== false;
  const policy = buildRulesetPolicy(store, { onlyChecked });
  const count = policy.rules.length;
  return withLock(policyPath, () => {
    const exists = fs.existsSync(policyPath);
    if (!exists) {
      if (count === 0) {
        return { written: false, path: policyPath, merged: false, count: 0, conflicts: [], removed: [], instructions: 'No rule carries a check to export.' };
      }
      fs.mkdirSync(path.dirname(policyPath), { recursive: true });
      fs.writeFileSync(policyPath, `${JSON.stringify(policy, null, 2)}\n`, 'utf8');
      logger?.info?.(`ruleset policy created at ${policyPath}`);
      return {
        written: true,
        path: policyPath,
        merged: false,
        count,
        conflicts: [],
        removed: [],
        instructions: 'policy.yaml created. Install or restart dsh-ruleset and run the audit.',
      };
    }
    let current: unknown;
    try {
      current = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
    } catch {
      const sidecar = `${policyPath}.self-improvement.yaml`;
      if (count === 0) {
        return { written: false, path: policyPath, merged: false, count: 0, conflicts: [], removed: [], instructions: 'The policy is YAML; no rule carries a check to write into the sidecar.' };
      }
      fs.mkdirSync(path.dirname(sidecar), { recursive: true });
      fs.writeFileSync(sidecar, `${JSON.stringify(policy, null, 2)}\n`, 'utf8');
      logger?.info?.(`ruleset policy is YAML; sidecar written to ${sidecar}`);
      return {
        written: true,
        path: sidecar,
        merged: false,
        sidecar: true,
        count,
        conflicts: [],
        removed: [],
        instructions:
          'Your policy.yaml is YAML and was not touched. The rules with a check were written to ' +
          `${sidecar}. Copy them into policy.yaml, or point DSH_RULESET_POLICY at the sidecar.`,
      };
    }
    const backup = `${policyPath}.bak-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      fs.copyFileSync(policyPath, backup);
    } catch {
      // The backup is best effort; the merge itself is still safe for a JSON file.
    }
    pruneBackups(policyPath);
    // Boundary: `current` is JSON parsed from the policy file above.
    const merged = mergePolicy(current as Record<string, unknown>, policy.rules);
    fs.writeFileSync(policyPath, `${JSON.stringify(merged.policy, null, 2)}\n`, 'utf8');
    logger?.info?.(`ruleset policy merged at ${policyPath}`);
    return {
      written: true,
      path: policyPath,
      merged: true,
      count,
      conflicts: merged.conflicts,
      removed: merged.removed,
      instructions:
        merged.conflicts.length > 0
          ? `policy.yaml updated, but ${merged.conflicts.length} rule(s) edited in the ruleset were preserved. Adjust the promotion or remove the rule to reconcile.`
          : 'policy.yaml updated. Run the dsh-ruleset audit to see the verdicts.',
    };
  });
}
