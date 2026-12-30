/**
 * Session event parsing for journal capture.
 *
 * The observer turns host session events into scrubbed pending-buffer
 * mutations and delegates timer, persistence and retry decisions to the
 * capture instance that owns them.
 *
 * @module dsh-self-improvement/journal/capture-observer
 */
import type { LoggerLike } from '../types.js';
import type { PendingJournal } from './types.js';
/** Capture state and callbacks the event observer reads and mutates. */
export interface JournalEventSink {
    isActive(): boolean;
    isChildSession(id: string): boolean;
    pendingOf(sessionId: string): PendingJournal | undefined;
    ensurePending(session: Record<string, unknown>, sessionId: string): PendingJournal;
    interrupt(sessionId: string): void;
    persist(): void;
    scheduleFromState(sessionId: string): void;
    scrub: (text: string) => string;
    now: () => number;
    logger?: LoggerLike;
}
/** Narrow an unknown value to a plain record. */
export declare function recordOf(value: unknown): Record<string, unknown>;
/** Observe one session event. Never throws into the host listener. */
export declare function observeJournalEvent(sink: JournalEventSink, sessionRaw: unknown, eventRaw: unknown): void;
