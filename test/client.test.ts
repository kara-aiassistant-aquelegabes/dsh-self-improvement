import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyClient, loadClient, PRIMITIVE_NAMES } from './client-harness.ts';

// Load the built client bundle with the extra primitives its tests use.
const handle = () =>
  loadClient({
    primitiveNames: [...PRIMITIVE_NAMES, 'Tooltip', 'IconSettingsOutlineRegular'],
  });

test('the built client registers under the package id with react and primitives external', () => {
  const client = handle();
  assert.equal(client.registration.id, 'dsh-self-improvement');
  assert.deepEqual(client.module.inject, ['slots', 'locale']);
  assert.ok(client.requested.includes('react'));
  assert.ok(client.requested.includes('@deepseek-ai/dsh-client-ui-primitives/client'));
});

test('apply registers the dictionaries and the three slots under the expected keys', () => {
  const applied = applyClient(handle().module);
  assert.deepEqual(Object.keys(applied.dictionaries[0]?.dicts ?? {}), ['en', 'pt', 'es', 'zh']);
  assert.equal(applied.dictionaries[0]?.ns, 'self-improvement');
  const bySlot = new Map(applied.registrations.map((registration) => [registration.options.name, registration]));
  // Read the registration options recorded under one slot name.
  const opts = (name: string): { id?: string; key?: string } =>
    (bySlot.get(name)?.options ?? {}) as { id?: string; key?: string };
  assert.equal(opts('sidebar.panellist').id, 'self-improvement');
  assert.equal(opts('plugins.bundle.config').key, 'dsh-self-improvement');
  assert.equal(opts('main').key, 'self-improvement');
});

test('the bundle helpers export the settings form metadata', () => {
  const helpers = handle().module.helpers as { FIELDS?: unknown[]; TABS?: { value: string }[] } | undefined;
  assert.ok(Array.isArray(helpers?.FIELDS));
  assert.equal(helpers?.FIELDS?.length, 42);
  assert.deepEqual(
    (helpers?.TABS ?? []).map((tab) => tab.value),
    ['general', 'memory', 'review', 'rules'],
  );
});
