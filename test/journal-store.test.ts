import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openJournalStore } from '../dist/journal/store.js';

/** Create a fresh temporary journal store directory. */
const dir = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'journal-store-'));
const limits = { maxEntryChars: 8000, maxFileBytes: 2_000_000 };
const categories = [{ id: 'tool-calling', name: 'Tool calling', paragraphs: ['A paragraph.'], indicators: [] }];

/** Append one simple journal entry. */
function append(store: ReturnType<typeof openJournalStore>, title: string, now = new Date('2026-12-30T12:00:00-03:00')) {
  return store.append(
    { title, slug: title.toLowerCase().replace(/\s+/g, '-'), session: 's1', turns: { first: 1, last: 1 }, categories },
    now,
  );
}

test('journals are one JSON file each, newest first and paginated', () => {
  const root = dir();
  const store = openJournalStore({ dir: root, limits, redact: (text) => text });
  const one = append(store, 'First entry', new Date('2026-12-30T10:00:00-03:00'));
  const two = append(store, 'Second entry', new Date('2026-12-30T11:00:00-03:00'));
  const three = append(store, 'Third entry', new Date('2026-12-31T09:00:00-03:00'));
  assert.match(one.id, /^JRN-20261230-001$/);
  assert.match(two.id, /^JRN-20261230-002$/);
  assert.match(three.id, /^JRN-20261231-001$/);
  assert.ok(fs.existsSync(path.join(root, 'journal', `${one.id}.json`)));
  const page = store.list({ limit: 2, offset: 0 });
  assert.equal(page.total, 3);
  assert.deepEqual(page.entries.map((entry) => entry.id), [three.id, two.id]);
  assert.deepEqual(store.list({ limit: 2, offset: 2 }).entries.map((entry) => entry.id), [one.id]);
  assert.equal(store.get(one.id)?.title, 'First entry');
  assert.equal(store.get('JRN-20261230-999'), undefined);
});

test('stats count unconsolidated journals, and consolidation updates status with a backup', () => {
  const root = dir();
  const store = openJournalStore({ dir: root, limits, redact: (text) => text });
  const one = append(store, 'First');
  const two = append(store, 'Second');
  assert.deepEqual(store.stats(), { total: 2, unconsolidated: 2 });
  assert.equal(store.markConsolidated([one.id], { id: 'CNS-20261230-001', at: '2026-12-30T13:00:00-03:00' }), 1);
  assert.deepEqual(store.stats(), { total: 2, unconsolidated: 1 });
  const updated = store.get(one.id)!;
  assert.equal(updated.status, 'consolidated');
  assert.equal(updated.consolidation?.id, 'CNS-20261230-001');
  assert.equal(store.get(two.id)?.status, 'journaled');
  assert.ok(
    fs.readdirSync(path.join(root, 'backups')).some((name) => name.startsWith(`${one.id}.json.`)),
    'a journal status rewrite keeps a backup',
  );
});

test('journal text is redacted before it reaches disk', () => {
  const root = dir();
  const store = openJournalStore({
    dir: root,
    limits,
    redact: (text) => text.replace(/secret-[a-z0-9]+/g, '[redacted]'),
  });
  const entry = store.append(
    {
      title: 'Contains secret-abc123',
      slug: 'secret',
      session: 's1',
      turns: {},
      categories: [{ id: 'interaction-summary', name: 'Interaction summary', paragraphs: ['Token secret-zzz999'], indicators: [] }],
    },
    new Date('2026-12-30T12:00:00-03:00'),
  );
  const raw = fs.readFileSync(path.join(root, 'journal', `${entry.id}.json`), 'utf8');
  assert.equal(raw.includes('secret-'), false);
  assert.match(raw, /\[redacted\]/);
});

test('malformed journal files are ignored and a too-large entry is refused', () => {
  const root = dir();
  const store = openJournalStore({ dir: root, limits, redact: (text) => text });
  append(store, 'Good');
  fs.writeFileSync(path.join(root, 'journal', 'JRN-20261230-999.json'), '{"id":"JRN-20261230-999"}');
  assert.equal(store.all().length, 1);
  const tiny = openJournalStore({ dir: fs.mkdtempSync(path.join(os.tmpdir(), 'journal-limit-')), limits: { maxEntryChars: 100, maxFileBytes: 1000 }, redact: (text) => text });
  assert.throws(() => append(tiny, 'A title that cannot fit'), /character limit/);
});
