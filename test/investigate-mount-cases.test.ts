import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { INVESTIGATIONS_FILE, readInvestigations } from '../dist/investigate.js';
import { fail, fakeSubagents, finding, mount, waitFor } from './investigate-mount-harness.ts';
import type { SteeredMessage } from './investigate-mount-harness.ts';

test('a judge failure falls back to the repeated-failure notice', async () => {
  const subagents = fakeSubagents();
  const { emit, dir } = mount({ subagents, threshold: 2, verdict: { verdict: 'not-a-verdict' } });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's1' }, steer: (message: SteeredMessage) => steered.push(message) };
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId });
  assert.equal(await waitFor(() => readInvestigations(dir).length === 1), true);
  const record = readInvestigations(dir)[0]!;
  assert.equal(record.verdict, null);
  assert.match(record.reason as string, /verdict must be one of/);
  assert.equal((record.investigation as { cause: string }).cause, finding.cause, 'the finding is still recorded');
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  assert.match(steered[0]!.content[0]!.text, /same failure repeated/);
});

test('fix_now tells the agent to fix it, needs_user gives it the question to ask', async () => {
  const fixNow = mount({
    subagents: fakeSubagents(),
    threshold: 2,
    verdict: { verdict: 'fix_now', confidence: 0.9, reason: 'the cause is named' },
  });
  const fixSteered: SteeredMessage[] = [];
  const fixAgent = { session: { id: 's1' }, steer: (message: SteeredMessage) => fixSteered.push(message) };
  for (const callId of ['c1', 'c2']) fail(fixNow.emit, 's1', { callId });
  assert.equal(await waitFor(() => readInvestigations(fixNow.dir).length === 1), true);
  fixNow.emit('agent/turn-stopping', { agent: fixAgent, turn: 1 });
  assert.equal(fixSteered.length, 1);
  const fixText = fixSteered[0]!.content[0]!.text;
  assert.match(fixText, /Failure investigation/);
  assert.match(fixText, /Fix it now/);
  assert.match(fixText, /do not ask the user for permission/);
  assert.match(fixText, new RegExp(finding.cause.slice(0, 30)));

  const needsUser = mount({
    subagents: fakeSubagents({
      childId: 'child-b',
    }),
    threshold: 2,
    verdict: { verdict: 'needs_user', confidence: 0.8, reason: 'needs a decision', question: 'Should the build run before every test?' },
  });
  const askSteered: SteeredMessage[] = [];
  const askAgent = { session: { id: 's1' }, steer: (message: SteeredMessage) => askSteered.push(message) };
  for (const callId of ['c1', 'c2']) fail(needsUser.emit, 's1', { callId });
  assert.equal(await waitFor(() => readInvestigations(needsUser.dir).length === 1), true);
  needsUser.emit('agent/turn-stopping', { agent: askAgent, turn: 1 });
  assert.equal(askSteered.length, 1);
  const askText = askSteered[0]!.content[0]!.text;
  assert.match(askText, /Failure investigation/);
  assert.match(askText, /Should the build run before every test\?/);
  assert.match(askText, /Ask them now/);
  assert.doesNotMatch(askText, /Fix it now/);
  assert.notEqual(fixText, askText, 'the two verdicts produce different notices');
});

test('ignore records the case and says nothing in the chat', async () => {
  const { emit, dir } = mount({
    subagents: fakeSubagents(),
    threshold: 2,
    verdict: { verdict: 'ignore', confidence: 0.7, reason: 'environmental, not worth a change' },
  });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's1' }, steer: (message: SteeredMessage) => steered.push(message) };
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId });
  assert.equal(await waitFor(() => readInvestigations(dir).length === 1), true);
  assert.equal(readInvestigations(dir)[0]!.verdict, 'ignore');
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1, 'the capture nudge is the only message');
  assert.doesNotMatch(steered[0]!.content[0]!.text, /Failure investigation/);
});

test('capture off stops the investigation, and so does a tool on the ignore list', async () => {
  const off = mount({ subagents: fakeSubagents(), threshold: 2, captureEnabled: false });
  for (const callId of ['c1', 'c2', 'c3']) fail(off.emit, 's1', { callId });
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(off.services.subagents!.specs.length, 0);

  const ignored = mount({ subagents: fakeSubagents(), threshold: 2, ignoreTools: ['bash'] });
  for (const callId of ['c1', 'c2', 'c3']) fail(ignored.emit, 's1', { callId });
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(ignored.services.subagents!.specs.length, 0);
});

test('a long failure text is not written past the record contract', async () => {
  const subagents = fakeSubagents();
  const { emit, dir } = mount({ subagents, threshold: 2 });
  const longText = `command not found: pnpm\n${'line\n'.repeat(400)}`;
  for (const callId of ['c1', 'c2']) fail(emit, 's1', { callId, text: longText });
  assert.equal(await waitFor(() => readInvestigations(dir).length === 1), true);
  const record = readInvestigations(dir)[0]!;
  const file = path.join(dir, INVESTIGATIONS_FILE);
  assert.equal(fs.existsSync(file), true);
  assert.equal(typeof record.reason, 'string');
  assert.equal((record.signature as string).length <= 125, true, 'the signature stays a short line');
});
