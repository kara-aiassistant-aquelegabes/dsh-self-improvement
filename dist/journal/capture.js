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
import { failureText, isFailure, userText } from '../detect.js';
import { LIMITS } from '../config-loader.js';
import { clip, trimPending } from './transcript.js';
import { readPending, writePending } from './pending.js';
/** Narrow an unknown value to a plain record. */
function recordOf(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
/** Text blocks of a message content array. */
function contentText(content) {
    if (typeof content === 'string')
        return content;
    if (!Array.isArray(content))
        return '';
    const parts = [];
    for (const block of content) {
        const record = recordOf(block);
        if (record.type === 'text' && typeof record.text === 'string')
            parts.push(record.text);
    }
    return parts.join('\n');
}
/** Whether a `user/message` is a human prompt rather than synthetic context. */
function isHumanMessage(data) {
    const source = recordOf(data.source);
    if (source.form !== undefined && ['instructions', 'catalog', 'snapshot', 'notice', 'relay', 'recall'].includes(String(source.form))) {
        return false;
    }
    const kind = source.kind;
    return kind === 'user' || kind === undefined;
}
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
    let started = false;
    let disposed = false;
    /** Whether journaling is enabled right now. */
    function enabled() {
        return deps.configOf()?.journal?.enabled !== false;
    }
    /** Idle delay in milliseconds from the current config. */
    function idleMs() {
        const minutes = Number(deps.configOf()?.journal?.idleMinutes ?? 30);
        return Math.max(1, Number.isFinite(minutes) ? minutes : 30) * 60_000;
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
    /** Schedule one session after a delay, replacing its previous timer. */
    function schedule(sessionId, delayMs) {
        if (disposed || !enabled())
            return;
        cancelTimer(sessionId);
        tokenSeq += 1;
        const token = tokenSeq;
        const handle = setTimer(() => {
            const current = timers.get(sessionId);
            if (current?.token !== token)
                return;
            timers.delete(sessionId);
            void fire(sessionId);
        }, Math.max(0, delayMs));
        timers.set(sessionId, { handle, token });
    }
    /** Schedule from the session's current pending state. */
    function scheduleFromState(sessionId, startupDelayMs = 0) {
        const pending = sessions.get(sessionId);
        if (pending === undefined || !enabled())
            return;
        const due = pending.nextAttemptAt ?? pending.lastActivityAt + idleMs();
        const remaining = due - now();
        schedule(sessionId, remaining > 0 ? remaining : startupDelayMs);
    }
    /** Abort an in-flight generation and cancel the timer after new activity. */
    function interrupt(sessionId) {
        cancelTimer(sessionId);
        const controller = inFlight.get(sessionId);
        if (controller !== undefined)
            controller.abort();
    }
    /** Add one event to a pending buffer, with scrubbing and size limits. */
    function pushEvent(pending, event) {
        const clean = { ...event };
        if (clean.text !== undefined)
            clean.text = scrub(clean.text);
        if (clean.arguments !== undefined)
            clean.arguments = scrub(clean.arguments);
        pending.events.push(clean);
        pending.lastActivityAt = now();
        trimPending(pending);
    }
    /** Find the tool name remembered for a call id. */
    function nameOfCall(pending, callId) {
        for (let index = pending.events.length - 1; index >= 0; index -= 1) {
            const event = pending.events[index];
            if (event?.callId === callId && event.name !== undefined)
                return event.name;
        }
        return undefined;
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
        inFlight.set(sessionId, controller);
        let outcome;
        try {
            outcome = await deps.onIdle(snapshot, controller.signal);
        }
        catch (error) {
            outcome = { ok: false, error: error instanceof Error ? error.message : String(error) };
        }
        if (inFlight.get(sessionId) === controller)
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
        if (pending.nextAttemptAt !== undefined && pending.nextAttemptAt > now()) {
            schedule(sessionId, pending.nextAttemptAt - now());
            return;
        }
        if (pending.attempts >= LIMITS.journal.maxAttempts)
            return;
        const remaining = pending.lastActivityAt + idleMs() - now();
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
            const remaining = pending.lastActivityAt + idleMs() - now();
            schedule(sessionId, remaining > 0 ? remaining : 2000);
        }
    }
    /** Observe one session event. Never throws into the host listener. */
    function observe(sessionRaw, eventRaw) {
        try {
            if (disposed || !enabled())
                return;
            const session = recordOf(sessionRaw);
            const id = session.id;
            if (typeof id !== 'string' || id.length === 0)
                return;
            if (deps.isChildSession?.(id) === true)
                return;
            const header = recordOf(session.header);
            if (header.origin === 'subagent' || header.origin === 'side' || header.origin === 'rewind')
                return;
            const event = recordOf(eventRaw);
            const type = event.type;
            const data = recordOf(event.data);
            const existing = sessions.get(id);
            if (type === 'user/message') {
                if (!isHumanMessage(data))
                    return;
                const pending = existing ?? pendingFor(session, id);
                const turn = typeof data.turn === 'number' ? data.turn : pending.turns.last;
                const text = clip(userText(data), 4000);
                interrupt(id);
                pending.attempts = 0;
                delete pending.nextAttemptAt;
                delete pending.lastError;
                pushEvent(pending, { kind: 'user', at: now(), ...(turn !== undefined ? { turn } : {}), text });
                if (pending.turns.first === undefined && turn !== undefined)
                    pending.turns.first = turn;
                if (turn !== undefined)
                    pending.turns.last = turn;
                persist();
                return;
            }
            if (existing === undefined)
                return;
            if (type === 'turn/start' || type === 'turn/end') {
                interrupt(id);
                const turn = typeof data.turn === 'number' ? data.turn : undefined;
                if (turn !== undefined) {
                    if (existing.turns.first === undefined)
                        existing.turns.first = turn;
                    existing.turns.last = turn;
                }
                existing.lastActivityAt = now();
                if (type === 'turn/end') {
                    persist();
                    scheduleFromState(id);
                }
                return;
            }
            if (type === 'assistant/message') {
                const text = clip(contentText(recordOf(data.message).content), 4000);
                if (text.trim().length === 0)
                    return;
                const turn = typeof data.turn === 'number' ? data.turn : undefined;
                pushEvent(existing, { kind: 'assistant', at: now(), ...(turn !== undefined ? { turn } : {}), text });
                return;
            }
            if (type === 'tool/call') {
                const name = typeof data.name === 'string' ? data.name : 'tool';
                const callId = typeof data.callId === 'string' ? data.callId : undefined;
                const turn = typeof data.turn === 'number' ? data.turn : undefined;
                pushEvent(existing, {
                    kind: 'tool',
                    at: now(),
                    ...(turn !== undefined ? { turn } : {}),
                    ...(callId !== undefined ? { callId } : {}),
                    name,
                    arguments: clip(typeof data.arguments === 'string' ? data.arguments : JSON.stringify(data.arguments ?? ''), 500),
                });
                return;
            }
            if (type === 'tool/result' && isFailure(data)) {
                const message = recordOf(data.message);
                const rawCallId = message.callId ?? message.toolCallId;
                const callId = typeof rawCallId === 'string' ? rawCallId : undefined;
                const name = callId !== undefined ? nameOfCall(existing, callId) : undefined;
                const turn = typeof data.turn === 'number' ? data.turn : undefined;
                pushEvent(existing, {
                    kind: 'tool-error',
                    at: now(),
                    ...(turn !== undefined ? { turn } : {}),
                    ...(callId !== undefined ? { callId } : {}),
                    ...(name !== undefined ? { name } : {}),
                    text: clip(failureText(data, 800), 800),
                });
            }
        }
        catch (error) {
            logger?.warn?.(`journal capture failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    /** Stop timers and abort in-flight work, preserving pending buffers. */
    function dispose() {
        if (disposed)
            return;
        disposed = true;
        for (const { handle } of timers.values())
            clearTimer(handle);
        timers.clear();
        for (const controller of inFlight.values())
            controller.abort();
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
    return {
        observe,
        start,
        dispose,
        latestError,
        pendingOf: (sessionId) => {
            const pending = sessions.get(sessionId);
            return pending === undefined ? undefined : structuredClone(pending);
        },
    };
}
