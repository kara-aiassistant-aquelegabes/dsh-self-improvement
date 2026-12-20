/**
 * Near-duplicate detection and explicit merging for the store.
 *
 * The store already deduplicates by `pattern`. Two entries can still say the
 * same thing under different slugs, especially after a wording change. This
 * module groups those active entries by token overlap and lets a person or the
 * agent merge one group. A group is only a suggestion; the merge is a separate,
 * explicit action with a backup.
 *
 * Entries with a live promotion are left out. Merging the source of a rule while
 * the rule is applied would make the provenance point at a resolved duplicate.
 *
 * @module dsh-self-improvement/consolidate
 */
import type { ConfigShape, EntryRow, MergeResult, StoreLike } from './types.js';
/** Options accepted by `clusterEntries`, on top of the configured defaults. */
export interface ClusterOptions {
    threshold?: number;
    limit?: number;
    area?: string;
    scope?: string;
}
/** One entry inside a cluster, scored against the canonical entry. */
export interface ClusterItem {
    id: string;
    pattern: string;
    summary: string;
    action: string;
    memory: string;
    status: string;
    count: number;
    tasks: number;
    first: string;
    last: string;
    tags: string;
    similarity: number;
}
/** A group of near-duplicate entries and the entry a merge would keep. */
export interface Cluster {
    id: string;
    canonical: {
        id: string;
        pattern: string;
        summary: string;
        memory: string;
    };
    items: ClusterItem[];
    size: number;
    maxSimilarity: number;
}
/** Two similar entries whose actions disagree in direction (prohibition vs directive). */
export interface ClusterConflict {
    a: {
        id: string;
        pattern: string;
        action: string;
    };
    b: {
        id: string;
        pattern: string;
        action: string;
    };
    similarity: number;
    reason: string;
}
/** Result of `clusterEntries`. */
export interface ClusterResult {
    clusters: Cluster[];
    conflicts: ClusterConflict[];
    total: number;
    threshold: number;
}
/**
 * Token Jaccard with small boosts for the same area and scope.
 */
export declare function similarity(a: EntryRow, b: EntryRow): number;
/**
 * Group active entries.
 */
export declare function clusterEntries(store: StoreLike, config?: Partial<ConfigShape>, options?: ClusterOptions): ClusterResult;
/**
 * Merge one cluster through the store (which takes the lock and keeps backups).
 */
export declare function mergeCluster(store: StoreLike, canonical: string, ids: string[]): MergeResult;
