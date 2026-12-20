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
import type { PluginContext } from './types.js';
/**
 * Resolve the live references a volatile schema field parses into.
 *
 * A field marked `.volatile()` is what makes the Plugins page render it, and the
 * value it parses to is a stable reference read with `.get()`. Every consumer in
 * this bundle wants the plain value, so the unwrapping happens once, here, for
 * both the applied configuration and the merged one.
 */
export declare function plain<T>(value: unknown): T;
/**
 * Effective configuration for this plugin.
 */
export declare function liveConfig<T>(ctx: PluginContext, ns: string, fallback: T): T;
/** Clear the cache (tests only). */
export declare function resetLiveConfig(): void;
