import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyClient, loadClient, PRIMITIVE_NAMES } from './client-harness.ts';
import { suggestionOf } from '../src/client/logic.ts';

// Load the built client bundle with the extra primitives its tests use.
const handle = () =>
  loadClient({
    primitiveNames: [
      ...PRIMITIVE_NAMES,
      'Tooltip',
      'IconRefreshOutlineRegular',
      'IconSettingsOutlineRegular',
      'IconClockOutlineRegular',
    ],
  });

test('the built client registers under the package id with react and primitives external', () => {
  const client = handle();
  assert.equal(client.registration.id, 'dsh-self-improvement');
  assert.deepEqual(client.module.inject, ['slots', 'locale']);
  assert.ok(client.requested.includes('react'));
  assert.ok(client.requested.includes('@deepseek-ai/dsh-client-ui-primitives/client'));
});

test('apply registers the dictionaries and the slots under the expected keys', () => {
  const applied = applyClient(handle().module);
  assert.deepEqual(Object.keys(applied.dictionaries[0]?.dicts ?? {}), ['en', 'pt', 'es', 'zh']);
  assert.equal(applied.dictionaries[0]?.ns, 'self-improvement');
  const bySlot = new Map(applied.registrations.map((registration) => [registration.options.name, registration]));
  // Read the registration options recorded under one slot name.
  const opts = (name: string): { id?: string; key?: string; order?: number } =>
    (bySlot.get(name)?.options ?? {}) as { id?: string; key?: string; order?: number };
  assert.equal(opts('sidebar.panellist').id, 'self-improvement');
  assert.equal(opts('plugins.bundle.config').key, 'dsh-self-improvement');
  assert.equal(opts('main').key, 'self-improvement');
  assert.equal(opts('conversation.composer.dock').id, 'journal-timer');
  assert.equal(opts('conversation.composer.dock').order, 2);
});

test('the bundle helpers export the settings form metadata', () => {
  const helpers = handle().module.helpers as { FIELDS?: unknown[]; TABS?: { value: string }[] } | undefined;
  assert.ok(Array.isArray(helpers?.FIELDS));
  assert.equal(helpers?.FIELDS?.length, 46);
  assert.deepEqual(
    (helpers?.TABS ?? []).map((tab) => tab.value),
    ['general', 'memory', 'journal', 'review', 'rules'],
  );
});

test('suggestionOf turns a parse bind into a saveable suggestion with type, explanation and origin', () => {
  const suggestion = suggestionOf({
    ok: true,
    value: {
      classification: 'process',
      bind: { type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' },
      explain: 'Checks git commands.',
      by: 'llm',
    },
  });
  assert.equal(suggestion.kind, 'bind');
  if (suggestion.kind === 'bind') {
    assert.equal(suggestion.type, 'regex');
    assert.equal(suggestion.explanation, 'Checks git commands.');
    assert.equal(suggestion.origin, 'llm');
  }
});

test('suggestionOf keeps a semantic parse result without a check', () => {
  const suggestion = suggestionOf({
    ok: true,
    value: {
      classification: 'semantic',
      bind: null,
      explain: 'This needs judgment.',
      question: 'Which cases count?',
      by: 'heuristic',
      alternatives: [{ type: 'regex', bind: { type: 'regex', pattern: 'x' }, say: 'Check the text.', why: 'It is observable.' }],
    },
  });
  assert.equal(suggestion.kind, 'semantic');
});

test('suggestionOf reports a failed parse envelope as an error suggestion', () => {
  const suggestion = suggestionOf({ ok: false, error: { code: 'dsh-ruleset/parse-failed', message: 'boom' } });
  assert.deepEqual(suggestion, { kind: 'error', message: 'boom' });
});
