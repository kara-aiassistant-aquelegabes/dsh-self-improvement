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
import { canonicalStringify, mergePolicy, pruneBackups } from './ruleset-merge.js';
import type { EntryRow, LoggerLike, StoreLike } from './types.js';
import { rulesetPaths } from './ruleset-report.js';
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
  unchanged?: boolean;
  path: string;
  merged: boolean;
  sidecar?: boolean;
  reason?: string;
  count: number;
  conflicts: { id: string; reason: string }[];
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
/**
 * Every promotion in the store, paging past the search page cap of 200.
 *
 * @param store - the learning store.
 * @returns all promotion rows in store order.
 */
export function allPromotions(store: StoreLike): EntryRow[] {
  const rows: EntryRow[] = [];
  let offset = 0;
  for (;;) {
    const page = store.search({ type: 'promotion', limit: 200, offset });
    rows.push(...page.entries);
    offset += page.entries.length;
    if (page.entries.length === 0 || offset >= page.total) break;
  }
  return rows;
}

export function buildRulesetPolicy(store: StoreLike, options: RulesetExportOptions = {}): RulesetPolicy {
  const onlyChecked = options.onlyChecked !== false;
  const rows = allPromotions(store)
    .filter((row) => ['applied', 'verified'].includes(String(row.state ?? '')))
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

/**
 * Count check coverage over every applied or verified promotion.
 *
 * @param store - the learning store.
 * @returns totals of applied promotions, with and without a check.
 */
export function rulesetCoverage(store: StoreLike): RulesetCoverage {
  const eligible = allPromotions(store).filter((row) => ['applied', 'verified'].includes(String(row.state ?? '')));
  const checked = eligible.filter((row) => typeof row.check === 'string' && row.check.trim().length > 0).length;
  return { applied: eligible.length, checked, unchecked: eligible.length - checked };
}

/**
 * Applied or verified promotions that carry no check yet, ordered by id.
 *
 * @param store - the learning store.
 * @returns candidate rows for the panel's check workflow.
 */
export function rulesetCandidates(store: StoreLike): RulesetCandidate[] {
  return allPromotions(store)
    .filter((row) => ['applied', 'verified'].includes(String(row.state ?? '')))
    .filter((row) => !(typeof row.check === 'string' && row.check.trim().length > 0))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)))
    .map((row) => ({ id: row.id, pattern: row.pattern, summary: row.summary, state: row.state }));
}

/**
 * Write the policy for the ruleset.
 *
 * - no policy: writes JSON (valid YAML) to the policy path;
 * - a JSON policy: merges the managed rules and backs up the old file, but
 *   only when the merged content actually differs from what is on disk;
 * - a YAML policy: writes a sidecar and never touches the user's file, with
 *   the same no-change skip when the sidecar already matches.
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
  const promotionStates = new Map(allPromotions(store).map((row) => [row.id, row.state]));
  return withLock(policyPath, () => {
    const exists = fs.existsSync(policyPath);
    if (!exists) {
      if (count === 0) {
        return { written: false, unchanged: false, path: policyPath, merged: false, count: 0, conflicts: [], removed: [], preserved: [], instructions: 'No rule carries a check to export.' };
      }
      fs.mkdirSync(path.dirname(policyPath), { recursive: true });
      fs.writeFileSync(policyPath, `${JSON.stringify(policy, null, 2)}\n`, 'utf8');
      logger?.info?.(`ruleset policy created at ${policyPath}`);
      return {
        written: true,
        unchanged: false,
        path: policyPath,
        merged: false,
        count,
        conflicts: [],
        removed: [],
        preserved: [],
        instructions: 'policy.yaml created. Install or restart dsh-ruleset and run the audit.',
      };
    }
    let current: unknown;
    try {
      current = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
    } catch {
      const sidecar = `${policyPath}.self-improvement.yaml`;
      if (count === 0) {
        return { written: false, unchanged: false, path: policyPath, merged: false, count: 0, conflicts: [], removed: [], preserved: [], instructions: 'The policy is YAML; no rule carries a check to write into the sidecar.' };
      }
      // An unchanged sidecar is left alone: no rewrite, no new copy to merge by hand.
      try {
        const existingSidecar: unknown = JSON.parse(fs.readFileSync(sidecar, 'utf8'));
        if (canonicalStringify(existingSidecar) === canonicalStringify(policy)) {
          return {
            written: false,
            unchanged: true,
            path: sidecar,
            merged: false,
            sidecar: true,
            count,
            conflicts: [],
            removed: [],
            preserved: [],
            instructions: 'The sidecar already reflects the ruleset export; nothing was written.',
          };
        }
      } catch {
        // Missing or unparseable sidecar: write it below.
      }
      fs.mkdirSync(path.dirname(sidecar), { recursive: true });
      fs.writeFileSync(sidecar, `${JSON.stringify(policy, null, 2)}\n`, 'utf8');
      logger?.info?.(`ruleset policy is YAML; sidecar written to ${sidecar}`);
      return {
        written: true,
        unchanged: false,
        path: sidecar,
        merged: false,
        sidecar: true,
        count,
        conflicts: [],
        removed: [],
        preserved: [],
        instructions:
          'Your policy.yaml is YAML and was not touched. The rules with a check were written to ' +
          `${sidecar}. Copy them into policy.yaml, or point DSH_RULESET_POLICY at the sidecar.`,
      };
    }
    // Boundary: `current` is JSON parsed from the policy file above.
    const merged = mergePolicy(current as Record<string, unknown>, policy.rules, promotionStates);
    if (canonicalStringify(current) === canonicalStringify(merged.policy)) {
      return {
        written: false,
        unchanged: true,
        path: policyPath,
        merged: true,
        count,
        conflicts: merged.conflicts,
        removed: [],
        preserved: merged.preserved,
        instructions: 'policy.yaml already reflects the ruleset export; nothing was written.',
      };
    }
    const backup = `${policyPath}.bak-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    try {
      fs.copyFileSync(policyPath, backup);
    } catch {
      // The backup is best effort; the merge itself is still safe for a JSON file.
    }
    pruneBackups(policyPath);
    fs.writeFileSync(policyPath, `${JSON.stringify(merged.policy, null, 2)}\n`, 'utf8');
    logger?.info?.(`ruleset policy merged at ${policyPath}`);
    return {
      written: true,
      unchanged: false,
      path: policyPath,
      merged: true,
      count,
      conflicts: merged.conflicts,
      removed: merged.removed,
      preserved: merged.preserved,
      instructions:
        merged.conflicts.length > 0
          ? `policy.yaml updated, but ${merged.conflicts.length} rule(s) kept from the ruleset or preserved over a missing promotion record. Adjust the promotion or remove the rule to reconcile.`
          : 'policy.yaml updated. Run the dsh-ruleset audit to see the verdicts.',
    };
  });
}
