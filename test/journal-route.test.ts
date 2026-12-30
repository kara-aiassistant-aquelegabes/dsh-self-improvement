import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createRouteHandler } from '../dist/route.js';
import { openStore } from '../dist/store.js';
import { createJournalEngine } from '../dist/journal/index.js';
import type { ConfigShape } from '../dist/types.js';

/** Create a fresh temporary directory for one route test. */
const temp = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'journal-route-'));
const limits = { maxEntryChars: 8000, maxFileBytes: 2_000_000 };
const categories = [{ id: 'tool-calling', name: 'Tool calling', paragraphs: ['A test note.'], indicators: [] }];

test('the journal route pages entries, edits config and exposes the summary', async () => {
  const dir = temp();
  const store = openStore({ dir, limits });
  store.ensure();
  /** Configuration the journal engine reads during the test. */
  const config = () =>
    ({
      dataDir: dir,
      language: 'en',
      limits,
      journal: { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: 10 },
      promotion: { mode: 'manual', reviewAfterDays: 30 },
      review: { enabled: true },
    }) as unknown as ConfigShape;
  const journal = createJournalEngine({
    configOf: config,
    dataDir: dir,
    dshHome: dir,
    store,
    modelOf: () => undefined,
    llmOf: () => undefined,
  });
  /** Append one journal entry and return its id. */
  const append = (title: string, iso: string) =>
    journal.store.append(
      { title, slug: title.toLowerCase().replace(/\s+/g, '-'), session: 's1', turns: { first: 1, last: 1 }, categories },
      new Date(iso),
    ).id;
  const first = append('First', '2026-12-30T09:00:00-03:00');
  append('Second', '2026-12-30T10:00:00-03:00');
  const third = append('Third', '2026-12-30T11:00:00-03:00');

  const handler = createRouteHandler({
    store,
    config: config(),
    version: '0.10.0-test',
    journal,
    dshHome: dir,
  });
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no server address');
  const base = `http://127.0.0.1:${address.port}/self-improvement`;
  try {
    const page = await fetch(`${base}/journal?limit=2&offset=0`);
    assert.equal(page.status, 200);
    const body = (await page.json()) as { total: number; entries: { id: string }[] };
    assert.equal(body.total, 3);
    assert.deepEqual(body.entries.map((entry) => entry.id), [third, body.entries[1]!.id]);
    assert.notEqual(body.entries[1]!.id, first);
    const lastPage = (await (await fetch(`${base}/journal?limit=2&offset=2`)).json()) as { entries: { id: string }[] };
    assert.deepEqual(lastPage.entries.map((entry) => entry.id), [first]);

    const configGet = (await (await fetch(`${base}/journal/config`)).json()) as {
      categories: unknown[];
      defaults: unknown[];
      suggestions: unknown[];
    };
    assert.equal(configGet.categories.length, 2);
    assert.equal(configGet.defaults.length, 2);
    assert.ok(configGet.suggestions.length >= 3);

    const saved = await fetch(`${base}/journal/config`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ categories: [{ name: 'Only one', indicators: [{ question: 'Why?' }] }] }),
    });
    assert.equal(saved.status, 200);
    const savedBody = (await saved.json()) as { categories: { id: string }[] };
    assert.equal(savedBody.categories[0]!.id, 'only-one');
    const invalid = await fetch(`${base}/journal/config`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(invalid.status, 400);
    const reset = await fetch(`${base}/journal/config`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ reset: true }),
    });
    assert.equal(reset.status, 200);
    assert.equal(((await reset.json()) as { categories: unknown[] }).categories.length, 2);

    const summary = (await (await fetch(`${base}/summary`)).json()) as {
      journal: { total: number; enabled: boolean; consolidateEvery: number };
      config: { journal: { idleMinutes: number } };
    };
    assert.equal(summary.journal.total, 3);
    assert.equal(summary.journal.enabled, true);
    assert.equal(summary.journal.consolidateEvery, 10);
    assert.equal(summary.config.journal.idleMinutes, 30);

    const crossSite = await fetch(`${base}/journal`, { headers: { origin: 'http://evil.example' } });
    assert.equal(crossSite.status, 403);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    journal.dispose();
  }
});

test('the journal timer route reads and controls one session', async () => {
  const dir = temp();
  const store = openStore({ dir, limits });
  store.ensure();
  const config = () =>
    ({
      dataDir: dir,
      language: 'en',
      limits,
      journal: { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: 10 },
      promotion: { mode: 'manual', reviewAfterDays: 30 },
      review: { enabled: true },
    }) as unknown as ConfigShape;
  const journal = createJournalEngine({
    configOf: config,
    dataDir: dir,
    dshHome: dir,
    store,
    modelOf: () => undefined,
    llmOf: () => undefined,
  });
  const handler = createRouteHandler({ store, config: config(), version: '0.11.0-test', journal, dshHome: dir });
  const server = http.createServer(handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no server address');
  const base = `http://127.0.0.1:${address.port}/self-improvement`;
  try {
    const session = { id: 's1', header: { agentPreset: 'web' } };
    journal.capture.observe(session, {
      type: 'user/message',
      data: { content: [{ type: 'text', text: 'hello' }], source: { kind: 'user' } },
    });
    journal.capture.observe(session, { type: 'turn/end', data: { turn: 1 } });
    const scheduled = (await (await fetch(`${base}/journal/timer?session=s1`)).json()) as {
      phase: string; idleMinutes: number; remainingMs: number;
    };
    assert.equal(scheduled.phase, 'scheduled');
    assert.equal(scheduled.idleMinutes, 30);
    assert.ok(scheduled.remainingMs > 29 * 60_000 && scheduled.remainingMs <= 30 * 60_000);
    const postponed = (await (await fetch(`${base}/journal/timer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ session: 's1', action: 'postpone' }),
    })).json()) as { phase: string; remainingMs: number };
    assert.ok(postponed.remainingMs > 29 * 60_000 && postponed.remainingMs <= 30 * 60_000);
    const ran = (await (await fetch(`${base}/journal/timer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ session: 's1', action: 'run-now' }),
    })).json()) as { phase: string };
    assert.equal(ran.phase, 'running');
    const cancelled = (await (await fetch(`${base}/journal/timer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ session: 's1', action: 'cancel' }),
    })).json()) as { phase: string };
    assert.equal(cancelled.phase, 'idle');
    assert.equal(journal.capture.pendingOf('s1'), undefined);
    assert.equal((await fetch(`${base}/journal/timer`)).status, 400);
    assert.equal((await fetch(`${base}/journal/timer?session=other`)).status, 200);
    assert.equal((await fetch(`${base}/journal/timer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ session: 's1', action: 'pause' }),
    })).status, 400);
    assert.equal((await fetch(`${base}/journal/timer?session=s1`, { headers: { origin: 'http://evil.example' } })).status, 403);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    journal.dispose();
  }
});
