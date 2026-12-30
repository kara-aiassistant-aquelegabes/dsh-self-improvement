/**
 * Host event wiring for journal capture.
 *
 * Kept separate from session-events so the capture path can be mounted and
 * tested independently from the nudge and judge listeners.
 *
 * @module dsh-self-improvement/journal/events
 */

import type { PluginContext } from '../types.js';

/** Register the `session/event` listener that feeds an observer. */
export function registerJournalEvents(
  ctx: PluginContext,
  observe: (session: unknown, event: unknown) => void,
): (() => void) | undefined {
  return ctx.on?.('session/event', (session: unknown, event: unknown) => {
    observe(session, event);
  }) as (() => void) | undefined;
}
