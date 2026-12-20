/** Store constants and pure helpers shared by the reader and the writer. */
import type { ParsedBlock } from './types.js';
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
/** The `code` of a thrown filesystem error, when it carries one. */
export declare function errorCode(error: unknown): unknown;
/** Thrown for anything the caller could have prevented. */
export declare class StoreError extends Error {
    code: string;
    /** Create a store error carrying a machine-readable code and a message for a caller-preventable failure. */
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
/** Parse an integer field, treating anything unparseable as zero. */
export declare const int: (value: unknown) => number;
/**
 * Normalize a slug: lower case, runs of anything else collapse to one hyphen.
 */
export declare function slug(value: unknown, max?: number): string;
/** The kind whose id prefix matches `id`, if any. */
export declare function kindPrefixOf(id: unknown): StoreKind | undefined;
/** The kind of an entry id, failing when the prefix is not a known one. */
export declare function kindOf(id: string): StoreKind;
/** The recurrence key of a block: slug pattern plus scope. */
export declare function patternKey(block: ParsedBlock): string;
/** The character size the entry limit counts: prose plus fields. */
export declare function sizeOf(entry: {
    fields?: Record<string, string>;
    sections?: Record<string, string>;
}): number;
