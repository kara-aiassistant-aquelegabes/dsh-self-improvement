/**
 * Host-boundary helpers extracted mechanically from index.ts: the store
 * guard, the config-driven scrubber compiler, the cached signal patterns
 * and the DSH home resolution. Behaviour is unchanged.
 *
 * @module dsh-self-improvement/host-helpers
 */
import type { ConfigShape } from './types.js';
/** One-line message for an unknown thrown value. */
export declare function errText(error: unknown): string;
/**
 * Wrap the store so a failed mount reports an actionable error instead of
 * throwing inside a tool call with no context.
 *
 * @param {object} store @param {() => unknown} problem
 * @returns {object}
 */
export declare function guard(store: import('./types.js').StoreLike, problem: () => unknown): import('./types.js').StoreLike;
/**
 * Build the scrubber from configuration.
 *
 * @param {object|undefined} section
 * @returns {(text: string) => string}
 */
export declare function compiler(section: ConfigShape['redact'] | undefined): (text: string) => string;
/** Return the cached compiled correction and capability patterns, recompiling only when the configured phrase lists change. */
export declare function compiledPatterns(capture: ConfigShape['capture'] | undefined): {
    correction: RegExp[];
    capability: RegExp[];
};
/** Resolve the DSH home directory from DSH_HOME, falling back to ~/.dsh under the user's home. */
/** @returns {string} */
export declare function resolveDshHome(): string;
