/**
 * Entry identifiers and timestamps.
 *
 * Ids are `TYPE-YYYYMMDD-NNN` in local time, matching the day the entry was
 * seen rather than the UTC day, because the person reading the store is in the
 * former. The sequence is allocated per day per prefix from the entries already
 * on disk, so an id is never reused after a delete.
 *
 * @module dsh-self-improvement/ids
 */
/**
 * Local calendar day as `YYYYMMDD`.
 */
export declare function dayStamp(date?: Date): string;
/**
 * ISO 8601 with the local offset, e.g. `2026-12-04T13:20:00-03:00`.
 */
export declare function nowIso(date?: Date): string;
/**
 * ISO date (`YYYY-MM-DD`) for a local date.
 */
export declare function dateStamp(date?: Date): string;
/**
 * Number of whole days between two `YYYY-MM-DD` stamps; `Infinity` when either
 * side is unparseable, so a broken entry never counts as fresh evidence.
 */
export declare function daysBetween(from: string, to: string): number;
/**
 * The date stamp `days` days from now, used for a review date.
 */
export declare function dateAfter(days: number, from?: Date): string;
/**
 * Allocate the next id for a prefix on a given day.
 */
export declare function nextId(prefix: string, day: string, taken: Iterable<string>): string;
