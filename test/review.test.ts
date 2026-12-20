import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../dist/store.js';
import { applyPromotion } from '../dist/sweep.js';
import { applyAccepted, keepApplied, resolveReviewPath, retireApplied, reviewCandidates, reviseApplied } from '../dist/review.js';
import { defaultConfig, writeJudgeConfig } from '../dist/judge/settings.js';
import { createJudge } from '../dist/judge/index.js';
import { scopedDocument } from '../dist/promote.js';
import type { ConfigShape, EntryRow } from '../dist/types.js';
import type { JudgeLlmStreamRequest, LlmCallBase } from '../dist/judge/llm.js';

const RULE = 'Read the exit code before claiming a test passed.';

/** Open a temporary store and home with one applied promotion ready to review. */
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
  // Partial config on purpose: review reads only these fields.
  const config = { promotion: { agentsFile, reviewAfterDays: 30 }, review: { enabled: true, includeSkill: true, staleDays: 90 } } as unknown as Partial<ConfigShape>;
  const applied = applyPromotion(store, store.get(record.id)!, {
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
  const item = review.items[0]!;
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
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  const kept = keepApplied(store, item, { verdict: 'helped', config });
  assert.equal(kept.state, 'verified');
  const row = store.get(promoId)!;
  assert.equal(row.state, 'verified');
  assert.equal(row.verdict, 'helped');
  assert.match(row.review, /^\d{4}-\d{2}-\d{2}$/);
});

test('retire removes the line, keeps a backup and settles both records', () => {
  const { store, dshHome, agentsFile, config, promoId, entry } = setup();
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  const retired = retireApplied(store, item, { config, logger: { info() {}, warn() {} } });
  assert.equal(retired.ok, true);
  assert.equal(retired.changed, true);
  const text = fs.readFileSync(agentsFile, 'utf8');
  assert.ok(!text.includes(RULE));
  const backups = fs.readdirSync(path.dirname(agentsFile)).filter((name) => name.includes('.bak-'));
  assert.ok(backups.length > 0, 'a backup must exist');
  assert.equal(store.get(promoId)!.state, 'rejected');
  assert.equal(store.get(entry.id)!.status, 'resolved');
});

test('revise replaces the rule and keeps the promotion applied', () => {
  const { store, dshHome, agentsFile, config, promoId } = setup();
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  const next = 'Read the command exit code before claiming a test passed.';
  const revised = reviseApplied(store, item, { rule: next, config, logger: { info() {}, warn() {} } });
  assert.equal(revised.ok, true);
  const text = fs.readFileSync(agentsFile, 'utf8');
  assert.ok(text.includes(next));
  assert.ok(!text.includes(RULE));
  const row = store.get(promoId)!;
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
  assert.equal(store.get(record.id)!.state, 'applied');
});

test('the legacy path is inferred for a promotion without a stored path', () => {
  const { store, dshHome, agentsFile, config, promoId } = setup();
  store.update(promoId, { path: '' });
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  assert.equal(item.path, agentsFile);
  assert.equal(item.pathInferred, true);
  const resolved = resolveReviewPath(store.get(promoId)!, { config, dshHome });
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
  const calls: { llm: number; sessions: string[] } = { llm: 0, sessions: [] };
  const llm = {
    prepareCall: async (config: LlmCallBase) => ({ config: { ...config } }),
    async *stream(request: JudgeLlmStreamRequest) {
      calls.llm += 1;
      calls.sessions.push(request.sessionId);
      yield {
        type: 'text-delta',
        text: JSON.stringify({ decision: 'revise', confidence: 0.8, reason: 'The wording can be shorter.', rule: 'Read the exit code before claiming a pass.' }),
      };
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
  const judge = createJudge({
    store,
    // Partial config on purpose: the judge reads only these fields.
    configOf: () => ({ promotion: {}, judge: { enabled: true, maxEntriesPerRun: 5, maxOutputTokens: 700, timeoutMs: 5000 } }) as unknown as ConfigShape,
    dshHome,
    llmOf: () => llm,
    defaultModelOf: () => ({ provider: 'p', model: 'm' }),
    logger: { info() {}, warn() {} },
  });
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  const result = await judge.reviewRules({ items: [{ id: item.id, rule: item.rule, target: item.target, path: item.path, checks: item.checks, entry: item.entry, excerpt: item.excerpt }] });
  assert.equal(result.ok, true);
  assert.equal(result.results!.length, 1);
  assert.equal(result.results![0]!.decision, 'revise');
  assert.equal(result.results![0]!.rule, 'Read the exit code before claiming a pass.');
  assert.equal(calls.llm, 1);
  assert.match(calls.sessions[0]!, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
});


test('a scoped rule is reviewed, revised and retired as a whole file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'review-scoped-'));
  const dshHome = path.join(root, 'dsh');
  const rulesDir = path.join(dshHome, 'rules');
  fs.mkdirSync(rulesDir, { recursive: true });
  const store = openStore({ dir: path.join(root, 'store') });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'go-error-wrapping',
    summary: 'Errors were returned without wrapping in Go.',
    details: 'A caller could not identify the cause.',
    action: 'Wrap errors with %w before returning them.',
    area: 'go',
  }).entry;
  const rule = 'Wrap errors with %w before returning them.';
  const record = store.proposePromotion(entry.id, { target: 'agents-scoped', paths: '**/*.go', rule, snippet: '' });
  const file = path.join(rulesDir, 'go-error-wrapping.md');
  fs.writeFileSync(file, scopedDocument(entry, rule, 'go-error-wrapping', ['**/*.go']));
  store.update(record.id, { state: 'applied', path: file });
  // Partial config on purpose: review reads only these fields.
  const config = { promotion: { reviewAfterDays: 30 }, review: { enabled: true, includeSkill: true, staleDays: 90 } } as unknown as Partial<ConfigShape>;
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  assert.equal(item.target, 'agents-scoped');
  assert.equal(item.path, file);
  assert.equal(item.present, true);
  assert.equal(item.paths, '**/*.go');

  const revised = reviseApplied(store, item, { rule: 'Wrap errors with %w and a context.', config });
  assert.equal(revised.ok, true);
  assert.equal(revised.changed, true);
  assert.match(fs.readFileSync(file, 'utf8'), /a context/);

  const next = reviewCandidates(store, { config, dshHome }).items[0]!;
  const retired = retireApplied(store, next, { config });
  assert.equal(retired.ok, true);
  assert.equal(fs.existsSync(file), false);
  assert.equal(fs.readdirSync(rulesDir).some((name) => name.includes('.retired-')), true);
});

test('an approved scoped rule is applied as a path-scoped file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'review-scoped-apply-'));
  const dshHome = path.join(root, 'dsh');
  fs.mkdirSync(dshHome, { recursive: true });
  const store = openStore({ dir: path.join(root, 'store') });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'scoped-apply',
    summary: 'A rule for one kind of file.',
    details: 'It only matters for Go.',
    action: 'Wrap errors with %w.',
    area: 'go',
  }).entry;
  const record = store.proposePromotion(entry.id, { target: 'agents-scoped', paths: '**/*.go', rule: 'Wrap errors with %w.', snippet: '' });
  store.update(record.id, { state: 'approved', paths: '**/*.go' });
  // Partial config on purpose: review reads only these fields.
  const config = { promotion: { reviewAfterDays: 30 }, review: { enabled: true } } as unknown as Partial<ConfigShape>;
  const item = reviewCandidates(store, { config, dshHome }).items[0]!;
  assert.equal(item.path, path.join(dshHome, 'rules', 'scoped-apply.md'));
  const applied = applyAccepted(store, item, { config });
  assert.equal(applied.ok, true);
  const file = path.join(dshHome, 'rules', 'scoped-apply.md');
  assert.equal(fs.existsSync(file), true);
  assert.match(fs.readFileSync(file, 'utf8'), /paths: \["\*\*\/\*\.go"\]/);
});

test('a project AGENTS.md outside a registered workspace is refused', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'review-root-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'review-outside-'));
  const dshHome = path.join(root, 'dsh');
  fs.mkdirSync(dshHome, { recursive: true });
  assert.equal(
    // Partial row on purpose: resolveReviewPath reads only these fields.
    resolveReviewPath({ target: 'agents-project', scope: `workspace:${outside}`, pattern: 'x' } as unknown as EntryRow, { config: {}, dshHome, allowedRoots: [root] }).path,
    undefined,
  );
  assert.equal(
    resolveReviewPath({ target: 'agents-project', scope: `workspace:${root}`, pattern: 'x' } as unknown as EntryRow, { config: {}, dshHome, allowedRoots: [root] }).path,
    path.join(root, 'AGENTS.md'),
  );
  assert.equal(
    resolveReviewPath({ target: 'agents-project', scope: `workspace:${root}`, path: path.join(outside, 'AGENTS.md'), pattern: 'x' } as unknown as EntryRow, { config: {}, dshHome, allowedRoots: [root] }).path,
    undefined,
  );
});
