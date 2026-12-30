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
/** Default timer that does not keep the process alive on its own. */
function defaultSetTimer(callback, delayMs) {
    const handle = setTimeout(callback, delayMs);
    handle.unref?.();
    return handle;
}
/** Create the per-session journal capture and idle scheduler. */
export function createJournalCapture(deps) {
    const sessions = new Map();
    const timers = new Map();
    const inFlight = new Map();
    const now = deps.now ?? (() => Date.now());
    const setTimer = deps.setTimer ?? defaultSetTimer;
    const clearTimer = deps.clearTimer ??
        ((handle) => {
            clearTimeout(handle);
        });
    const scrub = deps.scrub ?? ((text) => text);
    const logger = deps.logger;
    let tokenSeq = 0;
    let runSeq = 0;
    let started = false;
    let disposed = false;
    /** Whether journaling is enabled right now. */
    function enabled() {
        return deps.configOf()?.journal?.enabled !== false;
    }
    /** Idle window in minutes from the current config. */
    function idleMinutes() {
        const minutes = Number(deps.configOf()?.journal?.idleMinutes ?? 30);
        return Math.max(1, Number.isFinite(minutes) ? minutes : 30);
    }
    /** Idle delay in milliseconds from the current config. */
    function idleMs() {
        return idleMinutes() * 60_000;
    }
    /** Persist every pending buffer, tolerating a lock or disk failure. */
    function persist() {
        try {
            writePending(deps.dataDir, Object.fromEntries(sessions), scrub);
        }
        catch (error) {
            logger?.warn?.(`journal pending could not be saved: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /** Cancel the timer for one session. */
    function cancelTimer(sessionId) {
        const current = timers.get(sessionId);
        if (current === undefined)
            return;
        clearTimer(current.handle);
        timers.delete(sessionId);
    }
    /** Deadline of a pending buffer, honoring retry and postpone floors. */
    function dueOf(pending) {
        return Math.max(pending.nextAttemptAt ?? pending.lastActivityAt + idleMs(), pending.deferUntil ?? 0);
    }
    /** Schedule one session after a delay, replacing its previous timer. */
    function schedule(sessionId, delayMs) {
        if (disposed || !enabled())
            return;
        cancelTimer(sessionId);
        tokenSeq += 1;
        const token = tokenSeq;
        const delay = Math.max(0, delayMs);
        const handle = setTimer(() => {
            const current = timers.get(sessionId);
            if (current?.token !== token)
                return;
            timers.delete(sessionId);
            void fire(sessionId);
        }, delay);
        timers.set(sessionId, { handle, token, dueAt: now() + delay });
    }
    /** Schedule from the session's current pending state. */
    function scheduleFromState(sessionId, startupDelayMs = 0) {
        const pending = sessions.get(sessionId);
        if (pending === undefined || !enabled())
            return;
        const remaining = dueOf(pending) - now();
        schedule(sessionId, remaining > 0 ? remaining : startupDelayMs);
    }
    /** Abort an in-flight generation and cancel the timer after new activity. */
    function interrupt(sessionId) {
        cancelTimer(sessionId);
        inFlight.get(sessionId)?.controller.abort();
    }
    /** Get or create the pending state for one session. */
    function pendingFor(session, sessionId) {
        const existing = sessions.get(sessionId);
        if (existing !== undefined)
            return existing;
        const header = recordOf(session.header);
        const cwd = typeof session.cwd === 'string' ? session.cwd : typeof header.cwd === 'string' ? header.cwd : undefined;
        const preset = typeof header.agentPreset === 'string' ? header.agentPreset : undefined;
        const created = now();
        const pending = {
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
    async function runIdle(sessionId) {
        const pending = sessions.get(sessionId);
        if (pending === undefined || inFlight.has(sessionId))
            return;
        const snapshot = structuredClone(pending);
        const controller = new AbortController();
        runSeq += 1;
        const run = runSeq;
        inFlight.set(sessionId, { controller, run });
        let outcome;
        try {
            outcome = await deps.onIdle(snapshot, controller.signal);
        }
        catch (error) {
            outcome = { ok: false, error: error instanceof Error ? error.message : String(error) };
        }
        if (inFlight.get(sessionId)?.run !== run)
            return;
        inFlight.delete(sessionId);
        if (disposed)
            return;
        const current = sessions.get(sessionId);
        if (current === undefined)
            return;
        if (current.lastActivityAt !== snapshot.lastActivityAt)
            return;
        if (outcome.ok) {
            sessions.delete(sessionId);
            persist();
            return;
        }
        if (outcome.aborted === true)
            return;
        current.attempts += 1;
        current.lastError = outcome.error ?? 'journal generation failed';
        if (current.attempts < LIMITS.journal.maxAttempts) {
            current.nextAttemptAt = now() + LIMITS.journal.retryMinutes * 60_000;
            persist();
            schedule(sessionId, LIMITS.journal.retryMinutes * 60_000);
        }
        else {
            persist();
        }
    }
    /** Timer callback: check that the session really stayed idle, then run. */
    async function fire(sessionId) {
        if (disposed || !enabled())
            return;
        const pending = sessions.get(sessionId);
        if (pending === undefined)
            return;
        if (inFlight.has(sessionId)) {
            schedule(sessionId, 1000);
            return;
        }
        if (pending.attempts >= LIMITS.journal.maxAttempts)
            return;
        const remaining = dueOf(pending) - now();
        if (remaining > 0) {
            schedule(sessionId, remaining);
            return;
        }
        await runIdle(sessionId);
    }
    /** Load persisted buffers and schedule the ones that were waiting. */
    function start() {
        if (started || disposed)
            return;
        started = true;
        const saved = readPending(deps.dataDir);
        for (const [sessionId, pending] of Object.entries(saved.sessions)) {
            if (!sessions.has(sessionId))
                sessions.set(sessionId, pending);
        }
        if (!enabled())
            return;
        for (const [sessionId, pending] of sessions) {
            if (pending.attempts >= LIMITS.journal.maxAttempts)
                continue;
            scheduleFromState(sessionId, 2000);
        }
    }
    const eventSink = {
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
    function dispose() {
        if (disposed)
            return;
        disposed = true;
        for (const { handle } of timers.values())
            clearTimer(handle);
        timers.clear();
        for (const entry of inFlight.values())
            entry.controller.abort();
        inFlight.clear();
        persist();
    }
    /** Most recent generation error among the buffered sessions. */
    function latestError() {
        let message;
        let at = -1;
        for (const pending of sessions.values()) {
            if (pending.lastError === undefined || pending.lastActivityAt < at)
                continue;
            message = pending.lastError;
            at = pending.lastActivityAt;
        }
        return message;
    }
    /** Snapshot of one session's timer, used by the composer route. */
    function timerState(sessionId) {
        const minutes = idleMinutes();
        if (!enabled())
            return { enabled: false, phase: 'idle', idleMinutes: minutes };
        const pending = sessions.get(sessionId);
        if (pending === undefined)
            return { enabled: true, phase: 'idle', idleMinutes: minutes };
        if (inFlight.has(sessionId))
            return { enabled: true, phase: 'running', idleMinutes: minutes };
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
    function postpone(sessionId) {
        if (!enabled())
            return timerState(sessionId);
        const pending = sessions.get(sessionId);
        if (pending === undefined || inFlight.has(sessionId))
            return timerState(sessionId);
        if (pending.attempts >= LIMITS.journal.maxAttempts)
            return timerState(sessionId);
        pending.deferUntil = Math.max(dueOf(pending), timers.get(sessionId)?.dueAt ?? 0, now() + idleMs());
        persist();
        scheduleFromState(sessionId);
        return timerState(sessionId);
    }
    /** Run one pending session's journal immediately. */
    function runNow(sessionId) {
        if (!enabled())
            return timerState(sessionId);
        const pending = sessions.get(sessionId);
        if (pending === undefined || inFlight.has(sessionId))
            return timerState(sessionId);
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
    function cancel(sessionId) {
        cancelTimer(sessionId);
        const active = inFlight.get(sessionId);
        if (active !== undefined) {
            active.controller.abort();
            inFlight.delete(sessionId);
        }
        if (sessions.delete(sessionId))
            persist();
        return timerState(sessionId);
    }
    return {
        observe: (sessionRaw, eventRaw) => observeJournalEvent(eventSink, sessionRaw, eventRaw),
        start,
        dispose,
        latestError,
        pendingOf: (sessionId) => {
            const pending = sessions.get(sessionId);
            return pending === undefined ? undefined : structuredClone(pending);
        },
        timerState,
        postpone,
        runNow,
        cancel,
    };
}
