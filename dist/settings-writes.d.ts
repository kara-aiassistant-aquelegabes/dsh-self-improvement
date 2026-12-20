/**
 * Settings write paths for the Host half: language, promotion mode and the
 * partial configuration patch, plus the settings report the health route
 * serves. Extracted mechanically from index.ts; behaviour is unchanged.
 *
 * @module dsh-self-improvement/settings-writes
 */
import type { PluginContext } from './types.js';
/** Profile entry id; also the settings namespace and the panel id. */
export declare const ENTRY_ID = "self-improvement";
/** Settings service shape used by the panel write paths below. */
export interface SettingsServiceLike {
    describe?: (opts: {
        redactSecrets: boolean;
    }) => unknown;
    update?: (ns: string, value: unknown, revision?: unknown) => Promise<unknown>;
}
/** One settings-service entry describing a profile namespace. */
export interface SettingsEntryLike {
    ns?: unknown;
    revision?: unknown;
    value?: unknown;
    schema?: unknown;
    autoGenerate?: unknown;
}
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
