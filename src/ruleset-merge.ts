/**
 * Merging the generated rules into the ruleset policy on disk.
 *
 * Split from ruleset.ts: ownership checks, the merge itself, the
 * canonical comparison that makes exports idempotent, and backups.
 */

import fs from 'node:fs';
import path from 'node:path';
import { LIMITS } from './config-loader.js';
import type { RulesetPolicyRule } from './ruleset.js';

/** A rule already present in a policy on disk, as parsed from JSON. */
interface ExistingPolicyRule {
  id: string;
  text?: unknown;
  meta?: { managedBy?: unknown; source?: unknown };
  observe?: { bind?: unknown; binds?: unknown };
  [key: string]: unknown;
}

/**
 * Whether a policy rule belongs to this plugin.
 *
 * Only the managedBy marker counts: an `si-` id alone proves nothing, because
 * a person can write such a rule by hand in their own policy.
 */
export function managed(rule: ExistingPolicyRule): boolean {
  return rule?.meta?.managedBy === 'dsh-self-improvement';
}

/** Whether two versions of one rule differ in text or bind. */
function ruleDiff(a: ExistingPolicyRule, b: RulesetPolicyRule): boolean {
  if (String(a?.text ?? '') !== String(b?.text ?? '')) return true;
  const bindA = JSON.stringify(a?.observe?.bind ?? a?.observe?.binds ?? null);
  const bindB = JSON.stringify(b?.observe?.bind ?? b?.observe?.binds ?? null);
  return bindA !== bindB;
}

/** Stable JSON text of a parsed value, object keys sorted at every level. */
export function canonicalStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalStringify(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/**
 * Merge the generated rules into an existing policy, keeping foreign and edited rules.
 *
 * A managed rule whose promotion record still exists but is no longer
 * exported (rejected, or unchecked while only checked rules export) is
 * removed. A managed rule whose promotion record is missing from the store
 * is preserved and reported as a conflict, so an empty or wrong store can
 * never erase rules it cannot account for.
 */
export function mergePolicy(
  policy: Record<string, unknown>,
  rules: RulesetPolicyRule[],
  promotionStates: Map<string, string>,
): { policy: Record<string, unknown>; conflicts: { id: string; reason: string }[]; removed: string[]; preserved: string[] } {
  // Boundary: `policy` is JSON parsed from the ruleset's policy file on disk.
  const existing: ExistingPolicyRule[] = Array.isArray(policy?.rules) ? (policy.rules as ExistingPolicyRule[]) : [];
  const generated = new Map(rules.map((rule) => [rule.id, rule]));
  const kept: (ExistingPolicyRule | RulesetPolicyRule)[] = [];
  const conflicts: { id: string; reason: string }[] = [];
  const removed: string[] = [];
  const preserved: string[] = [];
  for (const rule of existing) {
    if (!managed(rule)) {
      kept.push(rule);
      continue;
    }
    const next = generated.get(rule.id);
    if (next === undefined) {
      const source = typeof rule.meta?.source === 'string' ? rule.meta.source : '';
      if (source.length > 0 && promotionStates.has(source)) {
        removed.push(rule.id);
      } else {
        preserved.push(rule.id);
        conflicts.push({ id: rule.id, reason: 'promotion record is missing from the store; the rule was kept' });
        kept.push(rule);
      }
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
  return { policy: { ...policy, version: Number(policy?.version ?? 1) || 1, rules: kept }, conflicts, removed, preserved };
}

/** Keep the newest policy backups beside the policy and drop the rest. */
export function pruneBackups(policyPath: string, keep: number = LIMITS.backups.rulesetPolicyKept): void {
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
