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

import { LIMITS } from '../config-loader.js';
import { readPending, writePending } from './pending.js';
import { observeJournalEvent, recordOf } from './capture-observer.js';
import type { JournalEventSink } from './capture-observer.js';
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

/** Default timer that does not keep the process alive on its own. */
function defaultSetTimer(callback: () => void, delayMs: number): unknown {
  const handle = setTimeout(callback, delayMs);
  (handle as { unref?: () => void }).unref?.();
  return handle;
}

/** Create the per-session journal capture and idle scheduler. */
export function createJournalCapture(deps: JournalCaptureDeps): JournalCapture {
  const sessions = new Map<string, PendingJournal>();
  const timers = new Map<string, { handle: unknown; token: number; dueAt: number }>();
  const inFlight = new Map<string, { controller: AbortController; run: number }>();
  const now = deps.now ?? (() => Date.now());
  const setTimer = deps.setTimer ?? defaultSetTimer;
  const clearTimer =
    deps.clearTimer ??
    ((handle: unknown) => {
      clearTimeout(handle as ReturnType<typeof setTimeout>);
    });
  const scrub = deps.scrub ?? ((text: string) => text);
  const logger = deps.logger;
  let tokenSeq = 0;
  let runSeq = 0;
  let started = false;
  let disposed = false;

  /** Whether journaling is enabled right now. */
  function enabled(): boolean {
    return deps.configOf()?.journal?.enabled !== false;
  }

  /** Idle window in minutes from the current config. */
  function idleMinutes(): number {
    const minutes = Number(deps.configOf()?.journal?.idleMinutes ?? 30);
    return Math.max(1, Number.isFinite(minutes) ? minutes : 30);
  }

  /** Idle delay in milliseconds from the current config. */
  function idleMs(): number {
    return idleMinutes() * 60_000;
  }

  /** Persist every pending buffer, tolerating a lock or disk failure. */
  function persist(): void {
    try {
      writePending(deps.dataDir, Object.fromEntries(sessions), scrub);
    } catch (error) {
      logger?.warn?.(`journal pending could not be saved: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** Cancel the timer for one session. */
  function cancelTimer(sessionId: string): void {
    const current = timers.get(sessionId);
    if (current === undefined) return;
    clearTimer(current.handle);
    timers.delete(sessionId);
  }

  /** Deadline of a pending buffer, honoring retry and postpone floors. */
  function dueOf(pending: PendingJournal): number {
    return Math.max(pending.nextAttemptAt ?? pending.lastActivityAt + idleMs(), pending.deferUntil ?? 0);
  }

  /** Schedule one session after a delay, replacing its previous timer. */
  function schedule(sessionId: string, delayMs: number): void {
    if (disposed || !enabled()) return;
    cancelTimer(sessionId);
    tokenSeq += 1;
    const token = tokenSeq;
    const delay = Math.max(0, delayMs);
    const handle = setTimer(() => {
      const current = timers.get(sessionId);
      if (current?.token !== token) return;
      timers.delete(sessionId);
      void fire(sessionId);
    }, delay);
    timers.set(sessionId, { handle, token, dueAt: now() + delay });
  }

  /** Schedule from the session's current pending state. */
  function scheduleFromState(sessionId: string, startupDelayMs = 0): void {
    const pending = sessions.get(sessionId);
    if (pending === undefined || !enabled()) return;
    const remaining = dueOf(pending) - now();
    schedule(sessionId, remaining > 0 ? remaining : startupDelayMs);
  }

  /** Abort an in-flight generation and cancel the timer after new activity. */
  function interrupt(sessionId: string): void {
    cancelTimer(sessionId);
    inFlight.get(sessionId)?.controller.abort();
  }

  /** Get or create the pending state for one session. */
  function pendingFor(session: Record<string, unknown>, sessionId: string): PendingJournal {
    const existing = sessions.get(sessionId);
    if (existing !== undefined) return existing;
    const header = recordOf(session.header);
    const cwd = typeof session.cwd === 'string' ? session.cwd : typeof header.cwd === 'string' ? header.cwd : undefined;
    const preset = typeof header.agentPreset === 'string' ? header.agentPreset : undefined;
    const created = now();
    const pending: PendingJournal = {
      sessionId,
      ...(cwd !== undefined && cwd.length > 0 ? { cwd } : {}),
      ...(preset !== undefined && preset.length > 0 ? { agentPreset: preset } : {}),
      createdAt: created,
      lastActivityAt: created,
      turns: {},
      events: [],
      truncated: false,
      attempts: 0,
    };
    sessions.set(sessionId, pending);
    return pending;
  }

  /** Run one idle journal attempt for a session. */
  async function runIdle(sessionId: string): Promise<void> {
    const pending = sessions.get(sessionId);
    if (pending === undefined || inFlight.has(sessionId)) return;
    const snapshot = structuredClone(pending);
    const controller = new AbortController();
    runSeq += 1;
    const run = runSeq;
    inFlight.set(sessionId, { controller, run });
    let outcome: IdleOutcome;
    try {
      outcome = await deps.onIdle(snapshot, controller.signal);
    } catch (error) {
      outcome = { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
    if (inFlight.get(sessionId)?.run !== run) return;
    inFlight.delete(sessionId);
    if (disposed) return;
    const current = sessions.get(sessionId);
    if (current === undefined) return;
    if (current.lastActivityAt !== snapshot.lastActivityAt) return;
    if (outcome.ok) {
      sessions.delete(sessionId);
      persist();
      return;
    }
    if (outcome.aborted === true) return;
    current.attempts += 1;
    current.lastError = outcome.error ?? 'journal generation failed';
    if (current.attempts < LIMITS.journal.maxAttempts) {
      current.nextAttemptAt = now() + LIMITS.journal.retryMinutes * 60_000;
      persist();
      schedule(sessionId, LIMITS.journal.retryMinutes * 60_000);
    } else {
      persist();
    }
  }

  /** Timer callback: check that the session really stayed idle, then run. */
  async function fire(sessionId: string): Promise<void> {
    if (disposed || !enabled()) return;
    const pending = sessions.get(sessionId);
    if (pending === undefined) return;
    if (inFlight.has(sessionId)) {
      schedule(sessionId, 1000);
      return;
    }
    if (pending.attempts >= LIMITS.journal.maxAttempts) return;
    const remaining = dueOf(pending) - now();
    if (remaining > 0) {
      schedule(sessionId, remaining);
      return;
    }
    await runIdle(sessionId);
  }

  /** Load persisted buffers and schedule the ones that were waiting. */
  function start(): void {
    if (started || disposed) return;
    started = true;
    const saved = readPending(deps.dataDir);
    for (const [sessionId, pending] of Object.entries(saved.sessions)) {
      if (!sessions.has(sessionId)) sessions.set(sessionId, pending);
    }
    if (!enabled()) return;
    for (const [sessionId, pending] of sessions) {
      if (pending.attempts >= LIMITS.journal.maxAttempts) continue;
      scheduleFromState(sessionId, 2000);
    }
  }

  const eventSink: JournalEventSink = {
    isActive: () => !disposed && enabled(),
    isChildSession: (id) => deps.isChildSession?.(id) === true,
    pendingOf: (sessionId) => sessions.get(sessionId),
    ensurePending: pendingFor,
    interrupt,
    persist,
    scheduleFromState,
    scrub,
    now,
    logger,
  };

  /** Stop timers and abort in-flight work, preserving pending buffers. */
  function dispose(): void {
    if (disposed) return;
    disposed = true;
    for (const { handle } of timers.values()) clearTimer(handle);
    timers.clear();
    for (const entry of inFlight.values()) entry.controller.abort();
    inFlight.clear();
    persist();
  }

  /** Most recent generation error among the buffered sessions. */
  function latestError(): string | undefined {
    let message: string | undefined;
    let at = -1;
    for (const pending of sessions.values()) {
      if (pending.lastError === undefined || pending.lastActivityAt < at) continue;
      message = pending.lastError;
      at = pending.lastActivityAt;
    }
    return message;
  }

  /** Snapshot of one session's timer, used by the composer route. */
  function timerState(sessionId: string): JournalTimerState {
    const minutes = idleMinutes();
    if (!enabled()) return { enabled: false, phase: 'idle', idleMinutes: minutes };
    const pending = sessions.get(sessionId);
    if (pending === undefined) return { enabled: true, phase: 'idle', idleMinutes: minutes };
    if (inFlight.has(sessionId)) return { enabled: true, phase: 'running', idleMinutes: minutes };
    if (pending.attempts >= LIMITS.journal.maxAttempts) {
      return {
        enabled: true,
        phase: 'failed',
        idleMinutes: minutes,
        attempts: pending.attempts,
        ...(pending.lastError !== undefined ? { lastError: pending.lastError } : {}),
      };
    }
    const dueAt = timers.get(sessionId)?.dueAt ?? dueOf(pending);
    return {
      enabled: true,
      phase: pending.attempts > 0 && pending.nextAttemptAt !== undefined ? 'retrying' : 'scheduled',
      idleMinutes: minutes,
      dueAt,
      remainingMs: Math.max(0, dueAt - now()),
      attempts: pending.attempts,
      ...(pending.lastError !== undefined ? { lastError: pending.lastError } : {}),
    };
  }

  /** Snooze one session by its idle window without shortening a later deadline. */
  function postpone(sessionId: string): JournalTimerState {
    if (!enabled()) return timerState(sessionId);
    const pending = sessions.get(sessionId);
    if (pending === undefined || inFlight.has(sessionId)) return timerState(sessionId);
    if (pending.attempts >= LIMITS.journal.maxAttempts) return timerState(sessionId);
    pending.deferUntil = Math.max(dueOf(pending), timers.get(sessionId)?.dueAt ?? 0, now() + idleMs());
    persist();
    scheduleFromState(sessionId);
    return timerState(sessionId);
  }

  /** Run one pending session's journal immediately. */
  function runNow(sessionId: string): JournalTimerState {
    if (!enabled()) return timerState(sessionId);
    const pending = sessions.get(sessionId);
    if (pending === undefined || inFlight.has(sessionId)) return timerState(sessionId);
    cancelTimer(sessionId);
    pending.attempts = 0;
    delete pending.nextAttemptAt;
    delete pending.lastError;
    delete pending.deferUntil;
    persist();
    void runIdle(sessionId);
    return timerState(sessionId);
  }

  /** Discard one session's pending buffer and abort its in-flight generation. */
  function cancel(sessionId: string): JournalTimerState {
    cancelTimer(sessionId);
    const active = inFlight.get(sessionId);
    if (active !== undefined) {
      active.controller.abort();
      inFlight.delete(sessionId);
    }
    if (sessions.delete(sessionId)) persist();
    return timerState(sessionId);
  }

  return {
    observe: (sessionRaw: unknown, eventRaw: unknown) => observeJournalEvent(eventSink, sessionRaw, eventRaw),
    start,
    dispose,
    latestError,
    pendingOf: (sessionId: string) => {
      const pending = sessions.get(sessionId);
      return pending === undefined ? undefined : structuredClone(pending);
    },
    timerState,
    postpone,
    runNow,
    cancel,
  };
}
