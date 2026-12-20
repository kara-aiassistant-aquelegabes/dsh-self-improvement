/**
 * Settings write paths for the Host half: language, promotion mode and the
 * partial configuration patch, plus the settings report the health route
 * serves. Extracted mechanically from index.ts; behaviour is unchanged.
 *
 * @module dsh-self-improvement/settings-writes
 */

import { errText } from './host-helpers.js';
import { languageOf } from './language.js';
import { resetLiveConfig } from './live.js';
import { StoreError } from './store.js';
import { readService } from './types.js';
import type { PluginContext } from './types.js';

/** Profile entry id; also the settings namespace and the panel id. */
export const ENTRY_ID = 'self-improvement';

/** Settings service shape used by the panel write paths below. */
export interface SettingsServiceLike {
  describe?: (opts: { redactSecrets: boolean }) => unknown;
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
export async function setLanguage(ctx: PluginContext, requested: string): Promise<string> {
  const language = languageOf(requested);
  if (language.length > 40) throw new StoreError('invalid', 'language must be 40 characters or fewer');
  const settings = readService<SettingsServiceLike>(ctx, 'settings');
  if (settings === undefined || typeof settings.update !== 'function') {
    throw new StoreError('invalid', 'the settings service is not available: set language in the profile patch instead');
  }
  const described: unknown = typeof settings.describe === 'function' ? settings.describe({ redactSecrets: true }) : [];
  const entry = Array.isArray(described) ? (described.find((item: unknown) => (item as SettingsEntryLike | null)?.ns === ENTRY_ID) as SettingsEntryLike | undefined) : undefined;
  await settings.update(ENTRY_ID, { language }, entry?.revision);
  resetLiveConfig();
  return language;
}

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
export async function setPromotionMode(ctx: PluginContext, requested: string): Promise<'agent' | 'manual'> {
  const mode = String(requested ?? '').trim();
  if (mode !== 'agent' && mode !== 'manual') {
    throw new StoreError('invalid', 'mode must be agent or manual');
  }
  const settings = readService<SettingsServiceLike>(ctx, 'settings');
  if (settings === undefined || typeof settings.update !== 'function') {
    throw new StoreError('invalid', 'the settings service is not available: set promotion.mode in the profile patch instead');
  }
  const described: unknown = typeof settings.describe === 'function' ? settings.describe({ redactSecrets: true }) : [];
  const entry = Array.isArray(described) ? (described.find((item: unknown) => (item as SettingsEntryLike | null)?.ns === ENTRY_ID) as SettingsEntryLike | undefined) : undefined;
  const currentValue = entry?.value;
  const current = currentValue !== null && typeof currentValue === 'object' ? (currentValue as { promotion?: unknown }).promotion : undefined;
  const promotion =
    current !== null && typeof current === 'object' && current !== undefined ? { ...(current as Record<string, unknown>), mode } : { mode };
  await settings.update(ENTRY_ID, { promotion }, entry?.revision);
  resetLiveConfig();
  return mode;
}

/** One-level-deep merge for the plugin configuration patch. */
function mergeConfig(
  base: Record<string, unknown> | undefined,
  patch: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(base ?? {}) };
  for (const [key, value] of Object.entries(patch ?? {})) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      base !== undefined &&
      base?.[key] !== null &&
      typeof base?.[key] === 'object' &&
      !Array.isArray(base[key])
    ) {
      out[key] = mergeConfig(base[key] as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      out[key] = value;
    }
  }
  return out;
}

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
export async function setConfig(ctx: PluginContext, patch: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new StoreError('invalid', 'config must be an object');
  }
  const settings = readService<SettingsServiceLike>(ctx, 'settings');
  if (settings === undefined || typeof settings.update !== 'function') {
    throw new StoreError('invalid', 'the settings service is not available: edit the profile patch instead');
  }
  const described: unknown = typeof settings.describe === 'function' ? settings.describe({ redactSecrets: true }) : [];
  const entry = Array.isArray(described) ? (described.find((item: unknown) => (item as SettingsEntryLike | null)?.ns === ENTRY_ID) as SettingsEntryLike | undefined) : undefined;
  const current =
    entry?.value !== null && typeof entry?.value === 'object' && !Array.isArray(entry.value)
      ? (entry.value as Record<string, unknown>)
      : {};
  const next = mergeConfig(current, patch);
  try {
    await settings.update(ENTRY_ID, next, entry?.revision);
  } catch (error) {
    throw new StoreError('invalid', errText(error));
  }
  resetLiveConfig();
  return next;
}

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
export function settingsReport(ctx: PluginContext, ns: string): Record<string, unknown> {
  try {
    const settings = readService<Required<SettingsServiceLike>>(ctx, 'settings');
    if (settings === undefined || typeof settings.describe !== 'function') return { available: false };
    const described = settings.describe({ redactSecrets: true });
    const list = (Array.isArray(described) ? described : []) as SettingsEntryLike[];
    const ours = list.find((item) => item?.ns === ns);
    return {
      available: true,
      namespaces: list.map((item) => item?.ns),
      ours:
        ours === undefined
          ? null
          : {
              hasSchema: ours.schema !== undefined,
              autoGenerate: ours.autoGenerate,
              revision: ours.revision,
              value: ours.value,
            },
    };
  } catch (error) {
    return { available: true, error: errText(error) };
  }
}
