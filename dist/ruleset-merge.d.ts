/**
 * Merging the generated rules into the ruleset policy on disk.
 *
 * Split from ruleset.ts: ownership checks, the merge itself, the
 * canonical comparison that makes exports idempotent, and backups.
 */
import type { RulesetPolicyRule } from './ruleset.js';
/** A rule already present in a policy on disk, as parsed from JSON. */
interface ExistingPolicyRule {
    id: string;
    text?: unknown;
    meta?: {
        managedBy?: unknown;
        source?: unknown;
    };
    observe?: {
        bind?: unknown;
        binds?: unknown;
    };
    [key: string]: unknown;
}
/**
 * Whether a policy rule belongs to this plugin.
 *
 * Only the managedBy marker counts: an `si-` id alone proves nothing, because
 * a person can write such a rule by hand in their own policy.
 */
export declare function managed(rule: ExistingPolicyRule): boolean;
/** Stable JSON text of a parsed value, object keys sorted at every level. */
export declare function canonicalStringify(value: unknown): string;
/**
 * Merge the generated rules into an existing policy, keeping foreign and edited rules.
 *
 * A managed rule whose promotion record still exists but is no longer
 * exported (rejected, or unchecked while only checked rules export) is
 * removed. A managed rule whose promotion record is missing from the store
 * is preserved and reported as a conflict, so an empty or wrong store can
 * never erase rules it cannot account for.
 */
export declare function mergePolicy(policy: Record<string, unknown>, rules: RulesetPolicyRule[], promotionStates: Map<string, string>): {
    policy: Record<string, unknown>;
    conflicts: {
        id: string;
        reason: string;
    }[];
    removed: string[];
    preserved: string[];
};
/** Keep the newest policy backups beside the policy and drop the rest. */
export declare function pruneBackups(policyPath: string, keep?: number): void;
export {};
