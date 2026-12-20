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
import { setConfig, setLanguage, setPromotionMode, settingsReport } from './settings-writes.js';
import type { PluginContext } from './types.js';
export { Config, setConfig, setLanguage, setPromotionMode, settingsReport };
/** Profile entry id; also the settings namespace and the panel id. */
export declare const name = "self-improvement";
/** Services the plugin cannot work without. */
export declare const inject: string[];
/** Mount the plugin: open the store, run maintenance, wire the judge, tools, session watch, prompt sections, routes and skills, and register teardown. */
/**
 * @param {object} ctx
 * @param {object} applied - configuration from the patch.
 */
export declare function apply(ctx: PluginContext, applied?: unknown): void;
