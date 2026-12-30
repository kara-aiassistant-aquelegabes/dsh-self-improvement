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
function session(id = 's1'): Record<string, unknown> {
  return { id, cwd: '/work', header: { agentPreset: 'web' } };
}

/** A human user/message event. */
const human = (text: string) => ({
  type: 'user/message',
  data: { content: [{ type: 'text', text }], source: { kind: 'user' } },
});

/** A turn/end event for the given turn. */
const turnEnd = (turn: number) => ({ type: 'turn/end', data: { turn } });

/** Fake clock and capture harness for timer tests. */
function harness(options: { config?: Record<string, unknown>; dir?: string; startNow?: number } = {}) {
  const dir = options.dir ?? fs.mkdtempSync(path.join(os.tmpdir(), 'journal-timer-capture-'));
  const config = {
    enabled: options.config?.enabled !== false,
    idleMinutes: typeof options.config?.idleMinutes === 'number' ? options.config.idleMinutes : 30,
    maxParagraphs: 7,
    consolidateEvery: 0,
  };
  const timers = new Map<number, { at: number; callback: () => void }>();
  let now = options.startNow ?? 0;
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
        journal: { ...config },
      }) as unknown as ConfigShape,
    dataDir: dir,
    now: () => now,
    setTimer: time.setTimer,
    clearTimer: time.clearTimer,
    scrub: (text) => text,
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
    now: () => now,
    /** Replace the idle callback's answer in one test. */
    setBehavior: (fn: typeof behavior) => {
      behavior = fn;
    },
    /** Change the idle window for the next timer calculation. */
    setIdleMinutes: (minutes: number) => {
      config.idleMinutes = minutes;
    },
    /** Toggle journaling for the next capture action. */
    setEnabled: (enabled: boolean) => {
      config.enabled = enabled;
    },
    pending: (id = 's1') => capture.pendingOf(id),
  };
}

test('timer state reports scheduled and postpone never shortens the deadline', async () => {
  const h = harness();
  assert.deepEqual(h.capture.timerState('s1'), { enabled: true, phase: 'idle', idleMinutes: 30 });
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  const scheduled = h.capture.timerState('s1');
  assert.equal(scheduled.phase, 'scheduled');
  assert.equal(scheduled.idleMinutes, 30);
  assert.equal(scheduled.remainingMs, 30 * 60_000);
  await h.time.advance(10 * 60_000);
  const postponed = h.capture.postpone('s1');
  assert.equal(postponed.phase, 'scheduled');
  assert.equal(postponed.remainingMs, 30 * 60_000);
  assert.equal(readPending(h.dir).sessions.s1?.deferUntil, 40 * 60_000);
  await h.time.advance(60_000);
  const again = h.capture.postpone('s1');
  assert.ok((again.remainingMs ?? 0) >= 30 * 60_000, 'a second postpone never shortens');
  assert.equal(h.capture.timerState('other').phase, 'idle');
});

test('timer actions stay scoped to one session', async () => {
  const h = harness();
  h.capture.observe(session('s1'), human('one'));
  h.capture.observe(session('s1'), turnEnd(1));
  h.capture.observe(session('s2'), human('two'));
  h.capture.observe(session('s2'), turnEnd(1));
  assert.equal(h.capture.timerState('s1').phase, 'scheduled');
  assert.equal(h.capture.timerState('s2').phase, 'scheduled');
  const before = h.capture.timerState('s2');
  assert.equal(h.capture.postpone('s1').phase, 'scheduled');
  assert.equal(h.capture.timerState('s2').remainingMs, before.remainingMs);
  assert.equal(h.capture.runNow('s1').phase, 'running');
  assert.equal(h.capture.timerState('s2').phase, 'scheduled');
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0]!.pending.sessionId, 's1');
  h.capture.cancel('s2');
  assert.equal(h.capture.timerState('s2').phase, 'idle');
  assert.equal(h.capture.timerState('s1').phase, 'running');
  assert.ok(h.pending('s1') !== undefined);
  assert.equal(h.pending('s2'), undefined);
  await flush();
  assert.equal(h.capture.timerState('s1').phase, 'idle');
});

test('run now starts immediately and replaces a waiting timer', async () => {
  const h = harness();
  let finish: ((result: IdleOutcome) => void) | undefined;
  h.setBehavior(() => new Promise<IdleOutcome>((resolve) => { finish = resolve; }));
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  const state = h.capture.runNow('s1');
  assert.equal(state.phase, 'running');
  assert.equal(h.calls.length, 1);
  assert.equal(h.capture.postpone('s1').phase, 'running');
  assert.equal(h.capture.runNow('s1').phase, 'running');
  assert.equal(h.calls.length, 1, 'actions while running are no-ops');
  finish?.({ ok: true });
  await flush();
  assert.equal(h.capture.timerState('s1').phase, 'idle');
  assert.equal(h.pending(), undefined);
  await h.time.advance(60 * 60_000);
  assert.equal(h.calls.length, 1);
});

test('cancel discards the pending buffer and aborts an in-flight generation', async () => {
  const h = harness();
  h.setBehavior((_pending, signal) => new Promise<IdleOutcome>((resolve) => {
    signal.addEventListener('abort', () => resolve({ ok: false, aborted: true }));
  }));
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  await h.time.advance(30 * 60_000);
  assert.equal(h.capture.timerState('s1').phase, 'running');
  const state = h.capture.cancel('s1');
  assert.equal(state.phase, 'idle');
  assert.equal(h.calls[0]!.signal.aborted, true);
  assert.equal(h.pending(), undefined);
  assert.equal(readPending(h.dir).sessions.s1, undefined);
  await flush();
  await h.time.advance(60 * 60_000);
  assert.equal(h.calls.length, 1);
});

test('timer state exposes retry and failure and run now resets attempts', async () => {
  const h = harness();
  h.setBehavior(async () => ({ ok: false, error: 'model unavailable' }));
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  await h.time.advance(30 * 60_000);
  let state = h.capture.timerState('s1');
  assert.equal(state.phase, 'retrying');
  assert.equal(state.attempts, 1);
  assert.equal(state.lastError, 'model unavailable');
  assert.equal(state.remainingMs, 5 * 60_000);
  await h.time.advance(5 * 60_000);
  assert.equal(h.capture.timerState('s1').attempts, 2);
  await h.time.advance(5 * 60_000);
  state = h.capture.timerState('s1');
  assert.equal(state.phase, 'failed');
  assert.equal(state.attempts, 3);
  assert.equal(state.lastError, 'model unavailable');
  let finish: ((result: IdleOutcome) => void) | undefined;
  h.setBehavior(() => new Promise<IdleOutcome>((resolve) => { finish = resolve; }));
  state = h.capture.runNow('s1');
  assert.equal(state.phase, 'running');
  assert.equal(h.calls.length, 4);
  finish?.({ ok: true });
  await flush();
  assert.equal(h.capture.timerState('s1').phase, 'idle');
});

test('a postponed deadline survives a restart', async () => {
  const h = harness();
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  await h.time.advance(10 * 60_000);
  h.capture.postpone('s1');
  const startNow = h.now();
  h.capture.dispose();
  const recovered = harness({ dir: h.dir, startNow });
  recovered.capture.start();
  await recovered.time.advance(29 * 60_000);
  assert.equal(recovered.calls.length, 0, 'the postponed deadline is not pulled earlier');
  await recovered.time.advance(60_000);
  assert.equal(recovered.calls.length, 1);
  recovered.capture.dispose();
});

test('postpone never shortens a live timer when idleMinutes changes', async () => {
  const h = harness();
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  await h.time.advance(2 * 60_000);
  assert.equal(h.capture.timerState('s1').remainingMs, 28 * 60_000);
  h.setIdleMinutes(5);
  const postponed = h.capture.postpone('s1');
  assert.equal(postponed.phase, 'scheduled');
  assert.equal(postponed.remainingMs, 28 * 60_000);
});

test('postpone over a retry moves the next attempt without losing retry state', async () => {
  const h = harness();
  h.setBehavior(async () => ({ ok: false, error: 'model unavailable' }));
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  await h.time.advance(30 * 60_000);
  const before = h.capture.timerState('s1');
  assert.equal(before.phase, 'retrying');
  assert.equal(before.remainingMs, 5 * 60_000);
  const postponed = h.capture.postpone('s1');
  assert.equal(postponed.phase, 'retrying');
  assert.equal(postponed.remainingMs, 30 * 60_000);
  await h.time.advance(5 * 60_000);
  assert.equal(h.calls.length, 1, 'the retry deadline was moved');
  await h.time.advance(25 * 60_000);
  assert.equal(h.calls.length, 2);
});

test('cancel clears a pending buffer even when journaling is disabled', async () => {
  const h = harness();
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  h.setEnabled(false);
  assert.equal(h.capture.timerState('s1').enabled, false);
  const state = h.capture.cancel('s1');
  assert.equal(state.enabled, false);
  assert.equal(h.pending(), undefined);
});

test('disabled journaling reports an idle timer and ignores postpone and run now', async () => {
  const h = harness({ config: { enabled: false } });
  const idle = { enabled: false, phase: 'idle', idleMinutes: 30 };
  assert.deepEqual(h.capture.timerState('s1'), idle);
  h.capture.observe(session(), human('hello'));
  h.capture.observe(session(), turnEnd(1));
  assert.equal(h.pending(), undefined);
  assert.deepEqual(h.capture.postpone('s1'), idle);
  assert.deepEqual(h.capture.runNow('s1'), idle);
});
