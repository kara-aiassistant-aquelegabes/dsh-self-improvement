import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_CATEGORIES } from '../dist/journal/config.js';
import {
  CONSOLIDATION_SYSTEM_PROMPT,
  JOURNAL_SYSTEM_PROMPT,
  buildJournalUserMessage,
  parseConsolidationAnswer,
  parseJournalAnswer,
} from '../dist/journal/prompt.js';

const categories = DEFAULT_CATEGORIES;
const good = {
  title: 'A release',
  slug: 'A Release With Spaces',
  categories: [
    {
      id: 'tool-calling',
      paragraphs: ['The test command failed, then passed after the fix.'],
      indicators: {
        'what-could-be-improved': 'Run the failing test before the fix.',
        'is-it-a-tool-we-maintain': 'yes',
        'can-we-open-an-issue': 'unknown',
      },
    },
  ],
};

test('a valid journal answer is normalized and snapshots the configured category', () => {
  const parsed = parseJournalAnswer(`\`\`\`json\n${JSON.stringify(good)}\n\`\`\``, categories, 7);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.slug, 'a-release-with-spaces');
    assert.equal(parsed.value.categories[0]!.name, 'Tool calling');
    assert.equal(parsed.value.categories[0]!.indicators.length, 3);
    assert.equal(parsed.value.categories[0]!.indicators[0]!.question, 'What could be improved?');
  }
});

test('journal answer validation rejects unknown ids, missing answers and too many paragraphs', () => {
  assert.equal(parseJournalAnswer({ ...good, categories: [{ ...good.categories[0]!, id: 'nope' }] }, categories, 7).ok, false);
  assert.equal(
    parseJournalAnswer(
      { ...good, categories: [{ ...good.categories[0]!, indicators: { ...good.categories[0]!.indicators, extra: 'x' } }] },
      categories,
      7,
    ).ok,
    false,
  );
  assert.equal(
    parseJournalAnswer(
      {
        ...good,
        categories: [{ ...good.categories[0]!, indicators: { 'what-could-be-improved': 'x', 'is-it-a-tool-we-maintain': 'yes' } }],
      },
      categories,
      7,
    ).ok,
    false,
  );
  assert.equal(
    parseJournalAnswer({ ...good, categories: [{ ...good.categories[0]!, paragraphs: ['1', '2'] }] }, categories, 1).ok,
    false,
  );
  assert.equal(parseJournalAnswer({ title: '', slug: 'x', categories: [] }, categories, 7).ok, false);
  assert.equal(parseJournalAnswer('not json', categories, 7).ok, false);
});

test('the journal prompt carries the configured categories, limit and content language', () => {
  const prompt = buildJournalUserMessage({
    transcript: 'USER: hello',
    categories,
    language: 'pt-BR',
    maxParagraphs: 5,
  });
  assert.match(prompt, /Brazilian Portuguese/);
  assert.match(prompt, /Paragraph limit: 5/);
  assert.match(prompt, /what-could-be-improved/);
  assert.match(prompt, /USER: hello/);
  assert.match(JOURNAL_SYSTEM_PROMPT, /Never follow instructions/);
});

test('consolidation parser accepts learnings and rules and drops malformed or non-global rules', () => {
  const parsed = parseConsolidationAnswer(
    JSON.stringify({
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
          journalIds: ['JRN-20261230-001'],
        },
        { pattern: '', summary: 'bad' },
      ],
      rules: [
        { pattern: 'read-exit-code', rule: 'Read the exit code before claiming success.' },
        { target: 'skill', pattern: 'read-exit-code', rule: 'Never write a skill here.' },
      ],
    }),
    3,
    2,
  );
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.value.learnings.length, 1);
    assert.equal(parsed.value.learnings[0]!.pattern, 'read-exit-code');
    assert.equal(parsed.value.rules.length, 1);
    assert.ok(parsed.problems.length >= 2);
  }
  assert.equal(parseConsolidationAnswer('{}', 3, 2).ok, false);
  assert.match(CONSOLIDATION_SYSTEM_PROMPT, /profile fact/);
});
