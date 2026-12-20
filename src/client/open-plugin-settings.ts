/**
 * Open a plugin's bundle settings page from a sidebar page.
 *
 *   import { openPluginSettings } from './open-plugin-settings.js'
 *   if (!openPluginSettings(ctx, PACKAGE_NAME)) showUnavailableMessage()
 *
 * Adapted from the dsh-plugin-standards asset. The DSH plugin manager exposes
 * `pluginNavigation.openBundle(packageName)` while the current user may read the
 * Plugins page. No public API opens a specific settings tab, so this helper
 * waits for the settings root marked `data-plugin-settings` and scrolls it into
 * view. It returns false when the navigation service is absent, throws, or
 * refuses the package; the caller shows its localized message.
 */

/** Narrow view of the host plugin navigation service. */
export interface PluginNavigation {
  openBundle?: (packageName: string) => unknown;
}

/** Narrow context that can resolve the navigation service. */
export interface OpenPluginSettingsContext {
  get?: (name: string) => unknown;
}

/** Options of the settings shortcut helper. */
export interface OpenPluginSettingsOptions {
  document?: Document;
  timeoutMs?: number;
}

/** Open the bundle settings page and scroll its root into view when it appears. */
export function openPluginSettings(
  ctx: OpenPluginSettingsContext,
  packageName: string,
  options: OpenPluginSettingsOptions = {},
): boolean {
  try {
    const navigation = (
      ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : undefined
    ) as PluginNavigation | undefined;
    if (navigation === undefined || navigation === null || typeof navigation.openBundle !== 'function') return false;
    const result: unknown = navigation.openBundle(packageName);
    if (result === false) return false;
    const documentRef = options.document ?? (typeof document === 'undefined' ? undefined : document);
    const timeoutMs =
      typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) ? options.timeoutMs : 3000;
    scrollToSettings(documentRef, timeoutMs);
    return true;
  } catch {
    return false;
  }
}

/** Poll for the settings root and scroll it into view once it exists. */
function scrollToSettings(documentRef: Document | undefined, timeoutMs: number): void {
  if (documentRef === undefined || documentRef === null) return;
  const started = Date.now();
  /** Poll once for the settings root, scrolling it into view when found or retrying until the timeout. */
  const step = (): void => {
    const element = documentRef.querySelector('[data-plugin-settings]');
    if (element !== null) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (Date.now() - started < timeoutMs) setTimeout(step, 150);
  };
  setTimeout(step, 200);
}
