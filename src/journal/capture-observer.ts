/**
 * Session event parsing for journal capture.
 *
 * The observer turns host session events into scrubbed pending-buffer
 * mutations and delegates timer, persistence and retry decisions to the
 * capture instance that owns them.
 *
 * @module dsh-self-improvement/journal/capture-observer
 */

import { failureText, isFailure, userText } from '../detect.js';
import { clip, trimPending } from './transcript.js';
import type { LoggerLike } from '../types.js';
import type { PendingJournal, PendingJournalEvent } from './types.js';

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
export function recordOf(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** Text blocks of a message content array. */
function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts: string[] = [];
  for (const block of content) {
    const record = recordOf(block);
    if (record.type === 'text' && typeof record.text === 'string') parts.push(record.text);
  }
  return parts.join('\n');
}

/** Whether a `user/message` is a human prompt rather than synthetic context. */
function isHumanMessage(data: Record<string, unknown>): boolean {
  const source = recordOf(data.source);
  if (source.form !== undefined && ['instructions', 'catalog', 'snapshot', 'notice', 'relay', 'recall'].includes(String(source.form))) {
    return false;
  }
  const kind = source.kind;
  return kind === 'user' || kind === undefined;
}

/** Add one event to a pending buffer, with scrubbing and size limits. */
function pushEvent(sink: JournalEventSink, pending: PendingJournal, event: PendingJournalEvent): void {
  const clean: PendingJournalEvent = { ...event };
  if (clean.text !== undefined) clean.text = sink.scrub(clean.text);
  if (clean.arguments !== undefined) clean.arguments = sink.scrub(clean.arguments);
  pending.events.push(clean);
  pending.lastActivityAt = sink.now();
  trimPending(pending);
}

/** Find the tool name remembered for a call id. */
function nameOfCall(pending: PendingJournal, callId: string): string | undefined {
  for (let index = pending.events.length - 1; index >= 0; index -= 1) {
    const event = pending.events[index];
    if (event?.callId === callId && event.name !== undefined) return event.name;
  }
  return undefined;
}

/** Observe one session event. Never throws into the host listener. */
export function observeJournalEvent(sink: JournalEventSink, sessionRaw: unknown, eventRaw: unknown): void {
  try {
    if (!sink.isActive()) return;
    const session = recordOf(sessionRaw);
    const id = session.id;
    if (typeof id !== 'string' || id.length === 0) return;
    if (sink.isChildSession(id)) return;
    const header = recordOf(session.header);
    if (header.origin === 'subagent' || header.origin === 'side' || header.origin === 'rewind') return;
    const event = recordOf(eventRaw);
    const type = event.type;
    const data = recordOf(event.data);
    const existing = sink.pendingOf(id);
    if (type === 'user/message') {
      if (!isHumanMessage(data)) return;
      const pending = existing ?? sink.ensurePending(session, id);
      const turn = typeof data.turn === 'number' ? data.turn : pending.turns.last;
      const text = clip(userText(data), 4000);
      sink.interrupt(id);
      pending.attempts = 0;
      delete pending.nextAttemptAt;
      delete pending.lastError;
      pushEvent(sink, pending, { kind: 'user', at: sink.now(), ...(turn !== undefined ? { turn } : {}), text });
      if (pending.turns.first === undefined && turn !== undefined) pending.turns.first = turn;
      if (turn !== undefined) pending.turns.last = turn;
      sink.persist();
      return;
    }
    if (existing === undefined) return;
    if (type === 'turn/start' || type === 'turn/end') {
      sink.interrupt(id);
      const turn = typeof data.turn === 'number' ? data.turn : undefined;
      if (turn !== undefined) {
        if (existing.turns.first === undefined) existing.turns.first = turn;
        existing.turns.last = turn;
      }
      existing.lastActivityAt = sink.now();
      if (type === 'turn/end') {
        sink.persist();
        sink.scheduleFromState(id);
      }
      return;
    }
    if (type === 'assistant/message') {
      const text = clip(contentText(recordOf(data.message).content), 4000);
      if (text.trim().length === 0) return;
      const turn = typeof data.turn === 'number' ? data.turn : undefined;
      pushEvent(sink, existing, { kind: 'assistant', at: sink.now(), ...(turn !== undefined ? { turn } : {}), text });
      return;
    }
    if (type === 'tool/call') {
      const name = typeof data.name === 'string' ? data.name : 'tool';
      const callId = typeof data.callId === 'string' ? data.callId : undefined;
      const turn = typeof data.turn === 'number' ? data.turn : undefined;
      pushEvent(sink, existing, {
        kind: 'tool',
        at: sink.now(),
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
      pushEvent(sink, existing, {
        kind: 'tool-error',
        at: sink.now(),
        ...(turn !== undefined ? { turn } : {}),
        ...(callId !== undefined ? { callId } : {}),
        ...(name !== undefined ? { name } : {}),
        text: clip(failureText(data, 800), 800),
      });
    }
  } catch (error) {
    sink.logger?.warn?.(`journal capture failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}
