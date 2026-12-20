/**
 * Host-boundary helpers extracted mechanically from index.ts: the store
 * guard, the config-driven scrubber compiler, the cached signal patterns
 * and the DSH home resolution. Behaviour is unchanged.
 *
 * @module dsh-self-improvement/host-helpers
 */

import os from 'node:os';
import path from 'node:path';
import { CAPABILITY_PATTERNS, CORRECTION_PATTERNS } from './config.js';
import { compilePatterns } from './detect.js';
import type { ConfigShape, StoreLike } from './types.js';

/** One-line message for an unknown thrown value. */
export function errText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Wrap the store so a failed mount reports an actionable error instead of
 * throwing inside a tool call with no context.
 *
 * @param {object} store @param {() => unknown} problem
 * @returns {object}
 */
export function guard(store: import('./types.js').StoreLike, problem: () => unknown): import('./types.js').StoreLike {
  // The proxy forwards every store method; the cast names the same surface
  // the target already carries, so no method is added or hidden.
  return new Proxy(store, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => {
        const reason = problem();
        if (reason !== undefined && reason !== null) {
          throw new Error(
            `the learning store is not writable: ${errText(reason)}. Fix the directory or change dataDir in the plugin settings.`,
          );
        }
        return (value as (...a: unknown[]) => unknown).apply(target, args);
      };
    },
  }) as import('./types.js').StoreLike;
}

/**
 * Build the scrubber from configuration.
 *
 * @param {object|undefined} section
 * @returns {(text: string) => string}
 */
export function compiler(section: ConfigShape['redact'] | undefined): (text: string) => string {
  const patterns = section?.enabled === false ? [] : (section?.patterns ?? []);
  const compiled: RegExp[] = [];
  for (const raw of patterns) {
    try {
      compiled.push(new RegExp(raw, 'giu'));
    } catch {
      /* a pattern the deployment broke is skipped */
    }
  }
  return (text) => {
    let out = String(text ?? '');
    for (const pattern of compiled) {
      pattern.lastIndex = 0;
      out = out.replace(pattern, '[redacted]');
    }
    return out;
  };
}

/**
 * Compiled signal patterns, rebuilt only when the configured lists change.
 *
 * The schema supplies the default phrase lists, but a deployment can hand `apply`
 * a raw object without them, so the defaults are also applied here instead of
 * leaving the detector silent.
 *
 * @param {object} capture
 * @returns {{correction: RegExp[], capability: RegExp[]}}
 */
let patternCache: { key: string; compiled: { correction: RegExp[]; capability: RegExp[] } } = {
  key: '',
  compiled: { correction: [], capability: [] },
};
/** Return the cached compiled correction and capability patterns, recompiling only when the configured phrase lists change. */
export function compiledPatterns(capture: ConfigShape['capture'] | undefined): { correction: RegExp[]; capability: RegExp[] } {
  const section: ConfigShape['capture']['patterns'] | undefined = capture?.patterns;
  const correction = Array.isArray(section?.correction) ? section.correction : CORRECTION_PATTERNS;
  const capability = Array.isArray(section?.capability) ? section.capability : CAPABILITY_PATTERNS;
  const key = JSON.stringify([correction, capability]);
  if (patternCache.key !== key) {
    patternCache = { key, compiled: compilePatterns({ correction, capability }) };
  }
  return patternCache.compiled;
}

/** Resolve the DSH home directory from DSH_HOME, falling back to ~/.dsh under the user's home. */
/** @returns {string} */
export function resolveDshHome(): string {
  const configured = process.env.DSH_HOME;
  if (typeof configured === 'string' && configured.length > 0) return configured;
  return path.join(os.homedir(), '.dsh');
}
