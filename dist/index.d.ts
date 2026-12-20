/**
 * Host half of the self-improvement bundle.
 *
 * Four responsibilities, in the order they matter:
 *
 * 1. Own the store: one directory of Markdown the person can read and edit.
 * 2. Give the model seven tools so capture costs one call and never a paragraph.
 * 3. Watch the session for signals, and remind the agent once when it closes a
 *    turn with a lesson still unlogged.
 * 4. Serve the panel and publish the bundled skill.
 *
 * Everything local. No network call, no telemetry, no model invoked by this
 * plugin: the only cost of the loop is the tool call the agent makes.
 *
 * @module dsh-self-improvement
 */
import { Config } from './config.js';
import type { PluginContext } from './types.js';
export { Config };
/** Profile entry id; also the settings namespace and the panel id. */
export declare const name = "self-improvement";
/** Services the plugin cannot work without. */
export declare const inject: string[];
/**
 * @param {object} ctx
 * @param {object} applied - configuration from the patch.
 */
export declare function apply(ctx: PluginContext, applied?: unknown): void;
/**
 * Change the store language from the panel.
 *
 * The Plugins page does not open a configuration surface for this bundle: the
 * plugin manager only makes a component row clickable when the bundle itself
 * registers a `plugins.row.config` slot, and it hands the form model to that
 * slot. This plugin keeps its own panel instead, so the write goes through the
 * settings service, which is what the profile patch would have changed by hand.
 *
 * `language` is a volatile field, so cordis applies the new value in place and
 * the plugin is not remounted. The live cache is cleared so the next read, on
 * this turn or the next, sees the new value.
 *
 * @param {object} ctx @param {string} requested
 * @returns {Promise<string>}
 */
export declare function setLanguage(ctx: PluginContext, requested: string): Promise<string>;
/**
 * Change the promotion decision mode from the panel.
 *
 * `agent` lets the tool and the judge write the rule; `manual` keeps the
 * proposal and the approval buttons. `mode` is volatile, so the settings service
 * applies it in place. The rest of the promotion section is preserved when the
 * value is written, so switching the mode cannot drop `autoApply`, `autoResolve`
 * or a custom `agentsFile`.
 *
 * @param {object} ctx @param {string} requested
 * @returns {Promise<'agent'|'manual'>}
 */
export declare function setPromotionMode(ctx: PluginContext, requested: string): Promise<'agent' | 'manual'>;
/**
 * Write a partial plugin configuration from the settings page.
 *
 * The settings service owns the profile patch; this only merges the patch into
 * the current value and asks it to write. The fields are the live plugin
 * configuration, not the store files.
 *
 * @param {object} ctx @param {object} patch
 * @returns {Promise<object>}
 */
export declare function setConfig(ctx: PluginContext, patch: Record<string, unknown>): Promise<Record<string, unknown>>;
/**
 * What the settings service knows about this plugin, for the health route.
 *
 * The Plugins page renders a form from a namespace, and a missing field is
 * indistinguishable from a missing namespace while looking at the browser. This
 * reports the namespace and the shape the page would render, so a missing form
 * can be diagnosed without a debugger.
 *
 * @param {object} ctx @param {string} ns
 * @returns {object}
 */
export declare function settingsReport(ctx: PluginContext, ns: string): Record<string, unknown>;
