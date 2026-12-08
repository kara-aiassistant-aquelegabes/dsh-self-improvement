/**
 * Automatic application and closing: the opt-in half of the promotion loop.
 *
 * Every test here starts from the documented default (`autoApply: false`) unless
 * it turns the feature on, because "the feature is off and nothing happened" is
 * the property a person reading the design doc cares about most.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../lib/store.js';
import { agentsSnippet, ruleLine, rulePresent, ruleProblem } from '../lib/rules.js';

/** @returns {string} */
function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'auto-apply-'));
}

const lesson = {
  type: 'correction',
  summary: 'I claimed the tests passed without reading the exit code.',
  details: 'The command printed FAIL and exited 1.',
  action: 'Read the exit code before claiming anything passed.',
  pattern: 'verify-exit-code',
};

/** Replace the prose of one section in a store file, then reopen it. */
function rewriteSection(store, file, heading, body) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const pattern = new RegExp(`(### ${heading}\\n)[\\s\\S]*?(?=\\n### |\\n<!-- end)`);
  fs.writeFileSync(target, text.replace(pattern, `$1${body}\n`), 'utf8');
  store.refresh();
}

/** Replace every occurrence of a `- Field: value` line in a store file. */
function rewriteField(store, file, field, value, all = false) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const flags = all ? 'gm' : 'm';
  fs.writeFileSync(target, text.replace(new RegExp(`^- ${field}: .*$`, flags), `- ${field}: ${value}`), 'utf8');
  store.refresh();
}

/**
 * A store holding one entry that already crossed the default threshold, with the
 * promotion the store itself created for it.
 *
 * @param {object} options
 * @returns {{store: object, dir: string, agents: string, entryId: string, promoId: string}}
 */
function storeWithPromotion(options = {}) {
  const dir = tempDir();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# Sobre o usuário\n\n- Um fato que já estava aqui.\n', 'utf8');
  const store = openStore({
    dir,
    promotion: { agentsFile: agents, ...(options.promotion ?? {}) },
    ...(options.autoResolve ? { autoResolve: options.autoResolve } : {}),
  });
  store.ensure();
  const first = store.log(lesson).entry;
  rewriteField(store, 'LEARNINGS.md', 'Count', '3');
  rewriteField(store, 'LEARNINGS.md', 'Tasks', '3');
  rewriteField(store, 'LEARNINGS.md', 'First', '2026-11-01');
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-11-20');
  const promo = store.createPromotion(first.id);
  assert.ok(promo !== undefined, 'the fixture reached the promotion threshold');
  return { store, dir, agents, entryId: first.id, promoId: promo.id };
}

test('automatic application is off by default and writes nothing', () => {
  const { store, agents } = storeWithPromotion();
  const before = fs.readFileSync(agents, 'utf8');
  const report = store.sweep();
  assert.equal(report.path, '');
  assert.equal(report.applied, 0);
  assert.equal(fs.readFileSync(agents, 'utf8'), before);
});

test('an enabled sweep writes the rule once and marks both records', () => {
  const { store, agents, entryId, promoId } = storeWithPromotion({ promotion: { autoApply: true } });
  const report = store.sweep();
  assert.equal(report.applied, 1, 'exactly one promotion is applied');
  const text = fs.readFileSync(agents, 'utf8');
  assert.match(text, /Read the exit code before claiming anything passed\./);
  assert.match(text, /\(LRN-\d{8}-\d{3}, seen 3x since 2026-11-01\)/);
  assert.match(text, /Um fato que já estava aqui/, 'the earlier content survives');
  assert.equal(store.get(entryId).status, 'promoted');
  assert.equal(store.get(promoId).state, 'applied');
  assert.equal(store.get(promoId).review.length > 0, true);
});

test('a second sweep does not write the same rule again', () => {
  const { store, agents } = storeWithPromotion({ promotion: { autoApply: true } });
  store.sweep();
  const after = fs.readFileSync(agents, 'utf8');
  const report = store.sweep();
  assert.equal(report.applied + report.skipped, 0, 'nothing is pending the second time');
  assert.equal(fs.readFileSync(agents, 'utf8'), after);
});

test('a rule already in the file is recorded without a second write', () => {
  const { store, agents, promoId } = storeWithPromotion({ promotion: { autoApply: true } });
  fs.writeFileSync(agents, '# Sobre o usuário\n\n- Read the exit code before claiming anything passed. (LRN-20260101-001, seen 9x)\n', 'utf8');
  const report = store.sweep();
  assert.equal(report.applied, 0);
  assert.equal(report.skipped, 1);
  assert.equal(fs.readFileSync(agents, 'utf8').match(/Read the exit code/g).length, 1, 'the line is not duplicated');
  assert.equal(store.get(promoId).state, 'applied');
});

test('a rule above the quality bar is refused instead of applied', () => {
  const { store, agents, entryId, promoId } = storeWithPromotion({ promotion: { autoApply: true } });
  rewriteSection(store, 'LEARNINGS.md', 'Action', 'Consider reading the exit code.');
  const before = fs.readFileSync(agents, 'utf8');
  const report = store.sweep();
  assert.equal(report.applied, 0);
  assert.equal(report.refused, 1);
  assert.equal(fs.readFileSync(agents, 'utf8'), before, 'the file is untouched');
  assert.equal(store.get(entryId).status, 'pending', 'the entry is not marked promoted');
  assert.equal(store.get(promoId).state, 'rejected');
});

test('a skill promotion is never applied automatically', () => {
  const { store, agents, promoId } = storeWithPromotion({ promotion: { autoApply: true } });
  rewriteField(store, 'PROMOTIONS.md', 'target', 'skill');
  const before = fs.readFileSync(agents, 'utf8');
  const report = store.sweep();
  assert.equal(report.applied, 0);
  assert.equal(fs.readFileSync(agents, 'utf8'), before);
  assert.equal(store.get(promoId).state, 'pending', 'a skill promotion stays for a person');
});

test('maxPerRun bounds how much one sweep applies', () => {
  const { store, agents } = storeWithPromotion({ promotion: { autoApply: true, maxPerRun: 1 } });
  const second = store.log({ ...lesson, pattern: 'second-rule', summary: 'A second lesson that also crossed the line.' }).entry;
  rewriteField(store, 'LEARNINGS.md', 'Count', '3', true);
  rewriteField(store, 'LEARNINGS.md', 'Tasks', '3', true);
  store.createPromotion(second.id);
  store.sweep();
  assert.equal(fs.readFileSync(agents, 'utf8').match(/^- /gm).length, 2, 'one new rule next to the pre-existing fact');
  const promotions = store.search({ type: 'promotion', limit: 50 }).entries;
  assert.equal(promotions.filter((row) => store.get(row.id).state === 'applied').length, 1, 'only one of the two is applied');
});

test('an aged single-sighting entry is closed when autoResolve is on', () => {
  const dir = tempDir();
  const store = openStore({
    dir,
    autoResolve: { enabled: true, afterDays: 7 },
    promotion: { agentsFile: path.join(dir, 'AGENTS.md') },
  });
  store.ensure();
  const { entry: logged } = store.log(lesson);
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  const report = store.sweep();
  assert.equal(report.resolved, 1);
  assert.equal(store.get(logged.id).status, 'resolved');
  assert.match(store.get(logged.id).resolution, /without a repeat/);
});

test('a fresh single-sighting entry is not closed', () => {
  const dir = tempDir();
  const store = openStore({
    dir,
    autoResolve: { enabled: true, afterDays: 7 },
    promotion: { agentsFile: path.join(dir, 'AGENTS.md') },
  });
  store.ensure();
  const { entry: logged } = store.log(lesson);
  const report = store.sweep();
  assert.equal(report.resolved, 0);
  assert.equal(store.get(logged.id).status, 'pending');
});

test('an entry an active promotion covers is never closed', () => {
  const dir = tempDir();
  const store = openStore({
    dir,
    autoResolve: { enabled: true, afterDays: 7 },
    promotion: { agentsFile: path.join(dir, 'AGENTS.md') },
  });
  store.ensure();
  const { entry: logged } = store.log(lesson);
  store.createPromotion(logged.id);
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  const report = store.sweep();
  assert.equal(report.resolved, 0, 'the promotion keeps it alive');
  assert.equal(store.get(logged.id).status, 'pending');
});

test('ruleProblem refuses what a person would not follow', () => {
  assert.equal(ruleProblem('Read the exit code.'), undefined);
  assert.match(ruleProblem(''), /empty/);
  assert.match(ruleProblem('x'.repeat(400)), /above 320/);
  assert.match(ruleProblem('a\nb\nc'), /more than two lines/);
  assert.match(ruleProblem('Consider reading the exit code.'), /hedges/);
  assert.match(ruleProblem('- Try to read the exit code.'), /hedges/);
});

test('ruleLine folds a rule into the one line the file holds', () => {
  assert.equal(ruleLine('  Read the exit code.  '), 'Read the exit code.');
  assert.equal(ruleLine('- Read the exit code.'), 'Read the exit code.');
  assert.equal(ruleLine('Read the exit code \u2014 always.'), 'Read the exit code , always.');
  assert.equal(ruleLine('First line.\nSecond line.'), 'First line.; Second line.');
});

test('rulePresent matches a bullet while ignoring its provenance', () => {
  const text = '# T\n\n- Read the exit code. (LRN-20260101-001, seen 3x since 2026-01-01)\n';
  assert.equal(rulePresent(text, 'Read the exit code.'), true);
  assert.equal(rulePresent(text, 'read the exit code'), true);
  assert.equal(rulePresent(text, 'Write the exit code.'), false);
  assert.equal(rulePresent('', 'Read the exit code.'), false);
});

test('agentsSnippet carries the provenance a review needs', () => {
  const snippet = agentsSnippet({ id: 'LRN-20260101-001', fields: { count: 3, first: '2026-01-01' } }, 'Read the exit code.');
  assert.equal(snippet, '- Read the exit code. (LRN-20260101-001, seen 3x since 2026-01-01)');
});
