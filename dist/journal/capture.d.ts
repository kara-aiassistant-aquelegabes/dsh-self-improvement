/**
 * Session event capture and the inactivity timer.
 *
 * The capture listener only appends small events and resets timers; it never
 * calls a model or waits for disk. A completed turn schedules one idle timer
 * per session. New human activity cancels the timer and aborts an in-flight
 * generation, so a journal only covers a window that really went quiet.
 *
 * @module dsh-self-improvement/journal/capture
 */
import type { ConfigShape, LoggerLike } from '../types.js';
import type { JournalTimerState, PendingJournal } from './types.js';
/** Result reported by the generation runner after one attempt. */
export interface IdleOutcome {
    ok: boolean;
    aborted?: boolean;
    error?: string;
}
/** Dependencies accepted by `createJournalCapture`. */
export interface JournalCaptureDeps {
    configOf: () => ConfigShape;
    dataDir: string;
    onIdle: (pending: PendingJournal, signal: AbortSignal) => Promise<IdleOutcome>;
    scrub?: (text: string) => string;
    now?: () => number;
    setTimer?: (callback: () => void, delayMs: number) => unknown;
    clearTimer?: (handle: unknown) => void;
    isChildSession?: (id: string) => boolean;
    logger?: LoggerLike;
}
/** Capture handle used by the Host wiring and tests. */
export interface JournalCapture {
    observe(session: unknown, event: unknown): void;
    start(): void;
    dispose(): void;
    pendingOf(sessionId: string): PendingJournal | undefined;
    latestError(): string | undefined;
    timerState(sessionId: string): JournalTimerState;
    postpone(sessionId: string): JournalTimerState;
    runNow(sessionId: string): JournalTimerState;
    cancel(sessionId: string): JournalTimerState;
}
/** Create the per-session journal capture and idle scheduler. */
export declare function createJournalCapture(deps: JournalCaptureDeps): JournalCapture;
