/**
 * Mount-level behaviour of the failure investigation.
 *
 * The module is tested on its own; this file checks the wiring: that a repeated
 * failure starts one case, that the budget and the child-session guard hold,
 * that a missing delegation service degrades to the nudge, and that the verdict
 * reaches the agent through the notice queue at the end of the turn.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readInvestigations } from '../dist/investigate.js';
import { CWD, fail, fakeSubagents, finding, mount, waitFor } from './investigate-mount-harness.ts';
import type { SteeredMessage } from './investigate-mount-harness.ts';

test('the threshold starts one case per signature, and only once', async () => {
  const subagents = fakeSubagents();
  const { emit, dir } = mount({ subagents, threshold: 3 });
  emit('session/event', { id: 's1' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'run the tests please' }] } });
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId });
  assert.equal(subagents.specs.length, 0, 'two failures are below the investigation threshold');
  fail(emit, 's1', { callId: 'c3' });
  assert.equal(await waitFor(() => subagents.specs.length === 1), true, 'the third failure starts the case');

  fail(emit, 's1', { callId: 'c4' });
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(subagents.specs.length, 1, 'the same signature never starts a second case');

  const spec = subagents.specs[0]!;
  assert.equal(spec.provider, 'spawn');
  assert.equal(spec.label, 'failure-investigation');
  assert.equal(spec.delivery, 'caller');
  assert.match(spec.prompt[0]!.text, /signature: bash: command not found: pnpm/);
  assert.match(spec.prompt[0]!.text, /run the tests please/);
  assert.match(spec.prompt[0]!.text, new RegExp(CWD));

  assert.equal(await waitFor(() => readInvestigations(dir).length === 1), true, 'the case is recorded');
  const record = readInvestigations(dir)[0]!;
  assert.match(record.id as string, /^INV-\d{8}-[0-9a-f]{6}$/);
  assert.equal(record.session, 's1');
  assert.equal(record.tool, 'bash');
  assert.equal(record.signature, 'bash: command not found: pnpm');
  assert.equal(record.count, 3);
  assert.equal(record.verdict, 'fix_now');
  assert.equal(record.confidence, 0.9);
  assert.equal((record.investigation as { cause: string }).cause, finding.cause);
  assert.equal(record.reason, 'the evidence names the cause');
  assert.deepEqual(subagents.disposed, ['child-1'], 'the activation is disposed after the case');
});

test('maxPerSession bounds how many cases a session starts', async () => {
  const subagents = fakeSubagents();
  const { emit } = mount({ subagents, threshold: 2, maxPerSession: 1 });
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId });
  assert.equal(await waitFor(() => subagents.specs.length === 1), true);
  for (const callId of ['d1', 'd2']) fail(emit, 's1', { callId, name: 'glob', text: 'no such file' });
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.equal(subagents.specs.length, 1, 'the session budget is spent');
});

test('an investigation never investigates its own child session', async () => {
  const subagents = fakeSubagents();
  const { emit } = mount({ subagents, threshold: 2 });
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId });
  assert.equal(await waitFor(() => subagents.specs.length === 1), true);
  const spec = subagents.specs[0]!;
  assert.match(spec.prompt[0]!.text, /Read only/, 'the child is told to stay read-only');
  for (const callId of ['x1', 'x2', 'x3']) fail(emit, 'child-1', { callId });
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.equal(subagents.specs.length, 1, 'events from the child session are ignored');
});

test('without the subagents service the plugin keeps the nudge and says nothing else', async () => {
  const { emit } = mount({ subagents: undefined, threshold: 2 });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's1' }, steer: (message: SteeredMessage) => steered.push(message) };
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId });
  await new Promise((resolve) => setTimeout(resolve, 40));
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1, 'the repeated-failure nudge still fires');
  assert.match(steered[0]!.content[0]!.text, /same failure repeated/);
  assert.doesNotMatch(steered[0]!.content[0]!.text, /Failure investigation/);
});

test('a case that times out falls back to the repeated-failure notice', async () => {
  const subagents = fakeSubagents({ result: new Promise(() => {}) });
  const { emit, dir } = mount({ subagents, threshold: 3, timeoutMs: 40 });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's1' }, steer: (message: SteeredMessage) => steered.push(message) };
  for (const callId of ['c1', 'c2', 'c3']) fail(emit, 's1', { callId });
  assert.equal(await waitFor(() => readInvestigations(dir).length === 1), true, 'the timeout is recorded');
  const record = readInvestigations(dir)[0]!;
  assert.equal(record.verdict, null);
  assert.match(record.reason as string, /timeout/);
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  assert.match(steered[0]!.content[0]!.text, /same failure repeated/);
  assert.deepEqual(subagents.disposed, ['child-1'], 'a timed out child is still disposed');
});
