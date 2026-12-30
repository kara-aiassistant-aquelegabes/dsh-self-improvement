/**
 * Host event wiring for journal capture.
 *
 * Kept separate from session-events so the capture path can be mounted and
 * tested independently from the nudge and judge listeners.
 *
 * @module dsh-self-improvement/journal/events
 */
/** Register the `session/event` listener that feeds an observer. */
export function registerJournalEvents(ctx, observe) {
    return ctx.on?.('session/event', (session, event) => {
        observe(session, event);
    });
}
