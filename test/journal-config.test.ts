import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { Config } from '../dist/config.js';
import { plain } from '../dist/live.js';
import {
  DEFAULT_CATEGORIES,
  SUGGESTED_CATEGORIES,
  defaultCategories,
  readJournalConfig,
  validateJournalConfig,
  writeJournalConfig,
} from '../dist/journal/config.js';
import { journalConfigTool } from '../dist/journal/tool.js';
import type { ConfigShape } from '../dist/types.js';

/** Create a fresh temporary directory for one journal config test. */
const temp = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'journal-config-'));

test('the journal schema defaults and volatility match the settings page', () => {
  assert.deepEqual(plain<ConfigShape>(Config({})).journal, {
    enabled: true,
    idleMinutes: 30,
    maxParagraphs: 7,
    consolidateEvery: 10,
  });
  for (const field of ['enabled', 'idleMinutes', 'maxParagraphs', 'consolidateEvery']) {
    assert.equal(Config({}).journal[field].get !== undefined, true, `${field} must be volatile`);
    const description = Config.dict!.journal!.dict![field]!.meta?.description;
    assert.equal(typeof description, 'string', `${field} needs a description`);
  }
  assert.throws(() => Config({ journal: { idleMinutes: 0 } }), /idleMinutes/);
  assert.throws(() => Config({ journal: { maxParagraphs: 8 } }), /maxParagraphs/);
  assert.throws(() => Config({ journal: { consolidateEvery: 101 } }), /consolidateEvery/);
});

test('the default journal config carries the two categories and three indicators', () => {
  assert.deepEqual(DEFAULT_CATEGORIES.map((category) => category.id), ['tool-calling', 'interaction-summary']);
  for (const category of DEFAULT_CATEGORIES) {
    assert.deepEqual(
      category.indicators.map((indicator) => indicator.question),
      ['What could be improved?', 'Is it a tool we maintain?', 'Can we open an issue?'],
    );
  }
  assert.ok(SUGGESTED_CATEGORIES.length >= 3);
  assert.ok(SUGGESTED_CATEGORIES.every((category) => category.indicators.length > 3));
});

test('validation derives ids and rejects shapes that make a journal ambiguous', () => {
  const derived = validateJournalConfig({
    categories: [{ name: 'Prompt quality', indicators: [{ question: 'What could be improved?' }] }],
  });
  assert.equal(derived.ok, true);
  if (derived.ok) {
    assert.equal(derived.value.categories[0]!.id, 'prompt-quality');
    assert.equal(derived.value.categories[0]!.indicators[0]!.id, 'what-could-be-improved');
  }
  assert.equal(validateJournalConfig({ categories: [] }).ok, false);
  assert.equal(validateJournalConfig({ version: 2, categories: defaultCategories() }).ok, false);
  assert.equal(
    validateJournalConfig({ categories: [{ id: 'x', name: 'A', indicators: [{ question: 'One' }] }, { id: 'x', name: 'B', indicators: [{ question: 'Two' }] }] }).ok,
    false,
  );
  assert.equal(validateJournalConfig({ categories: [{ id: 'a', name: 'A', indicators: [] }] }).ok, false);
  assert.equal(validateJournalConfig({ categories: [{ id: 'a', name: '', indicators: [{ question: 'Q' }] }] }).ok, false);
});

test('the journal config round-trips through disk and keeps a backup before replacing it', () => {
  const dir = temp();
  assert.equal(readJournalConfig(dir).source, 'defaults');
  const first = writeJournalConfig(dir, {
    categories: [{ name: 'One', indicators: [{ question: 'First question?' }] }],
  });
  assert.equal(first.categories[0]!.id, 'one');
  const read = readJournalConfig(dir);
  assert.equal(read.source, 'file');
  assert.equal(read.config.categories[0]!.name, 'One');
  writeJournalConfig(dir, { categories: [{ name: 'Two', indicators: [{ question: 'Second question?' }] }] });
  const backups = fs.readdirSync(path.join(dir, 'backups')).filter((name) => name.startsWith('journal-categories.json.'));
  assert.equal(backups.length, 1);
});

test('a corrupt journal config falls back to defaults with a problem', () => {
  const dir = temp();
  fs.writeFileSync(path.join(dir, 'journal-categories.json'), '{ not json');
  const read = readJournalConfig(dir);
  assert.equal(read.source, 'defaults');
  assert.ok(read.problem !== undefined);
  assert.equal(read.config.categories.length, 2);
  fs.writeFileSync(path.join(dir, 'journal-categories.json'), JSON.stringify({ categories: [{ name: '', indicators: [] }] }));
  assert.ok(readJournalConfig(dir).problem !== undefined);
});

test('journal_config reads, replaces, derives ids and resets', async () => {
  const dir = temp();
  const tool = journalConfigTool({ dataDir: dir, language: 'en' });
  /** Execute the tool with the minimal execution context. */
  const execute = (args: Record<string, unknown>) =>
    tool.execute(args as never, { signal: new AbortController().signal } as never) as Promise<Record<string, unknown>>;
  const initial = await execute({});
  assert.equal(initial.changed, false);
  assert.equal((initial.categories as unknown[]).length, 2);
  const set = await execute({
    categories: [{ name: 'Tool calls', description: 'How tools behaved.', indicators: [{ question: 'What broke?' }] }],
  });
  assert.equal(set.changed, true);
  const categories = set.categories as { id: string; indicators: { id: string }[] }[];
  assert.equal(categories[0]!.id, 'tool-calls');
  assert.equal(categories[0]!.indicators[0]!.id, 'what-broke');
  const reset = await execute({ reset: true });
  assert.equal(reset.reset, true);
  assert.equal((reset.categories as unknown[]).length, 2);
  await assert.rejects(() => execute({ reset: true, categories: [] }), /not both/);
  assert.equal(readJournalConfig(dir).config.categories[0]!.id, 'tool-calling');
});
