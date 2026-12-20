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

/** Files the ruleset uses by default. */
export function rulesetPaths(dshHome) {
  const root = path.join(dshHome, 'workspace');
  return {
    policy: path.join(root, 'policy.yaml'),
    report: path.join(root, '.ruleset', 'report.json'),
  };
}

/**
 * Normalize an optional predicate for a rule. The value is the bind object from
 * a dsh-ruleset policy; the plugin does not evaluate it.
 *
 * @param {unknown} value
 * @returns {string|undefined}
 */
export function normalizeCheck(value) {
  if (value === undefined || value === null || value === '') return undefined;
  let parsed = value;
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
  if (typeof parsed.type !== 'string' || parsed.type.length === 0) {
    throw new Error('check needs a type, for example regex, path-boundary or count-threshold');
  }
  return JSON.stringify(parsed);
}

/**
 * Read the ruleset's last report.
 *
 * @param {string} file
 * @returns {{available: boolean, path: string, report?: object, reason?: string}}
 */
export function readRulesetReport(file) {
  try {
    const text = fs.readFileSync(file, 'utf8');
    const report = JSON.parse(text);
    if (report === null || typeof report !== 'object') return { available: false, path: file, reason: 'invalid' };
    return { available: true, path: file, report };
  } catch (error) {
    return { available: false, path: file, reason: error?.code === 'ENOENT' ? 'not-found' : 'invalid' };
  }
}

/**
 * Whether the last audit is older than the policy it should reflect.
 *
 * @param {string} dshHome
 * @returns {{policyMtime: string, reportAt: string, stale: boolean, sidecar: boolean, policyExists: boolean}}
 */
export function rulesetFreshness(dshHome) {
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

/** @param {object} report @returns {object} */
export function reportSummary(report) {
  const rows = Array.isArray(report?.rows) ? report.rows : [];
  return {
    at: report?.at ?? '',
    windowHours: report?.windowHours ?? null,
    source: report?.source ?? null,
    summary: report?.summary ?? {},
    rows: rows.slice(0, 100).map((row) => ({
      id: row.id,
      title: row.title,
      kind: row.kind,
      status: row.status,
      detail: row.detail,
      hits: row.hits,
      base: row.base,
      rate: row.rate,
      tier: row.tier,
      bindTypes: row.bindTypes ?? [],
      samples: Array.isArray(row.samples) ? row.samples.slice(0, 2) : [],
    })),
    total: rows.length,
  };
}

/** @param {string} pattern @param {string} id @returns {string} */
function ruleId(pattern, id) {
  const base = slug(pattern ?? '', 40);
  const suffix = String(id ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `si-${base || 'rule'}${suffix ? `-${suffix}` : ''}`.slice(0, 80).replace(/-+$/, '');
}

/**
 * Build the policy entries for the applied and verified promotions.
 *
 * A rule without a check is exported without a bind: dsh-ruleset keeps it
 * `unknown`, which is the correct outcome for a semantic rule.
 *
 * @param {object} store
 * @returns {{version: number, rules: Array<object>}}
 */
export function buildRulesetPolicy(store, options = {}) {
  const onlyChecked = options.onlyChecked !== false;
  const rows = store
    .search({ type: 'promotion', limit: 500 })
    .entries.filter((row) => ['applied', 'verified'].includes(String(row.state ?? '')))
    .filter((row) => !onlyChecked || (typeof row.check === 'string' && row.check.trim().length > 0))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const rules = [];
  const seen = new Set();
  for (const row of rows) {
    const text = String(row.summary ?? '').trim();
    if (text.length === 0) continue;
    const id = ruleId(row.pattern, row.id);
    if (seen.has(id)) continue;
    seen.add(id);
    const entry = row.seeAlso ? store.get(row.seeAlso) : undefined;
    const memory = entry?.memory ?? 'lesson';
    const rule = {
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

/** @param {object} policy @param {object[]} rules @returns {object} */
function managed(rule) {
  return rule?.meta?.managedBy === 'dsh-self-improvement' || String(rule?.id ?? '').startsWith('si-');
}

function ruleDiff(a, b) {
  if (String(a?.text ?? '') !== String(b?.text ?? '')) return true;
  const bindA = JSON.stringify(a?.observe?.bind ?? a?.observe?.binds ?? null);
  const bindB = JSON.stringify(b?.observe?.bind ?? b?.observe?.binds ?? null);
  return bindA !== bindB;
}

function mergePolicy(policy, rules) {
  const existing = Array.isArray(policy?.rules) ? policy.rules : [];
  const generated = new Map(rules.map((rule) => [rule.id, rule]));
  const kept = [];
  const conflicts = [];
  const removed = [];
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

function pruneBackups(policyPath, keep = LIMITS.backups.rulesetPolicyKept) {
  const dir = path.dirname(policyPath);
  const prefix = `${path.basename(policyPath)}.bak-`;
  let names = [];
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
 *
 * @param {string} dshHome @param {object} store @param {object} [logger]
 * @returns {{written: boolean, path: string, merged: boolean, sidecar?: boolean, reason?: string, count: number, instructions: string}}
 */
export function exportRulesetPolicy(dshHome, store, logger, options = {}) {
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
    let current;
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
    const merged = mergePolicy(current, policy.rules);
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
