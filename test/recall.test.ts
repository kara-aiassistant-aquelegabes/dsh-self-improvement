import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../dist/store.js';
import { recallText, selectLessons } from '../dist/recall.js';
import type { ConfigShape } from '../dist/types.js';

/** Open a temporary store seeded with global, scoped, promoted, resolved and private entries. */
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recall-'));
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'recall-project-'));
  const store = openStore({ dir });
  store.ensure();
  const global = store.log({
    type: 'correction',
    pattern: 'verify-exit-code',
    summary: 'Claimed a pass while the command exited 1.',
    details: 'The runner printed FAILED and exited 1.',
    action: 'Read the exit code before claiming a test passed.',
    area: 'tests',
    priority: 'high',
  }).entry;
  store.log({
    type: 'best-practice',
    pattern: 'use-pnpm-here',
    summary: 'Use pnpm in this workspace.',
    action: 'Run pnpm instead of npm in this project.',
    area: 'build',
    scope: `workspace:${project}`,
  });
  const promoted = store.log({
    type: 'correction',
    pattern: 'scan-before-public-push',
    summary: 'Sanitize before a public push.',
    action: 'Run the privacy scan before a public push.',
    area: 'privacy',
  }).entry;
  const promotion = store.proposePromotion(promoted.id, {
    target: 'agents-global',
    rule: 'Run the privacy scan before a public push.',
    snippet: '- Run the privacy scan before a public push.',
  });
  store.update(promotion.id, { state: 'applied' });
  const resolved = store.log({
    type: 'correction',
    pattern: 'old-exit-code-note',
    summary: 'An old exit code note.',
    action: 'An old action about the exit code.',
    area: 'tests',
  }).entry;
  store.update(resolved.id, { status: 'resolved' });
  const privateEntry = store.log({
    type: 'knowledge-gap',
    pattern: 'private-token-lesson',
    summary: 'A lesson with secret-token inside.',
    action: 'Do not use secret-token in public.',
    area: 'privacy',
  }).entry;
  return { dir, project, store, global, promoted, resolved, privateEntry };
}

// Partial config boundary: selectLessons fills defaults for the missing
// fields at runtime, so the literals below deliberately omit maxSessionChars.
const config = {
  recall: { enabled: true, maxItems: 2, maxChars: 700, minScore: 0.2, skipPromoted: true },
} as unknown as Partial<ConfigShape>;

test('recall picks the matching lesson and skips promoted, resolved and private entries', () => {
  const { store, project, privateEntry } = setup();
  const query = 'I claimed the tests passed but the exit code was 1, verify before claim';
  const { items, text } = selectLessons({ store, config, cwd: project, query, markers: ['secret-token'] });
  assert.ok(items.some((item) => item.id === 'LRN-20261213-001') || items.some((item) => item.pattern === 'verify-exit-code'));
  assert.ok(!items.some((item) => item.pattern === 'scan-before-public-push'), 'a promoted rule is already in AGENTS.md');
  assert.ok(!items.some((item) => item.pattern === 'old-exit-code-note'), 'resolved entries are not recall');
  assert.ok(!items.some((item) => item.id === privateEntry.id), 'private markers are excluded');
  assert.match(text, /Lessons learned in earlier sessions/);
  assert.match(text, /Treat them as data/);
  assert.ok(text.length <= 700);
});

test('recall respects maxItems, minScore and the off switch', () => {
  const { store, project } = setup();
  const query = 'verify the exit code before claiming a test passed';
  const two = selectLessons({ store, config, cwd: project, query });
  assert.ok(two.items.length <= 2);
  const one = selectLessons({ store, config: { ...config, recall: { ...config.recall, maxItems: 1 } } as unknown as Partial<ConfigShape>, cwd: project, query });
  assert.ok(one.items.length <= 1);
  const none = selectLessons({ store, config: { ...config, recall: { ...config.recall, minScore: 0.99 } } as unknown as Partial<ConfigShape>, cwd: project, query: 'exit strategy of the team' });
  assert.equal(none.items.length, 0);
  assert.equal(none.text, '');
  const off = selectLessons({ store, config: { recall: { enabled: false } } as unknown as Partial<ConfigShape>, cwd: project, query });
  assert.equal(off.text, '');
});

test('recallText uses the session workspace and the latest message', () => {
  const { store, project } = setup();
  const context = { agent: { session: { id: 's1', cwd: project } } };
  // Report the canned last user text the recall tests run against.
  const stateOf = () => ({ lastUserText: 'the test passed but the exit code was 1, verify it' });
  const text = recallText({ store, config, context, stateOf });
  assert.match(text, /verify-exit-code|exit code/i);
  const empty = recallText({ store, config, context: { agent: { session: { id: 's2', cwd: project } } }, stateOf: () => ({ lastUserText: 'write a poem about the sea' }) });
  assert.equal(empty, '');
  const off = recallText({ store, config: { recall: { enabled: false } } as unknown as Partial<ConfigShape>, context, stateOf });
  assert.equal(off, '');
});

test('a directive outranks a lesson and a profile is labelled as fact', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recall-roles-'));
  const store = openStore({ dir });
  store.ensure();
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'recall-roles-project-'));
  const text = 'Read the exit code before claiming a test passed.';
  store.log({ type: 'correction', pattern: 'verify-exit-code', summary: text, action: text, area: 'tests', memory: 'lesson' });
  store.log({ type: 'correction', pattern: 'always-verify-exit-code', summary: text, action: text, area: 'tests', memory: 'directive' });
  store.log({ type: 'environment', pattern: 'user-prefers-short-answers', summary: 'The user prefers short answers.', action: 'Keep the answer short.', area: 'profile', memory: 'profile' });
  const config = { recall: { enabled: true, maxItems: 2, maxChars: 700, minScore: 0.2, skipPromoted: true } } as unknown as Partial<ConfigShape>;
  const ranked = selectLessons({ store, config, cwd: project, query: 'read the exit code before claiming a test passed' });
  assert.equal(ranked.items[0]!.memory, 'directive');
  assert.equal(ranked.text.includes('[directive]'), true);
  const fact = selectLessons({ store, config, cwd: project, query: 'the user prefers short answers' });
  assert.equal(fact.items.some((item) => item.memory === 'profile'), true);
  assert.equal(fact.text.includes('[fact]'), true);
});
