/**
 * A small cross-process lock for one file.
 *
 * The store writes a file atomically, but a read-modify-write is still two
 * steps. Two sessions, a CLI or a hand-run script can both read, both change and
 * the second write wins. This lock makes the pair exclusive.
 *
 * The lock is a sibling `<file>.lock`, created with `wx`. A stale lock is
 * removed after `staleMs`; a live one is retried until `timeoutMs`. The wait is
 * synchronous because the store is synchronous; the intervals are short and the
 * lock is held for a file write, not for a model call.
 *
 * @module dsh-self-improvement/lock
 */
/** Options accepted by `withLock`. */
export interface WithLockOptions {
    timeoutMs?: number;
    staleMs?: number;
}
/** A lock that could not be acquired before the deadline. */
export declare class LockError extends Error {
    readonly code: string;
    /** Create a lock-acquisition error carrying a message and a machine-readable code, busy by default. */
    constructor(message: string, code?: string);
}
/**
 * Run one callback while holding the lock for `file`.
 */
export declare function withLock<T>(file: string, fn: () => T, options?: WithLockOptions): T;
