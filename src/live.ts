/**
 * Live configuration.
 *
 * The Plugins form writes an override into the profile patch, and that patch
 * reloads without a restart, but a listener mounted at apply keeps the object it
 * was handed. Reading the entry's current value from the settings service on
 * demand is what makes "turn the nudge off" take effect immediately.
 *
 * The service returns only the fields its form projects, and a section can come
 * back holding a single key. A shallow spread would then drop every field the
 * form does not show, so nested objects merge and arrays and scalars replace.
 *
 * @module dsh-self-improvement/live
 */

import { LIMITS } from './config-loader.js';

/** Milliseconds a resolved live configuration is reused before re-reading. */
const TTL_MS = LIMITS.liveConfig.ttlMs;
const cache = new Map();

/** @param {unknown} value */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {unknown} base @param {unknown} live
 * @returns {unknown}
 */
function merge(base, live) {
  if (!isPlainObject(base) || !isPlainObject(live)) return live;
  const result = { ...base };
  for (const [key, value] of Object.entries(live)) {
    if (value === undefined) continue;
    result[key] = merge(base[key], value);
  }
  return result;
}

/**
 * Resolve the live references a volatile schema field parses into.
 *
 * A field marked `.volatile()` is what makes the Plugins page render it, and the
 * value it parses to is a stable reference read with `.get()`. Every consumer in
 * this bundle wants the plain value, so the unwrapping happens once, here, for
 * both the applied configuration and the merged one.
 *
 * @param {unknown} value
 * @returns {unknown}
 */
export function plain(value) {
  if (value === null || typeof value !== 'object') return value;
  if (typeof value.get === 'function') return plain(value.get());
  if (Array.isArray(value)) return value.map(plain);
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, plain(child)]));
}

/**
 * Effective configuration for this plugin.
 *
 * @param {object} ctx - plugin context; `settings` is optional.
 * @param {string} ns - profile entry id.
 * @param {object} fallback - configuration handed to `apply`.
 * @returns {object}
 */
export function liveConfig(ctx, ns, fallback) {
  const now = Date.now();
  const hit = cache.get(ns);
  if (hit !== undefined && now - hit.at < TTL_MS) return hit.value;
  let value = fallback;
  try {
    const settings = typeof ctx.get === 'function' ? ctx.get('settings') : undefined;
    const described = settings?.describe?.({ redactSecrets: true });
    const entry = Array.isArray(described) ? described.find((item) => item.ns === ns) : undefined;
    if (entry?.value !== null && typeof entry?.value === 'object') value = merge(fallback, entry.value);
  } catch {
    /* settings unavailable: keep the configuration from apply */
  }
  // The cache holds the unwrapped value: a hit must not hand back references.
  const resolved = plain(value);
  cache.set(ns, { at: now, value: resolved });
  return resolved;
}

/** Clear the cache (tests only). */
export function resetLiveConfig() {
  cache.clear();
}
