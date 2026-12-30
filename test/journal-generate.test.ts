import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openJournalStore } from '../dist/journal/store.js';
import { createJournalGenerator } from '../dist/journal/generate.js';
import { formatTranscript } from '../dist/journal/generate.js';
import { defaultConfig as defaultJudgeConfig, writeJudgeConfig } from '../dist/judge/settings.js';
import type { JournalModel } from '../dist/journal/generate.js';
import type { PendingJournal } from '../dist/journal/types.js';
import type { JudgeLlmService, JudgeLlmStreamRequest } from '../dist/judge/llm.js';
import type { ConfigShape } from '../dist/types.js';

/** Create a fresh temporary directory for one generator test. */
const temp = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'journal-generate-'));
const limits = { maxEntryChars: 8000, maxFileBytes: 2_000_000 };
const categories = [{ id: 'tool-calling', name: 'Tool calling', paragraphs: ['The fix worked.'], indicators: [] }];

/** Pending interaction used by most tests. */
function pending(overrides: Partial<PendingJournal> = {}): PendingJournal {
  return {
    sessionId: 's1',
    cwd: '/work',
    createdAt: 0,
    lastActivityAt: 0,
    turns: { first: 1, last: 1 },
    events: [
      { kind: 'user', at: 0, text: 'Please fix the test.' },
      { kind: 'assistant', at: 0, text: 'I fixed it.' },
    ],
    truncated: false,
    attempts: 0,
    ...overrides,
  };
}

/** Build a valid journal answer with the given overrides. */
const answer = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    title: 'Fix the test',
    slug: 'fix-the-test',
    categories: [
      {
        id: 'tool-calling',
        paragraphs: ['The fix worked.'],
        indicators: {
          'what-could-be-improved': 'Run the failing test first.',
          'is-it-a-tool-we-maintain': 'yes',
          'can-we-open-an-issue': 'unknown',
        },
      },
    ],
    ...overrides,
  });

/** Build a generator with a fake LLM stream. */
function setup(options: { text?: string; model?: JournalModel | undefined; scrub?: (text: string) => string } = {}) {
  const dir = temp();
  const journalStore = openJournalStore({ dir, limits, redact: (text) => text });
  const streams: JudgeLlmStreamRequest[] = [];
  const llm: JudgeLlmService = {
    async prepareCall(base) {
      return { config: { provider: base.provider, model: base.model } };
    },
    stream(request) {
      streams.push(request);
      const response = options.text ?? answer();
      return (async function* () {
        yield { type: 'text-delta', text: response };
        yield { type: 'finish', reason: { kind: 'stop' } };
      })();
    },
  };
  const generator = createJournalGenerator({
    journalStore,
    configOf: () =>
      ({
        language: 'en',
        journal: { enabled: true, idleMinutes: 30, maxParagraphs: 7, consolidateEvery: 0 },
        limits,
      }) as unknown as ConfigShape,
    dataDir: dir,
    modelOf: () => ('model' in options ? options.model : { provider: 'test', id: 'journal-model' }),
    llmOf: () => llm,
    scrub: options.scrub,
  });
  return { dir, journalStore, streams, generator };
}

test('a valid model answer becomes a journal with snapshot questions and a journal purpose', async () => {
  const h = setup();
  const result = await h.generator.generate(pending(), new AbortController().signal);
  assert.equal(result.ok, true);
  assert.equal(h.streams.length, 1);
  const request = h.streams[0]!;
  assert.equal(request.purpose, 'self-improvement-journal');
  assert.equal(request.sessionId, 's1');
  assert.match(JSON.stringify(request.messages), /Please fix the test/);
  assert.match(request.system, /Return exactly one JSON object/);
  const entry = h.journalStore.all()[0]!;
  assert.equal(entry.title, 'Fix the test');
  assert.equal(entry.slug, 'fix-the-test');
  assert.equal(entry.categories[0]!.indicators[0]!.question, 'What could be improved?');
  assert.equal(entry.status, 'journaled');
  assert.equal(entry.model, 'test/journal-model');
});

test('the transcript is formatted and scrubbed before it reaches the model', async () => {
  const h = setup({ scrub: (text) => text.replace(/secret-[a-z0-9]+/g, '[redacted]') });
  const buffer = pending({ events: [{ kind: 'user', at: 0, text: 'token secret-abc123' }, { kind: 'tool-error', at: 0, name: 'bash', text: 'boom' }] });
  assert.match(formatTranscript(buffer), /TOOL ERROR/);
  await h.generator.generate(buffer, new AbortController().signal);
  const sent = JSON.stringify(h.streams[0]!.messages);
  assert.match(sent, /\[redacted\]/);
  assert.equal(sent.includes('secret-abc123'), false);
});

test('a privacy marker skips the model and records a private journal entry', async () => {
  const h = setup();
  writeJudgeConfig(h.dir, { ...defaultJudgeConfig(), privacy: { guard: true, markers: ['SECRETWORD'] } });
  const buffer = pending({ events: [{ kind: 'user', at: 0, text: 'my SECRETWORD here' }] });
  const result = await h.generator.generate(buffer, new AbortController().signal);
  assert.equal(result.ok, true);
  assert.equal(h.streams.length, 0);
  const entry = h.journalStore.all()[0]!;
  assert.equal(entry.status, 'skipped-private');
  assert.equal(entry.categories.length, 0);
  assert.match(entry.skipReason ?? '', /private marker/);
});

test('missing model, missing service, an invalid answer and an aborted signal fail cleanly', async () => {
  const noModel = setup({ model: undefined });
  const missing = await noModel.generator.generate(pending(), new AbortController().signal);
  assert.equal(missing.ok, false);
  assert.match(missing.error ?? '', /no journal model/);
  assert.equal(noModel.streams.length, 0);

  const invalid = setup({ text: '{"title":"x"}' });
  const bad = await invalid.generator.generate(pending(), new AbortController().signal);
  assert.equal(bad.ok, false);
  assert.match(bad.error ?? '', /invalid journal answer/);
  assert.equal(invalid.journalStore.all().length, 0);

  const aborted = setup();
  const controller = new AbortController();
  controller.abort();
  const stopped = await aborted.generator.generate(pending(), controller.signal);
  assert.equal(stopped.ok, false);
  assert.equal(stopped.aborted, true);
  assert.equal(aborted.streams.length, 0);
});
