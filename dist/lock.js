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
import fs from 'node:fs';
import path from 'node:path';
/** A lock that could not be acquired before the deadline. */
export class LockError extends Error {
    code;
    /** Create a lock-acquisition error carrying a message and a machine-readable code, busy by default. */
    constructor(message, code = 'busy') {
        super(message);
        this.name = 'LockError';
        this.code = code;
    }
}
/** Sleep synchronously for `ms` milliseconds. */
function sleep(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
/** The `code` property of a thrown value, when it carries one. */
function errorCode(error) {
    if (error !== null && typeof error === 'object' && 'code' in error) {
        // Node fs errors carry a string `code`; read it without trusting the shape.
        return error.code;
    }
    return undefined;
}
/**
 * Run one callback while holding the lock for `file`.
 */
export function withLock(file, fn, options = {}) {
    const timeoutMs = Math.max(1, Number(options.timeoutMs ?? 250));
    const staleMs = Math.max(1, Number(options.staleMs ?? 30000));
    const lock = `${file}.lock`;
    fs.mkdirSync(path.dirname(lock), { recursive: true });
    const started = Date.now();
    for (;;) {
        try {
            const fd = fs.openSync(lock, 'wx');
            fs.writeFileSync(fd, `${process.pid}\n${Date.now()}\n`);
            fs.closeSync(fd);
            try {
                return fn();
            }
            finally {
                try {
                    fs.unlinkSync(lock);
                }
                catch (error) {
                    if (errorCode(error) !== 'ENOENT')
                        throw error;
                }
            }
        }
        catch (error) {
            if (errorCode(error) !== 'EEXIST')
                throw error;
            let stale = false;
            try {
                const stat = fs.statSync(lock);
                stale = Date.now() - stat.mtimeMs > staleMs;
            }
            catch {
                stale = false;
            }
            if (stale) {
                try {
                    fs.unlinkSync(lock);
                }
                catch {
                    // Another process may have removed it first.
                }
                continue;
            }
            if (Date.now() - started >= timeoutMs) {
                throw new LockError(`the file ${file} is locked by another process`, 'busy');
            }
            sleep(25);
        }
    }
}
