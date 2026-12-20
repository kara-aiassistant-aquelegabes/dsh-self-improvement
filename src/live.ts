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
import { readService } from './types.js';
import type { PluginContext } from './types.js';

/** One entry the settings service describes for a profile entry. */
interface SettingsEntryLike {
  readonly ns: string;
  readonly value: unknown;
}

/** Settings service shape read through `readService`. */
interface SettingsServiceLike {
  describe?: (opts: { redactSecrets: boolean }) => SettingsEntryLike[];
}

/** Milliseconds a resolved live configuration is reused before re-reading. */
const TTL_MS = LIMITS.liveConfig.ttlMs;
const cache = new Map<string, { at: number; value: unknown }>();

/** Whether a value is a plain record the merge descends into. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Merge a live override over the applied base, descending into records. */
function merge(base: unknown, live: unknown): unknown {
  if (!isPlainObject(base) || !isPlainObject(live)) return live;
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(live)) {
    if (value === undefined) continue;
    result[key] = merge(base[key], value);
  }
  return result;
}

/** Unwrap volatile references recursively, keeping plain values as they are. */
function plainUnknown(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  // A volatile field parses into a stable reference read with `.get()`; the
  // host shape is not declared, so narrow it structurally before calling.
  const maybeGetter = value as { get?: unknown };
  if (typeof maybeGetter.get === 'function') {
    return plainUnknown((maybeGetter.get as () => unknown).call(value));
  }
  if (Array.isArray(value)) return value.map((item: unknown) => plainUnknown(item));
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, child]) => [key, plainUnknown(child)]),
  );
}

/**
 * Resolve the live references a volatile schema field parses into.
 *
 * A field marked `.volatile()` is what makes the Plugins page render it, and the
 * value it parses to is a stable reference read with `.get()`. Every consumer in
 * this bundle wants the plain value, so the unwrapping happens once, here, for
 * both the applied configuration and the merged one.
 */
export function plain<T>(value: unknown): T {
  // Single cast at the boundary: the unwrapped runtime value is whatever the
  // caller declares as `T`; `plainUnknown` already narrowed the host shapes.
  return plainUnknown(value) as T;
}

/**
 * Effective configuration for this plugin.
 */
export function liveConfig<T>(ctx: PluginContext, ns: string, fallback: T): T {
  const now = Date.now();
  const hit = cache.get(ns);
  if (hit !== undefined && now - hit.at < TTL_MS) {
    // Cache boundary: the stored value is the unwrapped form of some earlier
    // `fallback`, so the caller's `T` is the only sound reading of it.
    return hit.value as T;
  }
  let value: unknown = fallback;
  try {
    const settings = readService<SettingsServiceLike>(ctx, 'settings');
    const described = settings?.describe?.({ redactSecrets: true });
    const entry = Array.isArray(described) ? described.find((item) => item.ns === ns) : undefined;
    if (entry?.value !== null && typeof entry?.value === 'object') value = merge(fallback, entry.value);
  } catch {
    /* settings unavailable: keep the configuration from apply */
  }
  // The cache holds the unwrapped value: a hit must not hand back references.
  const resolved: unknown = plainUnknown(value);
  cache.set(ns, { at: now, value: resolved });
  // Same boundary as `plain`: `resolved` is the merged fallback, typed by the caller.
  return resolved as T;
}

/** Clear the cache (tests only). */
export function resetLiveConfig(): void {
  cache.clear();
}
