import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { PROMOTE_JSON, screen, setup } from './judge-engine-harness.ts';

test('a confident fast deny is applied without calling a text model', async () => {
  const { store, judge, calls, entry } = setup({
    fastAnswers: screen({ durability: 'ruido', confidence: 0.95 }),
    defaultModel: { provider: 'p', model: 'm' },
  });
  const result = await judge.judge();
  assert.equal(result.ok, true);
  assert.equal(result.cost!.fast, 1);
  assert.equal(result.cost!.generations, 0);
  assert.equal(calls.llm, 0);
  assert.equal(result.judged![0]!.verdict, 'deny');
  assert.equal(result.judged![0]!.decidedBy, 'fast');
  const row = store.get(entry.id)!;
  assert.equal(row.status, 'wont-fix');
  assert.equal(row.judgement, 'deny');
  assert.match(row.judge, /typesafe\/jev/);
});

test('a confident fast keep marks the entry approved', async () => {
  const { store, judge, entry } = setup({
    fastAnswers: screen({ confidence: 0.92 }),
    defaultModel: { provider: 'p', model: 'm' },
  });
  const result = await judge.judge();
  assert.equal(result.judged![0]!.verdict, 'keep');
  assert.equal(store.get(entry.id)!.status, 'approved');
});

test('a promote escalates, and the text judge writes the proposal', async () => {
  const { store, judge, calls, entry } = setup({
    fastAnswers: screen({ promotion: 'agora', confidence: 0.9 }),
    defaultModel: { provider: 'p', model: 'm' },
    llmText: PROMOTE_JSON,
  });
  const result = await judge.judge();
  assert.equal(calls.llm, 1);
  assert.equal(result.judged![0]!.decidedBy, 'p/m');
  const row = store.get(entry.id)!;
  assert.equal(row.status, 'approved');
  assert.equal(row.judgement, 'promote');
  const promotions = store.search({ type: 'promotion' }).entries;
  assert.equal(promotions.length, 1);
  assert.equal(promotions[0]!.state, 'proposed');
  assert.match(promotions[0]!.summary, /Read the exit code/);
});

test('agent mode applies a promote and settles the records', async () => {
  const { store, judge, entry, dir } = setup({
    mode: 'agent',
    fastAnswers: screen({ promotion: 'agora', confidence: 0.9 }),
    defaultModel: { provider: 'p', model: 'm' },
    llmText: PROMOTE_JSON,
  });
  const result = await judge.judge();
  assert.equal(result.judged![0]!.promotionState, 'applied');
  const row = store.get(entry.id)!;
  assert.equal(row.status, 'promoted');
  const promotions = store.search({ type: 'promotion' }).entries;
  assert.equal(promotions[0]!.state, 'applied');
  assert.match(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), /Read the exit code/);
});

test('a fast failure falls through to the text judge', async () => {
  const { store, judge, calls, entry } = setup({
    fastThrows: true,
    defaultModel: { provider: 'p', model: 'm' },
    llmText: JSON.stringify({ verdict: 'keep', confidence: 0.8, reason: 'Real lesson, thin evidence.' }),
  });
  const result = await judge.judge();
  assert.equal(calls.fast, 1);
  assert.equal(calls.llm, 1);
  assert.equal(store.get(entry.id)!.status, 'approved');
  assert.equal(result.judged![0]!.decidedBy, 'p/m');
});

test('the DSH default model is used when the list is empty', async () => {
  const { judge } = setup({ fast: false, defaultModel: { provider: 'deepseek', model: 'deepseek-chat' } });
  const result = await judge.judge();
  assert.equal(result.modelSource, 'default');
  assert.deepEqual(result.models, ['deepseek/deepseek-chat']);
});

test('with no list and no default the judge refuses with a message', async () => {
  const { judge } = setup({ fast: false, defaultModel: undefined });
  const result = await judge.judge();
  assert.equal(result.ok, false);
  assert.match(result.problem!, /no judge model/);
});

test('a private marker keeps the entry away from every model', async () => {
  const { store, judge, calls, entry } = setup({
    markers: ['salário'],
    defaultModel: { provider: 'p', model: 'm' },
  });
  store.update(entry.id, { details: 'Registrei o meu salário e o desconto.' });
  const result = await judge.judge();
  assert.equal(calls.fast, 0);
  assert.equal(calls.llm, 0);
  assert.equal(result.skipped!.length, 1);
  assert.equal(store.get(entry.id)!.status, 'pending');
});

test('low confidence records the verdict without changing the status', async () => {
  const { store, judge, entry } = setup({
    fastAnswers: screen({ durability: 'ruido', confidence: 0.6 }),
    defaultModel: { provider: 'p', model: 'm' },
    minConfidenceToApply: 0.7,
  });
  const result = await judge.judge();
  assert.equal(result.judged![0]!.applied, false);
  const row = store.get(entry.id)!;
  assert.equal(row.status, 'pending');
  assert.equal(row.judgement, 'deny');
  assert.equal(row.confidence, '0.60');
});
