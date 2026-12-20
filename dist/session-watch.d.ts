/**
 * Per-session watch state for the Host half: signal detection state, the
 * end-of-turn notice queue, investigation child tracking and the failure
 * investigation starter. Extracted mechanically from index.ts; behaviour
 * is unchanged.
 *
 * @module dsh-self-improvement/session-watch
 */
import type { createJudge } from './judge/index.js';
import type { ConfigShape, LoggerLike } from './types.js';
/** The judge engine `createJudge` returns. */
export type JudgeEngine = ReturnType<typeof createJudge>;
/** One detected signal waiting for the end-of-turn nudge. */
export interface SignalState {
    kind: string;
    matched: string;
    at: number;
    text?: string;
}
/** Per-session detection state: signals, tool calls, failures and nudge budget. */
export interface SessionState {
    signal: SignalState | undefined;
    tools: Map<string, string>;
    calls: {
        name: string;
        arguments: string;
    }[];
    lastUserText: string;
    failures: Map<string, number>;
    failureNudged: Set<string>;
    investigated: Set<string>;
    investigations: number;
    scoped: Set<string>;
    rulesetNudged: string;
    dueNudged: boolean;
    loggedAt: number;
    nudges: number;
    lastNudgeTurn: unknown;
    turnNudges: number;
    turnNudgesAt: unknown;
}
/** Session identity read from an untyped host payload. */
export interface SessionLike {
    id?: unknown;
    cwd?: unknown;
    header?: {
        cwd?: unknown;
        agentPreset?: unknown;
    };
}
/** Dependencies accepted by `createSessionWatch`. */
export interface SessionWatchDeps {
    configOf: () => ConfigShape;
    storeDir: string;
    judge: JudgeEngine;
    scrub: (text: string) => string;
    logger?: LoggerLike;
    servicesOf: () => {
        subagents: unknown;
        agents: unknown;
    };
}
/** Handle returned by `createSessionWatch`. */
export interface SessionWatch {
    sessions: Map<string, SessionState>;
    stateOf: (id: string) => SessionState;
    notify: (sessionId: string | undefined, text: string) => void;
    takeNotice: (sessionId: string) => string | undefined;
    isChildSession: (id: string) => boolean;
    markChildSession: (id: unknown) => void;
    rememberCall: (state: SessionState, data: unknown) => void;
    maybeInvestigate: (input: {
        session: SessionLike;
        state: SessionState;
        toolName?: string;
        signature: string;
        count: number;
        failure: string;
    }) => void;
    investigateEnabled: () => boolean;
}
/**
 * Create the per-session watch state for one mount.
 *
 * @param {object} deps
 * @returns {object}
 */
export declare function createSessionWatch(deps: SessionWatchDeps): SessionWatch;
