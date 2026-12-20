import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { globToRegExp, loadScopedRules, observeToolCall, parseScopedText, pathMatches, scopedPrompt } from '../dist/scoped.js';
import type { ScopedSessionState } from '../dist/scoped.js';
import type { ConfigShape } from '../dist/types.js';

/** Write the given scoped rules into a fresh temporary DSH home. */
function setup(rules: Record<string, string>) {
  const dshHome = fs.mkdtempSync(path.join(os.tmpdir(), 'scoped-home-'));
  const dir = path.join(dshHome, 'rules');
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, text] of Object.entries(rules)) fs.writeFileSync(path.join(dir, `${name}.md`), text);
  return { dshHome, dir };
}

const goRule = `---
name: go-style
description: "Wrap errors in Go."
paths: ["**/*.go", "cmd/**/*.go"]
---

# go-style

Wrap errors with %w before returning them.
`;

const plainRule = `---
name: writing
description: "Be short."
paths: ["docs/*.md"]
---

# writing

Keep the paragraph short.
`;

test('a scoped document parses its paths and body', () => {
  const parsed = parseScopedText(goRule)!;
  assert.deepEqual(parsed.meta.paths, ['**/*.go', 'cmd/**/*.go']);
  assert.equal(parsed.meta.name, 'go-style');
  assert.match(parsed.body, /Wrap errors/);
});

test('the glob matcher handles stars, double stars and basenames', () => {
  assert.equal(globToRegExp('**/*.go').test('main.go'), true);
  assert.equal(globToRegExp('**/*.go').test('a/b/main.go'), true);
  assert.equal(globToRegExp('**/*.go').test('a/b/main.md'), false);
  assert.equal(globToRegExp('src/**/*.go').test('src/main.go'), true);
  assert.equal(globToRegExp('src/**/*.go').test('src/a/b.go'), true);
  assert.equal(globToRegExp('*.go').test('a/b.go'), true);
  assert.equal(globToRegExp('?.go').test('a.go'), true);
  assert.equal(pathMatches('**/*.go', '/proj/main.go', '/proj'), true);
  assert.equal(pathMatches('**/*.go', '/other/main.go', '/proj'), false);
});

test('loadScopedRules ignores a file without paths', () => {
  const { dshHome } = setup({
    go: goRule,
    plain: plainRule,
    broken: '---\nname: broken\n---\n\nNo paths.',
  });
  const rules = loadScopedRules(dshHome);
  assert.deepEqual(rules.map((rule) => rule.id).sort(), ['go', 'plain']);
  const go = rules.find((rule) => rule.id === 'go')!;
  assert.deepEqual(go.paths, ['**/*.go', 'cmd/**/*.go']);
  assert.match(go.rule, /Wrap errors/);
});

test('a read on a matching file activates the rule once', () => {
  const { dshHome } = setup({ go: goRule, plain: plainRule });
  const state: ScopedSessionState = { scoped: new Set<string>() };
  // Return the one session state the observation test asserts against.
  const stateOf = () => state;
  const session = { id: 's1', header: { cwd: '/proj' } };
  // Build one tool-call event carrying a tool name and a file path.
  const event = (name: string, file: string) => ({
    type: 'tool/call',
    data: { name, arguments: JSON.stringify({ file_path: file }) },
  });
  assert.deepEqual(observeToolCall({ session, event: event('read', '/proj/main.go'), dshHome, stateOf }), ['go']);
  assert.deepEqual(observeToolCall({ session, event: event('write', '/proj/a/b.go'), dshHome, stateOf }), []);
  assert.deepEqual(observeToolCall({ session, event: event('bash', '/proj/main.go'), dshHome, stateOf }), []);
  assert.deepEqual(observeToolCall({ session, event: event('read', '/other/main.go'), dshHome, stateOf }), []);
  assert.deepEqual(observeToolCall({ session, event: event('read', '/proj/README.md'), dshHome, stateOf }), []);
});

test('the scoped section shows the activated rules within the budget and can be disabled', () => {
  const { dshHome } = setup({ go: goRule, plain: plainRule });
  const state: ScopedSessionState = { scoped: new Set(['go', 'plain']) };
  const context = { agent: { session: { id: 's1' } } };
  const config = { scoped: { enabled: true, maxRules: 2, maxChars: 1200 } };
  const text = scopedPrompt({ dshHome, config, context, stateOf: () => state });
  assert.match(text, /go-style/);
  assert.match(text, /writing/);
  // Partial config boundary: scopedPrompt short-circuits on enabled false before reading the other fields.
  assert.equal(scopedPrompt({ dshHome, config: { scoped: { enabled: false } } as unknown as Partial<ConfigShape>, context, stateOf: () => state }), '');
  const tight = scopedPrompt({ dshHome, config: { scoped: { enabled: true, maxRules: 1, maxChars: 1200 } }, context, stateOf: () => state });
  assert.equal(tight.includes('writing'), false);
});
