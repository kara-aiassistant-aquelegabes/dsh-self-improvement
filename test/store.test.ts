import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore, StoreError } from '../dist/store.js';
import { dateStamp } from '../dist/ids.js';

/** Create a fresh empty temporary store directory. */
function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'self-improvement-'));
}

/** Read one file from a store directory as UTF-8 text. */
function read(dir: string, name: string) {
  return fs.readFileSync(path.join(dir, name), 'utf8');
}

const base = {
  type: 'correction',
  summary: 'I claimed the tests passed without reading the exit code.',
  details: 'The command printed FAIL and exited 1.',
  action: 'Read the exit code before claiming anything passed.',
  pattern: 'verify-exit-code',
};

test('ensure creates the three files with a header', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  for (const name of ['LEARNINGS.md', 'ERRORS.md', 'PROMOTIONS.md']) {
    assert.match(read(dir, name), /^# /);
  }
});

test('log writes one entry with a day-scoped id', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry, created } = store.log(base);
  assert.equal(created, true);
  assert.match(entry.id, /^LRN-\d{8}-001$/);
  assert.equal(entry.fields.count, '1');
  assert.equal(entry.fields.status, 'pending');
  const text = read(dir, 'LEARNINGS.md');
  assert.match(text, /verify-exit-code/);
  assert.match(text, /### Summary/);
});

test('a repeated pattern updates the entry instead of appending a twin', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const first = store.log(base).entry;
  const second = store.log({ ...base, details: 'Same thing again today.' });
  assert.equal(second.created, false);
  assert.equal(second.entry.id, first.id);
  assert.equal(second.entry.fields.count, '2');
  assert.equal(second.entry.fields.tasks, '1');
  const blocks = (read(dir, 'LEARNINGS.md').match(/^## \[/gm) ?? []).length;
  assert.equal(blocks, 1);
  assert.match(read(dir, 'LEARNINGS.md'), /Same thing again today/);
});

test('threshold creates one pending promotion, and a fourth sighting does not', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const yesterday = dateStamp(new Date(Date.now() - 86_400_000));
  const file = path.join(dir, 'LEARNINGS.md');
  const current = fs.readFileSync(file, 'utf8');
  const cut = current.indexOf('<!-- end of entries -->');
  const handWritten = `## [LRN-20261201-001] correction

- Logged: ${yesterday}T10:00:00-03:00
- Type: correction
- Status: pending
- Priority: medium
- Area: general
- Scope: global
- Pattern: verify-exit-code
- Count: 2
- Tasks: 1
- First: ${yesterday}
- Last: ${yesterday}

### Summary
Hand written entry.

### Details
A person wrote this by hand, with an extra field below.

- Reviewer: human
`;
  const next = cut >= 0 ? `${current.slice(0, cut).replace(/\s*$/, '\n\n')}${handWritten}\n${current.slice(cut)}` : `${current}${handWritten}`;
  fs.writeFileSync(file, next);
  const result = store.log(base);
  assert.equal(result.entry.id, 'LRN-20261201-001');
  assert.equal(result.entry.fields.count, '3');
  assert.equal(result.entry.fields.tasks, '2');
  assert.ok(result.promotion !== undefined, 'a promotion should be created at the threshold');
  assert.match(result.promotion.id, /^PMO-\d{8}-001$/);
  assert.equal(result.promotion.fields.state, 'pending');
  assert.equal(result.promotion.fields.pattern, 'verify-exit-code');
  assert.match(read(dir, 'PROMOTIONS.md'), /Threshold: 3 sightings/);

  const fourth = store.log(base);
  assert.equal(fourth.promotion, undefined);
  const promotions = (read(dir, 'PROMOTIONS.md').match(/^## \[/gm) ?? []).length;
  assert.equal(promotions, 1);
});

test('redact masks a secret before it reaches the file', () => {
  const dir = tempDir();
  // Built at runtime so the repository carries no token-shaped literal, which
  // secret scanners flag even when the value is obviously fabricated.
  const fake = ['ghp', 'A'.repeat(8), 'B'.repeat(8)].join('_');
  const store = openStore({
    dir,
    redact: (text) => text.replace(/gh[pousr]_[A-Za-z0-9_]{12,}/g, '[redacted]'),
  });
  store.ensure();
  store.log({ ...base, details: `Token ${fake} leaked into the log.` });
  const text = read(dir, 'LEARNINGS.md');
  assert.match(text, /\[redacted\]/);
  assert.doesNotMatch(text, new RegExp(fake));
});

test('the entry size limit refuses instead of truncating', () => {
  const dir = tempDir();
  const store = openStore({ dir, limits: { maxEntryChars: 120 } });
  store.ensure();
  assert.throws(
    () => store.log({ ...base, details: 'x'.repeat(300) }),
    (error) => error instanceof StoreError && error.code === 'limit',
  );
});

test('update validates status and persists the edit', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry } = store.log(base);
  assert.throws(() => store.update(entry.id, { status: 'whatever' }), /status must be one of/);
  const updated = store.update(entry.id, { status: 'resolved', action: 'New action text.' });
  assert.equal(updated.fields.status, 'resolved');
  assert.equal(store.get(entry.id)!.action, 'New action text.');
});

test('update and remove keep a hand-written note and the other entries', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const a = store.log(base).entry;
  const b = store.log({ ...base, pattern: 'other-pattern', summary: 'Second lesson.' }).entry;
  const note = '\n<!-- keep me -->\n';
  fs.appendFileSync(path.join(dir, 'LEARNINGS.md'), note);
  store.update(a.id, { priority: 'high' });
  assert.match(read(dir, 'LEARNINGS.md'), /keep me/);
  const removed = store.remove(b.id) as { id: string };
  assert.equal(removed.id, b.id);
  const text = read(dir, 'LEARNINGS.md');
  assert.doesNotMatch(text, /Second lesson/);
  assert.match(text, /keep me/);
  assert.equal(store.get(b.id), undefined);
});

test('search filters and orders by recency', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  store.log(base);
  store.log({ ...base, pattern: 'other-pattern', summary: 'A knowledge gap.', type: 'knowledge-gap' });
  assert.equal(store.search({}).total, 2);
  assert.equal(store.search({ type: 'knowledge-gap' }).total, 1);
  assert.equal(store.search({ status: 'resolved' }).total, 0);
  assert.equal(store.search({ query: 'exit code' }).total, 2);
  assert.equal(store.search({ pattern: 'verify-exit-code' }).total, 1);
  assert.equal(store.search({ limit: 1 }).entries.length, 1);
});

test('a status filter never sweeps promotions in', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log(base).entry;
  store.createPromotion(entry.id);
  assert.equal(store.search({}).total, 2, 'the promotion stays listable without a status filter');
  const pending = store.search({ status: 'pending' });
  assert.equal(pending.total, 1);
  assert.equal(pending.entries[0]!.id, entry.id);
  assert.equal(store.search({ state: 'pending' }).total, 1, 'promotions are filtered by state');
});

test('stats counts types, areas and promotions', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  store.log(base);
  store.log({ ...base, pattern: 'p2', type: 'best-practice', area: 'cli' });
  const stats = store.stats();
  assert.equal(stats.total, 2);
  assert.equal(stats.byStatus.pending, 2);
  assert.equal(stats.byType.correction, 1);
  assert.equal(stats.byType['best-practice'], 1);
  assert.equal(stats.byArea.cli, 1);
  assert.equal(stats.patterns[0]!.pattern.length > 0, true);
});

test('no temporary file is left behind by a write', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  store.log(base);
  const leftovers = fs.readdirSync(dir).filter((name) => name.includes('.tmp-'));
  assert.deepEqual(leftovers, []);
});

test('a backup of the previous file is kept before a panel write', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry } = store.log(base);
  store.update(entry.id, { priority: 'critical' });
  const backups = fs.readdirSync(path.join(dir, 'backups'));
  assert.equal(backups.length >= 1, true);
  assert.match(backups[0]!, /^LEARNINGS\.md\./);
});

test('a note below the trailer marker survives append, update and remove', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const a = store.log(base).entry;
  const note = '\n## my own notes\n\nRemember to prune this list monthly.\n';
  fs.appendFileSync(path.join(dir, 'LEARNINGS.md'), note);
  store.log({ ...base, pattern: 'second-pattern', summary: 'Another lesson.' });
  store.update(a.id, { status: 'resolved' });
  assert.match(read(dir, 'LEARNINGS.md'), /prune this list monthly/);
  const b = store.search({ pattern: 'second-pattern' }).entries[0]!;
  store.remove(b.id);
  const text = read(dir, 'LEARNINGS.md');
  assert.match(text, /prune this list monthly/);
  assert.doesNotMatch(text, /Another lesson/);
});

test('stats counts review verdicts and due dates', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry } = store.log(base);
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code before claiming a pass.',
    snippet: '- Read the exit code before claiming a pass.',
  });
  store.update(record.id, { state: 'applied', verdict: 'helped', review: '2026-01-01' });
  const stats = store.stats();
  assert.deepEqual(stats.promotions.byVerdict, { helped: 1, neutral: 0, hurt: 0 });
  assert.equal(stats.promotions.due, 1);
});

test('memory roles default to lesson and survive the round trip', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry } = store.log({ ...base, memory: 'directive', quote: 'the exact command line', session: 's-1' });
  assert.equal(entry.fields.memory, 'directive');
  assert.equal(entry.fields.quote, 'the exact command line');
  assert.equal(entry.fields.session, 's-1');
  const row = store.get(entry.id)!;
  assert.equal(row.memory, 'directive');
  assert.equal(row.quote, 'the exact command line');
  assert.equal(row.session, 's-1');
  const plain = store.log({ ...base, pattern: 'plain-lesson' }).entry;
  assert.equal(store.get(plain.id)!.memory, 'lesson');
  assert.equal(store.stats().byMemory.directive, 1);
  assert.equal(store.stats().byMemory.lesson, 1);
  const filtered = store.search({ memory: 'directive' });
  assert.equal(filtered.total, 1);
  assert.equal(filtered.entries[0]!.id, entry.id);
});

test('update can change the memory role and the quote', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry } = store.log(base);
  store.update(entry.id, { memory: 'profile', quote: 'A durable fact.' });
  const row = store.get(entry.id)!;
  assert.equal(row.memory, 'profile');
  assert.equal(row.quote, 'A durable fact.');
  assert.throws(() => store.update(entry.id, { memory: 'nonsense' }), /memory must be one of/);
  store.update(entry.id, { memory: 'lesson' });
  assert.equal(store.get(entry.id)!.memory, 'lesson');
});

test('kind and verdict filters keep entries and promotions apart', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log({ ...base, pattern: 'kind-entry' }).entry;
  const record = store.proposePromotion(entry.id, { target: 'agents-global', rule: 'Do the thing.', snippet: '- Do the thing.' });
  store.update(record.id, { state: 'applied', verdict: 'hurt', review: '2026-01-01' });
  assert.equal(store.search({ kind: 'entry' }).entries.every((row) => row.type !== 'promotion'), true);
  assert.equal(store.search({ kind: 'promotion' }).entries.every((row) => row.type === 'promotion'), true);
  assert.equal(store.search({ kind: 'promotion', verdict: 'hurt' }).total, 1);
  assert.equal(store.search({ kind: 'promotion', verdict: 'helped' }).total, 0);
  assert.equal(store.stats().entriesTotal, 1);
  assert.equal(store.stats().promotions.byState.applied, 1);
  assert.equal(store.search({ kind: 'promotion', dueReview: true }).total, 1);
});

test('updateMany restores the first block when a later update fails', () => {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const { entry } = store.log(base);
  const before = store.get(entry.id)!.summary;
  assert.throws(
    () => store.updateMany([{ id: entry.id, patch: { summary: 'changed' } }, { id: 'LRN-99999999-999', patch: { status: 'resolved' } }]),
    /no entry/,
  );
  assert.equal(store.get(entry.id)!.summary, before);
});
