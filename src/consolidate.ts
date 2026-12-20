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

import { tokens } from './recall.js';
import type { ConfigShape, EntryRow, MergeResult, StoreLike } from './types.js';

/** Words that suggest a rule is a prohibition, for the read-only conflict hint. */
const NEGATION = /\b(never|do not|don't|avoid|nunca|não|jamais)\b/i;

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
  canonical: { id: string; pattern: string; summary: string; memory: string };
  items: ClusterItem[];
  size: number;
  maxSimilarity: number;
}

/** Two similar entries whose actions disagree in direction (prohibition vs directive). */
export interface ClusterConflict {
  a: { id: string; pattern: string; action: string };
  b: { id: string; pattern: string; action: string };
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

/** The searchable text of one entry row. */
function searchable(row: EntryRow): string {
  return `${row.pattern ?? ''} ${row.summary ?? ''} ${row.action ?? ''} ${row.details ?? ''}`;
}

/**
 * Token Jaccard with small boosts for the same area and scope.
 */
export function similarity(a: EntryRow, b: EntryRow): number {
  const left = new Set(tokens(searchable(a)));
  const right = new Set(tokens(searchable(b)));
  if (left.size === 0 || right.size === 0) return 0;
  let overlap = 0;
  for (const word of left) if (right.has(word)) overlap += 1;
  let value = overlap / (left.size + right.size - overlap);
  if ((a.area ?? 'general') === (b.area ?? 'general')) value += 0.05;
  if ((a.scope ?? 'global') === (b.scope ?? 'global')) value += 0.05;
  return Math.min(1, value);
}

/** Whether a rule text reads as a prohibition. */
function negated(value: string): boolean {
  return NEGATION.test(String(value ?? ''));
}

/**
 * Group active entries.
 */
export function clusterEntries(store: StoreLike, config: Partial<ConfigShape> = {}, options: ClusterOptions = {}): ClusterResult {
  const threshold = Math.max(0.3, Math.min(0.95, Number(options.threshold ?? config?.consolidate?.threshold ?? 0.55)));
  const limit = Math.max(1, Math.min(50, Number(options.limit ?? config?.consolidate?.maxClusters ?? 20)));
  const area = typeof options.area === 'string' && options.area.length > 0 ? options.area : undefined;
  const scope = typeof options.scope === 'string' && options.scope.length > 0 ? options.scope : undefined;
  const rows = store
    .search({ limit: 500 })
    .entries.filter((row) => {
      if (row.type === 'promotion') return false;
      if (!['pending', 'approved'].includes(String(row.status ?? 'pending'))) return false;
      if (area !== undefined && row.area !== area) return false;
      if (scope !== undefined && row.scope !== scope) return false;
      if (store.promotionFor(row.pattern) !== undefined) return false;
      return true;
    });

  const parent: number[] = rows.map((_, index) => index);
  /** Return the root of a union-find set, compressing the path from index to that root. */
  function find(index: number): number {
    let current = index;
    while (parent[current] !== current) {
      const next = parent[current];
      if (next === undefined) break;
      current = next;
    }
    while (parent[index] !== index) {
      const next = parent[index];
      if (next === undefined) break;
      parent[index] = current;
      index = next;
    }
    return current;
  }
  /** Merge the union-find sets containing a and b by pointing one root at the other. */
  function union(a: number, b: number): void {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent[rootB] = rootA;
  }
  const links: { i: number; j: number; value: number }[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const leftRow = rows[i];
      const rightRow = rows[j];
      if (leftRow === undefined || rightRow === undefined) continue;
      const value = similarity(leftRow, rightRow);
      if (value >= threshold) {
        union(i, j);
        links.push({ i, j, value });
      }
    }
  }
  const groups = new Map<number, number[]>();
  for (let index = 0; index < rows.length; index += 1) {
    const root = find(index);
    const list = groups.get(root) ?? [];
    list.push(index);
    groups.set(root, list);
  }
  const rank: Record<string, number> = { directive: 0, failure: 1, lesson: 2, profile: 3 };
  const clusters: Cluster[] = [];
  for (const indexes of groups.values()) {
    if (indexes.length < 2) continue;
    const items = indexes
      .flatMap((index) => {
        const row = rows[index];
        return row === undefined ? [] : [row];
      })
      .sort(
        (a, b) =>
          b.count - a.count ||
          (rank[a.memory ?? 'lesson'] ?? 9) - (rank[b.memory ?? 'lesson'] ?? 9) ||
          String(a.first).localeCompare(String(b.first)) ||
          a.id.localeCompare(b.id),
      );
    // The group has at least two indexes and every index resolved to a row.
    const canonical = items[0] as EntryRow;
    const scored: ClusterItem[] = items.map((row) => ({
      id: row.id,
      pattern: row.pattern ?? '',
      summary: row.summary ?? '',
      action: row.action ?? '',
      memory: row.memory ?? 'lesson',
      status: row.status ?? 'pending',
      count: row.count,
      tasks: row.tasks,
      first: row.first,
      last: row.last,
      tags: row.tags ?? '',
      similarity: row.id === canonical.id ? 1 : similarity(canonical, row),
    }));
    clusters.push({
      id: canonical.id,
      canonical: {
        id: canonical.id,
        pattern: canonical.pattern ?? '',
        summary: canonical.summary ?? '',
        memory: canonical.memory ?? 'lesson',
      },
      items: scored,
      size: scored.length,
      maxSimilarity: Math.max(...scored.map((item) => item.similarity)),
    });
  }
  clusters.sort((a, b) => b.size - a.size || b.maxSimilarity - a.maxSimilarity || a.id.localeCompare(b.id));

  const conflicts: ClusterConflict[] = [];
  for (const link of links.slice(0, 200)) {
    const left = rows[link.i];
    const right = rows[link.j];
    if (left === undefined || right === undefined) continue;
    if (left.action.length === 0 || right.action.length === 0) continue;
    if (negated(left.action) === negated(right.action)) continue;
    if (link.value < 0.35) continue;
    conflicts.push({
      a: { id: left.id, pattern: left.pattern, action: left.action },
      b: { id: right.id, pattern: right.pattern, action: right.action },
      similarity: link.value,
      reason: 'one rule is a prohibition and the other is a directive; check which one applies',
    });
    if (conflicts.length >= 20) break;
  }

  return { clusters: clusters.slice(0, limit), conflicts, total: clusters.length, threshold };
}

/**
 * Merge one cluster through the store (which takes the lock and keeps backups).
 */
export function mergeCluster(store: StoreLike, canonical: string, ids: string[]): MergeResult {
  return store.mergeEntries(canonical, ids);
}
