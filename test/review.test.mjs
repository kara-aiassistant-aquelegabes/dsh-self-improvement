import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../lib/store.js';
import { applyPromotion } from '../lib/sweep.js';
import { applyAccepted, keepApplied, resolveReviewPath, retireApplied, reviewCandidates, reviseApplied } from '../lib/review.js';
import { defaultConfig, writeJudgeConfig } from '../lib/judge/config.js';
import { createJudge } from '../lib/judge/index.js';

const RULE = 'Read the exit code before claiming a test passed.';

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'review-'));
  const dshHome = path.join(root, 'dsh');
  fs.mkdirSync(dshHome, { recursive: true });
  const agentsFile = path.join(dshHome, 'AGENTS.md');
  fs.writeFileSync(agentsFile, '# Rules\n\n');
  const store = openStore({ dir: path.join(root, 'store') });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'verify-exit-code',
    summary: 'Claimed a pass while the command exited 1.',
    details: 'The runner printed FAILED and exited 1.',
    action: 'Read the exit code before claiming a pass.',
    area: 'tests',
    priority: 'high',
  }).entry;
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: RULE,
    snippet: `- ${RULE} (${entry.id}, seen 2x)`,
  });
  const config = { promotion: { agentsFile, reviewAfterDays: 30 }, review: { enabled: true, includeSkill: true, staleDays: 90 } };
  const applied = applyPromotion(store, store.get(record.id), {
    kind: 'agents',
    path: agentsFile,
    snippet: `- ${RULE} (${entry.id}, seen 2x)`,
    rule: RULE,
    entryId: entry.id,
    config,
    decidedBy: 'test',
  });
  assert.equal(applied.ok, true);
  return { root, dshHome, agentsFile, store, entry, config, promoId: record.id };
}

test('review lists an applied rule with its path and checks', () => {
  const { store, dshHome, agentsFile, config } = setup();
  const review = reviewCandidates(store, { config, dshHome });
  assert.equal(review.items.length, 1);
  const item = review.items[0];
  assert.equal(item.state, 'applied');
  assert.equal(item.rule, RULE);
  assert.equal(item.path, agentsFile);
  assert.equal(item.present, true);
  assert.equal(item.occurrences, 1);
  assert.deepEqual(item.checks, []);
  assert.equal(review.summary.total, 1);
});

test('keep records a verdict and a new review date', () => {
  const { store, dshHome, config, promoId } = setup();
  const item = reviewCandidates(store, { config, dshHome }).items[0];
  const kept = keepApplied(store, item, { verdict: 'helped', config });
  assert.equal(kept.state, 'verified');
  const row = store.get(promoId);
  assert.equal(row.state, 'verified');
  assert.equal(row.verdict, 'helped');
  assert.match(row.review, /^\d{4}-\d{2}-\d{2}$/);
});

test('retire removes the line, keeps a backup and settles both records', () => {
  const { store, dshHome, agentsFile, config, promoId, entry } = setup();
  const item = reviewCandidates(store, { config, dshHome }).items[0];
  const retired = retireApplied(store, item, { config, logger: { info() {}, warn() {} } });
  assert.equal(retired.ok, true);
  assert.equal(retired.changed, true);
  const text = fs.readFileSync(agentsFile, 'utf8');
  assert.ok(!text.includes(RULE));
  const backups = fs.readdirSync(path.dirname(agentsFile)).filter((name) => name.includes('.bak-'));
  assert.ok(backups.length > 0, 'a backup must exist');
  assert.equal(store.get(promoId).state, 'rejected');
  assert.equal(store.get(entry.id).status, 'resolved');
});

test('revise replaces the rule and keeps the promotion applied', () => {
  const { store, dshHome, agentsFile, config, promoId } = setup();
  const item = reviewCandidates(store, { config, dshHome }).items[0];
  const next = 'Read the command exit code before claiming a test passed.';
  const revised = reviseApplied(store, item, { rule: next, config, logger: { info() {}, warn() {} } });
  assert.equal(revised.ok, true);
  const text = fs.readFileSync(agentsFile, 'utf8');
  assert.ok(text.includes(next));
  assert.ok(!text.includes(RULE));
  const row = store.get(promoId);
  assert.equal(row.state, 'applied');
  assert.equal(row.summary, next);
});

test('apply writes a promotion that was accepted but not applied', () => {
  const { store, dshHome, agentsFile, config } = setup();
  const entry = store.log({
    type: 'best-practice',
    pattern: 'use-pnpm-in-this-repo',
    summary: 'Use pnpm in this repo.',
    action: 'Run pnpm instead of npm.',
  }).entry;
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Use pnpm in this repository.',
    snippet: '- Use pnpm in this repository.',
  });
  store.update(record.id, { state: 'approved', path: agentsFile });
  const item = reviewCandidates(store, { config, dshHome }).items.find((row) => row.id === record.id);
  assert.ok(item);
  const applied = applyAccepted(store, item, { config, logger: { info() {}, warn() {} } });
  assert.equal(applied.ok, true);
  assert.ok(fs.readFileSync(agentsFile, 'utf8').includes('Use pnpm in this repository.'));
  assert.equal(store.get(record.id).state, 'applied');
});

test('the legacy path is inferred for a promotion without a stored path', () => {
  const { store, dshHome, agentsFile, config, promoId } = setup();
  store.update(promoId, { path: '' });
  const item = reviewCandidates(store, { config, dshHome }).items[0];
  assert.equal(item.path, agentsFile);
  assert.equal(item.pathInferred, true);
  const resolved = resolveReviewPath(store.get(promoId), { config, dshHome });
  assert.equal(resolved.path, agentsFile);
});

test('the agent review asks the model once per rule and returns a decision', async () => {
  const { root, store, dshHome, config } = setup();
  const judgeDir = path.join(root, 'store');
  const base = defaultConfig();
  writeJudgeConfig(judgeDir, {
    ...base,
    models: [],
    fast: { ...base.fast, enabled: false },
    privacy: { guard: true, markers: [] },
  });
  const calls = { llm: 0 };
  const llm = {
    prepareCall: async (config) => ({ config: { ...config } }),
    async *stream() {
      calls.llm += 1;
      yield {
        type: 'text-delta',
        text: JSON.stringify({ decision: 'revise', confidence: 0.8, reason: 'The wording can be shorter.', rule: 'Read the exit code before claiming a pass.' }),
      };
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
  const judge = createJudge({
    store,
    configOf: () => ({ promotion: {}, judge: { enabled: true, maxEntriesPerRun: 5, maxOutputTokens: 700, timeoutMs: 5000 } }),
    dshHome,
    llmOf: () => llm,
    defaultModelOf: () => ({ provider: 'p', model: 'm' }),
    logger: { info() {}, warn() {} },
  });
  const item = reviewCandidates(store, { config, dshHome }).items[0];
  const result = await judge.reviewRules({ items: [{ id: item.id, rule: item.rule, target: item.target, path: item.path, checks: item.checks, entry: item.entry, excerpt: item.excerpt }] });
  assert.equal(result.ok, true);
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].decision, 'revise');
  assert.equal(result.results[0].rule, 'Read the exit code before claiming a pass.');
  assert.equal(calls.llm, 1);
});
