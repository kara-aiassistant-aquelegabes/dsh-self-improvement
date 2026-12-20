/**
 * Session event wiring: signal detection on `session/event` and the
 * end-of-turn notices on `agent/turn-stopping`.
 *
 * Both listeners are registered here so the composition root in index.ts
 * stays a wiring diagram. The detection state itself lives in the session
 * watch; this module only translates host events into watch calls and
 * steers the agent through message objects built by detect.ts.
 *
 * @module dsh-self-improvement/session-events
 */
import type { ConfigShape, LoggerLike, PluginContext, StoreLike } from './types.js';
import type { SessionWatch } from './session-watch.js';
/** Dependencies for `registerSessionEvents`. */
export interface SessionEventsDeps {
    ctx: PluginContext;
    configOf: () => ConfigShape;
    watch: SessionWatch;
    registeredTools: {
        sync(): void;
    };
    dshHome: string;
    logger?: LoggerLike;
}
/** Dependencies for `registerTurnNotices`. */
export interface TurnNoticesDeps {
    ctx: PluginContext;
    configOf: () => ConfigShape;
    watch: SessionWatch;
    store: StoreLike;
    dshHome: string;
    logger?: LoggerLike;
}
/**
 * Register the `session/event` listener: tool-call tracking, scoped-rule
 * observation, failure counting and correction classification.
 *
 * @param deps - host context, config reader, session watch and tool registry handle.
 * @returns the disposer for the registration, when the host provides one.
 */
export declare function registerSessionEvents(deps: SessionEventsDeps): (() => void) | undefined;
/**
 * Register the `agent/turn-stopping` listener: queued judge notices first,
 * then due-review and stale-audit reminders, then the capture nudge.
 *
 * @param deps - host context, config reader, session watch, store and logger.
 * @returns the disposer for the registration, when the host provides one.
 */
export declare function registerTurnNotices(deps: TurnNoticesDeps): (() => void) | undefined;
