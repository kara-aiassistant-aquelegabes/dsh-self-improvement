import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createJournalCapture } from '../dist/journal/capture.js';
import { readPending } from '../dist/journal/pending.js';
import type { IdleOutcome } from '../dist/journal/capture.js';
import type { PendingJournal } from '../dist/journal/types.js';
import type { ConfigShape } from '../dist/types.js';

/** Flush pending microtasks and timer callbacks. */
const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** A session object as session/event delivers it. */
function session(id = 's1', extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { id, cwd: '/work', header: { agentPreset: 'web' }, ...extra };
}

/** A turn/start event for the given turn. */
const turnStart = (turn: number) => ({ type: 'turn/start', data: { turn } });
/** A turn/end event for the given turn. */
const turnEnd = (turn: number) => ({ type: 'turn/end', data: { turn } });
/** A human user/message event with the given source. */
const human = (text: string, source: Record<string, unknown> = { kind: 'user' }) => ({
  type: 'user/message',
  data: { content: [{ type: 'text', text }], source },
});
/** An assistant/message event for the given turn. */
const assistant = (text: string, turn = 1) => ({
  type: 'assistant/message',
  data: { turn, message: { content: [{ type: 'text', text }] } },
});
/** A tool/call event for the given tool and call id. */
const toolCall = (name: string, callId = 'c1') => ({
  type: 'tool/call',
  data: { turn: 1, callId, name, arguments: '{"command":"pnpm test"}' },
});
/** A failed tool/result event for the given call id. */
const toolError = (text: string, callId = 'c1') => ({
  type: 'tool/result',
  data: { turn: 1, message: { callId, isError: true, content: [{ type: 'text', text }] } },
});

/** Fake clock and capture harness. */
function harness(options: { child?: (id: string) => boolean; config?: Record<string, unknown> } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'journal-capture-'));
  const timers = new Map<number, { at: number; callback: () => void }>();
  let now = 0;
  let seq = 0;
  const calls: { pending: PendingJournal; signal: AbortSignal }[] = [];
  /** Replace the idle callback's answer in one test. */
  let behavior: (pending: PendingJournal, signal: AbortSignal) => Promise<IdleOutcome> = async () => ({ ok: true });
  const time = {
    advance: async (ms: number): Promise<void> => {
      now += ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, timer]) => timer.at <= now).sort((a, b) => a[1].at - b[1].at);
        if (due.length === 0) break;
        for (const [id, timer] of due) {
          timers.delete(id);
          timer.callback();
        }
        await flush();
      }
      await flush();
    },
    setTimer: (callback: () => void, delayMs: number): unknown => {
      seq += 1;
      timers.set(seq, { at: now + delayMs, callback });
      return seq;
    },
    clearTimer: (handle: unknown): void => {
      timers.delete(Number(handle));
    },
  };
  const capture = createJournalCapture({
    configOf: () =>
      ({
        language: 'en',
        journal: { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: 0, ...(options.config ?? {}) },
      }) as unknown as ConfigShape,
    dataDir: dir,
    now: () => now,
    setTimer: time.setTimer,
    clearTimer: time.clearTimer,
    scrub: (text) => text.replace(/secret-[a-z0-9]+/g, '[redacted]'),
    isChildSession: options.child,
    onIdle: (pending, signal) => {
      calls.push({ pending, signal });
      return behavior(pending, signal);
    },
  });
  return {
    dir,
    capture,
    calls,
    time,
    setBehavior: (fn: typeof behavior) => {
      behavior = fn;
    },
    pending: (id = 's1') => capture.pendingOf(id),
  };
}

test('capture waits for 30 idle minutes, batches turns and resets on new activity', async () => {
  const h = harness();
  const s = session();
  h.capture.observe(s, turnStart(1));
  h.capture.observe(s, human('first request'));
  h.capture.observe(s, assistant('working'));
  h.capture.observe(s, toolCall('bash'));
  h.capture.observe(s, toolError('command failed'));
  h.capture.observe(s, turnEnd(1));
  assert.equal(h.calls.length, 0);
  await h.time.advance(29 * 60_000);
  assert.equal(h.calls.length, 0, '29 minutes is not enough');
  h.capture.observe(s, turnStart(2));
  h.capture.observe(s, human('second request'));
  h.capture.observe(s, assistant('done', 2));
  h.capture.observe(s, turnEnd(2));
  await h.time.advance(29 * 60_000);
  assert.equal(h.calls.length, 0, 'the second turn reset the idle clock');
  await h.time.advance(60_000);
  assert.equal(h.calls.length, 1);
  const pending = h.calls[0]!.pending;
  assert.deepEqual(pending.events.filter((event) => event.kind === 'user').map((event) => event.text), ['first request', 'second request']);
  const failure = pending.events.find((event) => event.kind === 'tool-error');
  assert.equal(failure?.name, 'bash');
  assert.match(failure?.text ?? '', /command failed/);
  assert.equal(pending.turns.first, 1);
  assert.equal(pending.turns.last, 2);
  assert.equal(h.pending(), undefined, 'a successful journal clears the pending buffer');
});

test('synthetic messages, child sessions and assistant-only traffic never start a journal', async () => {
  const h = harness({ child: (id) => id === 'investigation-child' });
  const s = session();
  h.capture.observe(s, assistant('assistant only'));
  h.capture.observe(s, turnEnd(1));
  h.capture.observe(s, human('synthetic notice', { kind: 'server', form: 'notice' }));
  h.capture.observe(s, human('instructions', { kind: 'agent-instructions', form: 'instructions' }));
  h.capture.observe(session('investigation-child'), turnStart(1));
  h.capture.observe(session('investigation-child'), human('child prompt'));
  h.capture.observe(session('sub', { header: { origin: 'subagent' } }), human('sub prompt'));
  assert.equal(h.pending(), undefined);
  assert.equal(h.pending('investigation-child'), undefined);
  assert.equal(h.pending('sub'), undefined);
  await h.time.advance(60 * 60_000);
  assert.equal(h.calls.length, 0);
});

test('pending buffers are scrubbed, persisted and recovered after a restart', async () => {
  const h = harness();
  const s = session();
  h.capture.observe(s, human('token secret-abc123'));
  h.capture.observe(s, turnEnd(1));
  const saved = readPending(h.dir).sessions.s1;
  assert.ok(saved !== undefined);
  assert.match(saved.events[0]!.text ?? '', /\[redacted\]/);
  assert.equal(fs.readFileSync(path.join(h.dir, 'journal-pending.json'), 'utf8').includes('secret-abc123'), false);
  h.capture.dispose();

  const timers = new Map<number, { at: number; callback: () => void }>();
  let now = 0;
  let seq = 0;
  const calls: PendingJournal[] = [];
  const recovered = createJournalCapture({
    configOf: () => ({ journal: { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: 0 } }) as unknown as ConfigShape,
    dataDir: h.dir,
    now: () => now,
    setTimer: (callback, delayMs) => {
      seq += 1;
      timers.set(seq, { at: now + delayMs, callback });
      return seq;
    },
    clearTimer: (handle) => {
      timers.delete(Number(handle));
    },
    scrub: (text) => text,
    onIdle: async (pending) => {
      calls.push(pending);
      return { ok: true };
    },
  });
  recovered.start();
  now += 30 * 60_000;
  for (const [id, timer] of timers) {
    if (timer.at <= now) {
      timers.delete(id);
      timer.callback();
    }
  }
  await flush();
  assert.equal(calls.length, 1);
  assert.match(calls[0]!.events[0]!.text ?? '', /\[redacted\]/);
  recovered.dispose();
});

test('a failed generation retries after five minutes and succeeds on the second attempt', async () => {
  const h = harness();
  let attempt = 0;
  h.setBehavior(async () => {
    attempt += 1;
    return attempt === 1 ? { ok: false, error: 'model unavailable' } : { ok: true };
  });
  const s = session();
  h.capture.observe(s, human('try once'));
  h.capture.observe(s, turnEnd(1));
  await h.time.advance(30 * 60_000);
  assert.equal(h.calls.length, 1);
  assert.equal(h.pending()?.attempts, 1);
  assert.equal(h.pending()?.lastError, 'model unavailable');
  assert.equal(h.capture.latestError(), 'model unavailable');
  await h.time.advance(5 * 60_000);
  assert.equal(h.calls.length, 2);
  assert.equal(h.pending(), undefined);
  assert.equal(h.capture.latestError(), undefined);
});

test('a new user message aborts an in-flight generation and keeps the new turn', async () => {
  const h = harness();
  let resolveFirst: ((result: IdleOutcome) => void) | undefined;
  h.setBehavior((_pending, signal) => {
    if (h.calls.length === 1) {
      return new Promise<IdleOutcome>((resolve) => {
        resolveFirst = resolve;
        signal.addEventListener('abort', () => resolve({ ok: false, aborted: true }));
      });
    }
    return Promise.resolve({ ok: true });
  });
  const s = session();
  h.capture.observe(s, human('first'));
  h.capture.observe(s, turnEnd(1));
  await h.time.advance(30 * 60_000);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0]!.signal.aborted, false);
  h.capture.observe(s, turnStart(2));
  h.capture.observe(s, human('second while journaling'));
  assert.equal(h.calls[0]!.signal.aborted, true, 'new activity aborts the stale call');
  resolveFirst?.({ ok: true });
  await flush();
  assert.ok(h.pending() !== undefined, 'the new turn remains pending');
  h.capture.observe(s, turnEnd(2));
  await h.time.advance(30 * 60_000);
  assert.equal(h.calls.length, 2);
  assert.deepEqual(h.calls[1]!.pending.events.filter((event) => event.kind === 'user').map((event) => event.text), ['first', 'second while journaling']);
  assert.equal(h.pending(), undefined);
});

test('dispose clears timers and persists pending work', async () => {
  const h = harness();
  const s = session();
  h.capture.observe(s, human('keep me'));
  h.capture.observe(s, turnEnd(1));
  h.capture.dispose();
  await h.time.advance(60 * 60_000);
  assert.equal(h.calls.length, 0);
  assert.ok(readPending(h.dir).sessions.s1 !== undefined);
});
