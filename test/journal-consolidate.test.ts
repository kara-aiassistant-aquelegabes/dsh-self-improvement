import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../dist/store.js';
import { openJournalStore } from '../dist/journal/store.js';
import { createJournalConsolidator } from '../dist/journal/consolidate.js';
import { readConsolidationRuns } from '../dist/journal/runs.js';
import type { JournalModel } from '../dist/journal/generate.js';
import type { JudgeLlmService, JudgeLlmStreamRequest } from '../dist/judge/llm.js';
import type { ConfigShape } from '../dist/types.js';

/** Create a fresh temporary directory for one consolidation test. */
const temp = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'journal-consolidate-'));
const limits = { maxEntryChars: 8000, maxFileBytes: 2_000_000 };
const categories = [
  {
    id: 'tool-calling',
    name: 'Tool calling',
    paragraphs: ['The test failed and then passed.'],
    indicators: [
      { id: 'what-could-be-improved', question: 'What could be improved?', answer: 'Read the exit code.' },
      { id: 'is-it-a-tool-we-maintain', question: 'Is it a tool we maintain?', answer: 'yes' },
      { id: 'can-we-open-an-issue', question: 'Can we open an issue?', answer: 'unknown' },
    ],
  },
];

const response = JSON.stringify({
  learnings: [
    {
      type: 'best-practice',
      pattern: 'Read Exit Code',
      summary: 'Read the exit code before claiming success.',
      details: 'The test command exited 1.',
      action: 'Read the exit code before claiming success.',
      memory: 'lesson',
      area: 'tests',
      priority: 'high',
      journalIds: [],
    },
  ],
  rules: [{ pattern: 'read-exit-code', rule: 'Read the exit code before claiming success.' }],
});

/** Build one consolidation environment with a fake LLM. */
function setup(options: { mode?: string; every?: number; model?: boolean; text?: string; agentsFile?: string } = {}) {
  const dir = temp();
  const store = openStore({ dir, limits, promotion: { reviewAfterDays: 30 } });
  store.ensure();
  const journalStore = openJournalStore({ dir, limits, redact: (text) => text });
  const events: JudgeLlmStreamRequest[] = [];
  const llm: JudgeLlmService = {
    async prepareCall(base) {
      return { config: { provider: base.provider, model: base.model } };
    },
    stream(request) {
      events.push(request);
      const text = options.text ?? response;
      return (async function* () {
        yield { type: 'text-delta', text };
        yield { type: 'finish', reason: { kind: 'stop' } };
      })();
    },
  };
  /** Configuration for the consolidator under test. */
  const config = () =>
    ({
      language: 'en',
      journal: { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: options.every ?? 2 },
      promotion: { mode: options.mode ?? 'manual', agentsFile: options.agentsFile ?? '', reviewAfterDays: 30 },
      judge: { maxAgentsChars: 4000 },
    }) as unknown as ConfigShape;
  const consolidator = createJournalConsolidator({
    journalStore,
    store,
    configOf: config,
    dataDir: dir,
    dshHome: dir,
    modelOf: () => (options.model === false ? undefined : ({ provider: 'test', id: 'consolidator' } as JournalModel)),
    llmOf: () => llm,
  });
  /** Append one journal entry and return its id. */
  const addJournal = (title: string, iso: string) =>
    journalStore.append(
      { title, slug: title.toLowerCase().replace(/\s+/g, '-'), session: 's1', turns: { first: 1, last: 1 }, categories },
      new Date(iso),
    ).id;
  return { dir, store, journalStore, consolidator, events, addJournal };
}

test('two waiting journals trigger one consolidation in manual mode and leave a proposal', async () => {
  const h = setup();
  h.addJournal('First', '2026-12-30T10:00:00-03:00');
  h.addJournal('Second', '2026-12-30T11:00:00-03:00');
  const run = await h.consolidator.maybeConsolidate();
  assert.ok(run !== undefined);
  assert.equal(run.error, undefined);
  assert.equal(run.learningIds.length, 1);
  assert.equal(run.promotions[0]!.state, 'proposed');
  assert.equal(h.events.length, 1);
  assert.equal(h.events[0]!.purpose, 'self-improvement-consolidation');
  assert.match(JSON.stringify(h.events[0]!.messages), /First/);
  const entry = h.store.search({ pattern: 'read-exit-code', kind: 'entry' }).entries[0];
  assert.ok(entry !== undefined);
  assert.equal(entry.source, 'journal');
  assert.equal(h.store.promotionFor('read-exit-code')?.fields.state, 'proposed');
  assert.equal(fs.existsSync(path.join(h.dir, 'AGENTS.md')), false);
  assert.ok(h.journalStore.all().every((journal) => journal.status === 'consolidated'));
  assert.equal(readConsolidationRuns(h.dir).length, 1);
});

test('agent mode applies the global rule with provenance and marks the source entry promoted', async () => {
  const h = setup({ mode: 'agent' });
  h.addJournal('First', '2026-12-30T10:00:00-03:00');
  h.addJournal('Second', '2026-12-30T11:00:00-03:00');
  const run = await h.consolidator.maybeConsolidate();
  assert.equal(run?.error, undefined);
  assert.equal(run?.promotions[0]!.state, 'applied');
  const agents = fs.readFileSync(path.join(h.dir, 'AGENTS.md'), 'utf8');
  assert.match(agents, /Read the exit code before claiming success\./);
  const entry = h.store.search({ pattern: 'read-exit-code', kind: 'entry' }).entries[0]!;
  assert.equal(entry.status, 'promoted');
  assert.ok(h.journalStore.all().every((journal) => journal.status === 'consolidated'));
});

test('consolidationEvery zero disables the automatic pass', async () => {
  const h = setup({ every: 0 });
  h.addJournal('One', '2026-12-30T10:00:00-03:00');
  h.addJournal('Two', '2026-12-30T11:00:00-03:00');
  assert.equal(await h.consolidator.maybeConsolidate(), undefined);
  assert.equal(h.events.length, 0);
  assert.ok(h.journalStore.all().every((journal) => journal.status === 'journaled'));
});

test('a missing model records a failed run and leaves the journals for a retry', async () => {
  const h = setup({ model: false });
  h.addJournal('One', '2026-12-30T10:00:00-03:00');
  h.addJournal('Two', '2026-12-30T11:00:00-03:00');
  const run = await h.consolidator.maybeConsolidate();
  assert.match(run?.error ?? '', /no consolidation model/);
  assert.ok(h.journalStore.all().every((journal) => journal.status === 'journaled'));
  assert.equal(readConsolidationRuns(h.dir)[0]!.error !== undefined, true);
});

test('profile facts and hedged rules are refused while the journals still consolidate', async () => {
  const text = JSON.stringify({
    learnings: [
      { type: 'environment', pattern: 'user-prefers-pt', summary: 'User prefers Portuguese.', details: 'Said so.', action: 'x', memory: 'profile', area: 'general', priority: 'medium', journalIds: [] },
      { type: 'best-practice', pattern: 'hedged-rule', summary: 'A bad rule.', details: 'x', action: 'Consider doing better.', memory: 'lesson', area: 'general', priority: 'low', journalIds: [] },
    ],
    rules: [
      { pattern: 'user-prefers-pt', rule: 'Always answer in Portuguese.' },
      { pattern: 'hedged-rule', rule: 'Consider doing better.' },
    ],
  });
  const h = setup({ text });
  h.addJournal('One', '2026-12-30T10:00:00-03:00');
  h.addJournal('Two', '2026-12-30T11:00:00-03:00');
  const run = await h.consolidator.maybeConsolidate();
  assert.equal(run?.error, undefined);
  assert.equal(run?.promotions.length, 2);
  assert.ok(run!.promotions.every((promotion) => promotion.state === 'skipped'));
  assert.equal(fs.existsSync(path.join(h.dir, 'AGENTS.md')), false);
  assert.ok(h.journalStore.all().every((journal) => journal.status === 'consolidated'));
});
