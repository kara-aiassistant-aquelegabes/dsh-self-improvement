/** Store constants and pure helpers shared by the reader and the writer. */

import type { ParsedBlock } from './types.js';

/** The three documents, their id prefix and their purpose line. */
export const KINDS = {
  learning: {
    file: 'LEARNINGS.md',
    prefix: 'LRN',
    title: 'Learnings',
    purpose:
      'Lessons captured during sessions: corrections, knowledge gaps, best practices, capability gaps and environment facts. One block per pattern.',
  },
  error: {
    file: 'ERRORS.md',
    prefix: 'ERR',
    title: 'Errors',
    purpose:
      'Tool and command failures, with the exact error text and the fix that worked. One block per failure signature.',
  },
  promotion: {
    file: 'PROMOTIONS.md',
    prefix: 'PMO',
    title: 'Promotions',
    purpose:
      'The ledger of rules promoted out of the store into AGENTS.md, a skill or a memory file. A promotion is applied by a person, never by this plugin alone.',
  },
};

/** A store document kind: `learning`, `error` or `promotion`. */
export type StoreKind = keyof typeof KINDS;

/** The `code` of a thrown filesystem error, when it carries one. */
export function errorCode(error: unknown): unknown {
  return error !== null && typeof error === 'object' && 'code' in error ? (error as { code?: unknown }).code : undefined;
}

/** Thrown for anything the caller could have prevented. */
export class StoreError extends Error {
  code: string;
  /** Create a store error carrying a machine-readable code and a message for a caller-preventable failure. */
  constructor(code: string, message: string) {
    super(message);
    this.name = 'StoreError';
    this.code = code;
  }
}

/** Statuses an entry may hold. `approved` is a judge or a person saying the lesson is real. */
export const STATUSES = ['pending', 'approved', 'resolved', 'promoted', 'wont-fix'];
/** Types an entry may hold. */
export const TYPES = ['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment'];
/** How an entry is meant to be used. */
export const MEMORY_ROLES = ['lesson', 'directive', 'failure', 'profile'];
/** Priorities, lowest to highest. */
export const PRIORITIES = ['low', 'medium', 'high', 'critical'];
/** Promotion states. */
export const PROMOTION_STATES = ['pending', 'proposed', 'approved', 'applied', 'rejected', 'verified'];

/** Parse an integer field, treating anything unparseable as zero. */
export const int = (value: unknown): number => {
  const n = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Normalize a slug: lower case, runs of anything else collapse to one hyphen.
 */
export function slug(value: unknown, max = 64): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '');
}

/** The kind whose id prefix matches `id`, if any. */
export function kindPrefixOf(id: unknown): StoreKind | undefined {
  const prefix = String(id).slice(0, 3);
  for (const [kind, spec] of Object.entries(KINDS)) {
    if (spec.prefix === prefix) return kind as StoreKind;
  }
  return undefined;
}

/** The kind of an entry id, failing when the prefix is not a known one. */
export function kindOf(id: string): StoreKind {
  const kind = kindPrefixOf(id);
  if (kind === undefined) {
    throw new StoreError('invalid', `unknown entry id "${id}": expected a prefix of LRN, ERR or PMO`);
  }
  return kind;
}

/** The recurrence key of a block: slug pattern plus scope. */
export function patternKey(block: ParsedBlock): string {
  const pattern = slug(block?.fields?.pattern ?? '');
  if (pattern.length === 0) return '';
  return `${pattern}\u0000${block?.fields?.scope ?? 'global'}`;
}

/** The character size the entry limit counts: prose plus fields. */
export function sizeOf(entry: { fields?: Record<string, string>; sections?: Record<string, string> }): number {
  const prose = Object.values(entry.sections ?? {}).join('\n');
  const meta = Object.values(entry.fields ?? {}).join('\n');
  return prose.length + meta.length;
}
