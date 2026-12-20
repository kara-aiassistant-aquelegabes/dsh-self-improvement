/**
 * Automatic application and closing: the opt-in half of the promotion loop.
 *
 * Every test starts from the documented default (both switches off) unless it
 * turns one on, because "the feature is off and nothing happened" is the
 * property a person reading the design doc cares about most.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { agentsTargetOf } from '../dist/sweep.js';
import { agentsSnippet, ruleLine, rulePresent, ruleProblem } from '../dist/rules.js';
import { rewriteField, run, storeWithEntry, storeWithPromotion } from './sweep-harness.ts';

test('automatic application is off by default and writes nothing', () => {
  const { store, agents, config } = storeWithPromotion();
  const before = fs.readFileSync(agents, 'utf8');
  const report = run(store, config);
  assert.equal(report.path, '');
  assert.equal(report.applied, 0);
  assert.equal(fs.readFileSync(agents, 'utf8'), before);
});

test('an empty agentsFile resolves to the DSH home, and only when the switch is on', () => {
  assert.equal(agentsTargetOf({ promotion: {} }, '/h/.dsh'), '');
  assert.equal(agentsTargetOf({ promotion: { autoApply: false } }, '/h/.dsh'), '');
  assert.equal(agentsTargetOf({ promotion: { autoApply: true } }, '/h/.dsh'), path.join('/h/.dsh', 'AGENTS.md'));
  assert.equal(agentsTargetOf({ promotion: { autoApply: true, agentsFile: '/tmp/x/AGENTS.md' } }, '/h/.dsh'), '/tmp/x/AGENTS.md');
});

test('an aged single-sighting entry is closed when autoResolve is on', () => {
  const { store, entryId, config } = storeWithEntry();
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  const report = run(store, config);
  const row = store.get(entryId)!;
  assert.equal(report.resolved, 1);
  assert.equal(row.status, 'resolved');
  assert.equal(row.decidedBy, 'auto-resolve', 'a closure by time is distinguishable from one by hand');
  assert.match(row.resolution, /without a repeat/);
});

test('a fresh single-sighting entry is not closed', () => {
  const { store, entryId, config } = storeWithEntry();
  const report = run(store, config);
  assert.equal(report.resolved, 0);
  assert.equal(store.get(entryId)!.status, 'pending');
});

test('an entry an active promotion covers is never closed', () => {
  const { store, entryId, config } = storeWithPromotion({ autoResolve: { enabled: true, afterDays: 7 } });
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  const report = run(store, config);
  assert.equal(report.resolved, 0, 'the promotion keeps it alive');
  assert.equal(store.get(entryId)!.status, 'pending');
});

test('autoResolve is off unless the switch says otherwise', () => {
  const { store, entryId, config } = storeWithEntry({ autoResolve: { enabled: false } });
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  assert.equal(run(store, config).resolved, 0);
  assert.equal(store.get(entryId)!.status, 'pending');
});

test('ruleProblem refuses what a person would not follow', () => {
  assert.equal(ruleProblem('Read the exit code.'), undefined);
  assert.match(ruleProblem('')!, /empty/);
  assert.match(ruleProblem('x'.repeat(400))!, /above 320/);
  assert.match(ruleProblem('a\nb\nc')!, /more than two lines/);
  assert.match(ruleProblem('Consider reading the exit code.')!, /hedges/);
  assert.match(ruleProblem('- Try to read the exit code.')!, /hedges/);
});

test('ruleLine folds a rule into one line and does not strand a space before a comma', () => {
  assert.equal(ruleLine('  Read the exit code.  '), 'Read the exit code.');
  assert.equal(ruleLine('- Read the exit code.'), 'Read the exit code.');
  assert.equal(ruleLine('Read the exit code \u2014 always.'), 'Read the exit code, always.');
  assert.equal(ruleLine('Read the exit code\u2014always.'), 'Read the exit code, always.');
  assert.equal(ruleLine('First line.\nSecond line.'), 'First line.; Second line.');
});

test('rulePresent ignores provenance but not a rule that ends in parentheses', () => {
  const text = '# T\n\n- Read the exit code. (LRN-20260101-001, seen 3x since 2026-01-01)\n';
  assert.equal(rulePresent(text, 'Read the exit code.'), true);
  assert.equal(rulePresent(text, 'read the exit code'), true);
  assert.equal(rulePresent(text, 'Write the exit code.'), false);
  assert.equal(rulePresent('', 'Read the exit code.'), false);
  // A rule is allowed to end in its own parenthesis: that is instruction, not
  // provenance, so a different one must not be taken for a duplicate.
  assert.equal(rulePresent('- Ship the shipped spec (not the draft).\n', 'Ship the shipped spec (not the draft).'), true);
  assert.equal(rulePresent('- Ship the shipped spec (not the draft).\n', 'Ship the shipped spec.'), false);
});

test('agentsSnippet carries the provenance a review needs', () => {
  const snippet = agentsSnippet({ id: 'LRN-20260101-001', fields: { count: 3, first: '2026-01-01' } }, 'Read the exit code.');
  assert.equal(snippet, '- Read the exit code. (LRN-20260101-001, seen 3x since 2026-01-01)');
});
