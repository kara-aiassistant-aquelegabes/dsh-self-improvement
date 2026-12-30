import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { makeT } from './client-harness.ts';
import { en } from '../src/client/locales-en.ts';
import { pt } from '../src/client/locales-pt.ts';
import { es } from '../src/client/locales-es.ts';
import { zh } from '../src/client/locales-zh.ts';
import {
  journalTimerView,
  parseJournalTimerState,
  timerPollMs,
  timerRemainingMs,
} from '../src/client/journal-timer-logic.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Read one repository file as UTF-8 text. */
const read = (file: string): string => fs.readFileSync(path.join(root, file), 'utf8');

test('journal timer labels cover scheduled, retrying, running and failed phases', () => {
  const t = makeT(en);
  const scheduled = journalTimerView(
    { enabled: true, phase: 'scheduled', idleMinutes: 30, dueAt: 1_000, remainingMs: 27 * 60_000 },
    27 * 60_000,
    t,
    () => '14:32',
  );
  assert.equal(scheduled?.label, 'Journal in 27 min');
  assert.equal(scheduled?.tooltip, 'Journal runs at 14:32');
  assert.equal(scheduled?.canPostpone, true);
  assert.equal(scheduled?.canRunNow, true);
  assert.equal(
    journalTimerView({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 45_000 }, 45_000, t)?.label,
    'Journal in 45 s',
  );
  assert.equal(
    journalTimerView({ enabled: true, phase: 'retrying', idleMinutes: 30, remainingMs: 4 * 60_000, attempts: 1 }, 4 * 60_000, t, () => '14:32')?.label,
    'Journal failed, retrying in 4 min',
  );
  const running = journalTimerView({ enabled: true, phase: 'running', idleMinutes: 30 }, 0, t);
  assert.equal(running?.label, 'Journaling now');
  assert.equal(running?.canPostpone, false);
  assert.equal(running?.canRunNow, false);
  const failed = journalTimerView({ enabled: true, phase: 'failed', idleMinutes: 30, lastError: 'no model' }, 0, t);
  assert.equal(failed?.label, 'Journal failed');
  assert.equal(failed?.tooltip, 'Journal failed: no model');
  assert.equal(failed?.canPostpone, false);
  assert.equal(failed?.canRunNow, true);
  assert.equal(journalTimerView({ enabled: true, phase: 'idle', idleMinutes: 30 }, 0, t), undefined);
  assert.equal(journalTimerView({ enabled: false, phase: 'idle', idleMinutes: 30 }, 0, t), undefined);
  assert.equal(
    journalTimerView(
      { enabled: true, phase: 'scheduled', idleMinutes: 30, dueAt: 1_000, remainingMs: 27 * 60_000 },
      27 * 60_000,
      makeT(pt),
      () => '14:32',
    )?.label,
    'Diário em 27 min',
  );
});

test('timer parsing, remaining time and polling intervals are defensive', () => {
  assert.deepEqual(parseJournalTimerState({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 1 }), {
    enabled: true,
    phase: 'scheduled',
    idleMinutes: 30,
    remainingMs: 1,
  });
  assert.equal(parseJournalTimerState({ enabled: true, phase: 'paused', idleMinutes: 30 }), undefined);
  assert.equal(parseJournalTimerState(null), undefined);
  assert.equal(parseJournalTimerState({ enabled: true, phase: 'running', idleMinutes: 0 }), undefined);
  assert.equal(
    timerRemainingMs({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 10_000 }, 1_000, 4_000),
    7_000,
  );
  assert.equal(timerRemainingMs({ enabled: true, phase: 'scheduled', idleMinutes: 30, remainingMs: 1_000 }, 1_000, 4_000), 0);
  assert.equal(timerPollMs({ enabled: true, phase: 'running', idleMinutes: 30 }), 1_000);
  assert.equal(timerPollMs({ enabled: true, phase: 'scheduled', idleMinutes: 30 }), 5_000);
  assert.equal(timerPollMs({ enabled: true, phase: 'failed', idleMinutes: 30 }), 5_000);
  assert.equal(timerPollMs(undefined), 10_000);
});

test('the composer timer is registered in the composer dock with three localized actions', () => {
  const entry = read('src/client/entry.ts');
  const timer = read('src/client/journal-timer.ts');
  const bundle = read('dist/client.js');
  assert.match(entry, /conversation\.composer\.dock/);
  assert.match(entry, /id: 'journal-timer'/);
  assert.match(entry, /order: 2/);
  assert.match(timer, /\/journal\/timer/);
  assert.match(timer, /danger: true/);
  for (const key of ['journalTimerPostpone', 'journalTimerRunNow', 'journalTimerCancel']) {
    assert.ok(timer.includes(key), `timer is missing ${key}`);
    assert.ok(bundle.includes(key), `bundle is missing ${key}`);
  }
  assert.doesNotMatch(timer, /\bh\(\s*['"]button['"]/);
  assert.equal(pt.journalTimerPostpone, 'Adiar {minutes} min');
  assert.equal(pt.journalTimerRunNow, 'Executar agora');
  assert.equal(pt.journalTimerCancel, 'Cancelar diário');
  assert.equal(es.journalTimerRunNow, 'Ejecutar ahora');
  assert.equal(zh.journalTimerCancel, '取消日志');
});
