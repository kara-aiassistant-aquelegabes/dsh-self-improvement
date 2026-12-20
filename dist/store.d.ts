/**
 * The learning store: Markdown files plus an in-memory index.
 *
 * Three files share one block grammar (see `parse.js`): LEARNINGS.md for
 * lessons, ERRORS.md for tool and command failures, PROMOTIONS.md for the
 * ledger of rules that were taken out of the store and into the agent's
 * behaviour. The index is rebuilt from the files on every load and after every
 * external change, so `index.json` is a cache and never a source of truth.
 *
 * Recurrence is the point of the format. An entry carries a `Pattern` slug and
 * three counters; logging the same pattern again updates that entry instead of
 * appending a near duplicate, which is what makes a rule promotable after the
 * third sighting rather than after the third paragraph.
 *
 * @module dsh-self-improvement/store
 */
import type { OpenStoreOptions, StoreLike } from './types.js';
/** The three documents, their id prefix and their purpose line. */
export declare const KINDS: {
    learning: {
        file: string;
        prefix: string;
        title: string;
        purpose: string;
    };
    error: {
        file: string;
        prefix: string;
        title: string;
        purpose: string;
    };
    promotion: {
        file: string;
        prefix: string;
        title: string;
        purpose: string;
    };
};
/** A store document kind: `learning`, `error` or `promotion`. */
export type StoreKind = keyof typeof KINDS;
/** Thrown for anything the caller could have prevented. */
export declare class StoreError extends Error {
    code: string;
    constructor(code: string, message: string);
}
/** Statuses an entry may hold. `approved` is a judge or a person saying the lesson is real. */
export declare const STATUSES: string[];
/** Types an entry may hold. */
export declare const TYPES: string[];
/** How an entry is meant to be used. */
export declare const MEMORY_ROLES: string[];
/** Priorities, lowest to highest. */
export declare const PRIORITIES: string[];
/** Promotion states. */
export declare const PROMOTION_STATES: string[];
/**
 * Normalize a slug: lower case, runs of anything else collapse to one hyphen.
 */
export declare function slug(value: unknown, max?: number): string;
/**
 * Open the store.
 *
 * `options.dir` is the absolute store directory; `options.redact` is the
 * scrubber applied to every field.
 */
export declare function openStore(options: OpenStoreOptions): StoreLike;
