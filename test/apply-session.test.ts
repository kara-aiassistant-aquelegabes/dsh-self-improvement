import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { apply } from '../dist/index.js';
import { openStore } from '../dist/store.js';
import { resetLiveConfig } from '../dist/live.js';
import { Config } from '../dist/config.js';
import type { PluginContext } from '../dist/types.js';
import { fakeContext, mount } from './apply-harness.ts';
import type { SteeredMessage } from './apply-harness.ts';

test('a correction steers once, and the session budget then stops it', () => {
  const { emit } = mount();
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's1' }, steer: (input: SteeredMessage) => steered.push(input) };
  emit('session/event', { id: 's1' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'Não é isso, olha o exit code.' }] } });
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  assert.match(steered[0]!.content[0]!.text, /Learning signal/);
  emit('agent/turn-stopping', { agent, turn: 2 });
  assert.equal(steered.length, 1, 'maxPerSession must hold');
});

test('the steer payload is a message object the inbox log can store', () => {
  const { emit } = mount();
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's5' }, steer: (input: SteeredMessage) => steered.push(input) };
  emit('session/event', { id: 's5' }, { type: 'tool/call', data: { callId: 'c1', name: 'bash' } });
  emit('session/event', { id: 's5' }, { type: 'tool/result', data: { message: { callId: 'c1', isError: true, content: [] } } });
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  const message = steered[0]!;
  assert.equal(typeof message, 'object', 'a bare string corrupts the session log');
  for (const key of ['id', 'role', 'content', 'source']) assert.ok(key in message, `message requires ${key}`);
  assert.equal(message.role, 'user');
  assert.equal(typeof message.id, 'string');
  assert.ok(Array.isArray(message.content));
  assert.equal(typeof message.source.kind, 'string');
  assert.ok(message.source.kind.length > 0);
});

test('logging the entry cancels the nudge', () => {
  const { emit } = mount({ capture: { enabled: true, nudge: true, maxPerTurn: 2, maxPerSession: 5, cooldownTurns: 1 } });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's2' }, steer: (input: SteeredMessage) => steered.push(input) };
  emit('session/event', { id: 's2' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'that is wrong' }] } });
  emit('session/event', { id: 's2' }, { type: 'tool/call', data: { callId: 'c1', name: 'learning_log' } });
  emit('agent/turn-stopping', { agent, turn: 3 });
  assert.equal(steered.length, 0);
});

test('a tool failure is a signal unless the tool is ignored', () => {
  const { emit } = mount({ capture: { enabled: true, nudge: true, maxPerTurn: 1, maxPerSession: 5, cooldownTurns: 1, ignoreTools: ['read'] } });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's3' }, steer: (input: SteeredMessage) => steered.push(input) };
  emit('session/event', { id: 's3' }, { type: 'tool/call', data: { callId: 'c1', name: 'read' } });
  emit('session/event', { id: 's3' }, { type: 'tool/result', data: { message: { callId: 'c1', isError: true, content: [] } } });
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0, 'an ignored tool must not nudge');
  emit('session/event', { id: 's3' }, { type: 'tool/call', data: { callId: 'c2', name: 'bash' } });
  emit('session/event', { id: 's3' }, { type: 'tool/result', data: { message: { callId: 'c2', isError: true, content: [] } } });
  emit('agent/turn-stopping', { agent, turn: 2 });
  assert.equal(steered.length, 1);
});

test('the nudge can be turned off and detection still works', () => {
  const { emit } = mount({ capture: { enabled: true, nudge: false } });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's4' }, steer: (input: SteeredMessage) => steered.push(input) };
  emit('session/event', { id: 's4' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'está errado' }] } });
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0);
});

test('a configuration parsed from the schema is unwrapped before use', () => {
  // The live settings form means the schema fields are volatile, so `apply`
  // receives references instead of plain values. A reference is truthy and NaN
  // as a number, so the nudge budget is what proves the unwrapping happened.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-'));
  const fake = fakeContext();
  resetLiveConfig();
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(
    fake.ctx as unknown as PluginContext,
    Config({
      dataDir: dir,
      exposeSkill: false,
      ruleset: { enabled: false },
      capture: { enabled: true, nudge: true, maxPerTurn: 1, maxPerSession: 1, cooldownTurns: 1 },
    }),
  );
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's7' }, steer: (input: SteeredMessage) => steered.push(input) };
  fake.emit('session/event', { id: 's7' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'Não é isso.' }] } });
  fake.emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  fake.emit('session/event', { id: 's7' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'está errado de novo' }] } });
  fake.emit('agent/turn-stopping', { agent, turn: 2 });
  assert.equal(steered.length, 1, 'maxPerSession must be read as a number, not as a reference');
});

test('a preset on the skip list never gets the nudge, another preset still does', () => {
  // A chat channel is the case: the reminder would cost a delivery on another
  // surface and buy nothing. The signal keeps being captured, the reminder stops.
  const { emit } = mount({
    capture: { enabled: true, nudge: true, maxPerTurn: 1, maxPerSession: 5, cooldownTurns: 0, skipPresets: ['chat-primary'] },
  });
  const steered: SteeredMessage[] = [];
  const chatAgent = {
    session: { id: 'chat-1', header: { agentPreset: 'chat-primary' } },
    steer: (input: SteeredMessage) => steered.push(input),
  };
  emit('session/event', { id: 'chat-1' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'Não é isso.' }] } });
  emit('agent/turn-stopping', { agent: chatAgent, turn: 1 });
  assert.deepEqual(steered, [], 'the chat channel must not carry the reminder');

  const webAgent = {
    session: { id: 'web-1', header: { agentPreset: 'desk-primary' } },
    steer: (input: SteeredMessage) => (steered as SteeredMessage[]).push(input),
  };
  emit('session/event', { id: 'web-1' }, { type: 'user/message', data: { content: [{ type: 'text', text: 'Não é isso.' }] } });
  emit('agent/turn-stopping', { agent: webAgent, turn: 1 });
  assert.equal(steered.length, 1, 'a session outside the list keeps the nudge');
});


test('an AGENTS.md update is not a correction signal', () => {
  const { emit } = mount();
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's-instructions' }, steer: (input: SteeredMessage) => steered.push(input) };
  emit('session/event', { id: 's-instructions' }, {
    type: 'user/message',
    data: {
      content: [{ type: 'text', text: 'Não dá para compilar código C neste container.' }],
      source: { kind: 'agent-instructions', form: 'instructions' },
    },
  });
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0, 'an instruction reload must not look like a correction');
});

test('the same failure must repeat before it nudges, and it nudges once', () => {
  const { emit } = mount({
    capture: { enabled: true, nudge: true, maxPerTurn: 1, maxPerSession: 5, cooldownTurns: 0, repeatThreshold: 2 },
  });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's-repeat' }, steer: (input: SteeredMessage) => steered.push(input) };
  for (const callId of ['c1', 'c2']) {
    emit('session/event', { id: 's-repeat' }, { type: 'tool/call', data: { callId, name: 'bash' } });
    emit('session/event', { id: 's-repeat' }, {
      type: 'tool/result',
      data: { message: { callId, isError: true, content: [{ type: 'text', text: 'command not found: pnpm' }] } },
    });
  }
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  assert.match(steered[0]!.content[0]!.text, /same failure repeated/);
  assert.match(steered[0]!.content[0]!.text, /2x/);
  emit('session/event', { id: 's-repeat' }, { type: 'tool/call', data: { callId: 'c3', name: 'bash' } });
  emit('session/event', { id: 's-repeat' }, {
    type: 'tool/result',
    data: { message: { callId: 'c3', isError: true, content: [{ type: 'text', text: 'command not found: pnpm' }] } },
  });
  emit('agent/turn-stopping', { agent, turn: 2 });
  assert.equal(steered.length, 1, 'the same signature must not nudge again');
});


test('a rule past its review date produces one review notice per session', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-due-'));
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'due-review-test',
    summary: 'A due review test.',
    action: 'Read the exit code first.',
  }).entry;
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code first.',
    snippet: '- Read the exit code first.',
  });
  store.update(record.id, { state: 'applied', review: '2026-01-01' });
  const fake = fakeContext();
  resetLiveConfig();
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(fake.ctx as unknown as PluginContext, { dataDir: dir, exposeSkill: false, ruleset: { enabled: false } });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's-due' }, steer: (input: SteeredMessage) => steered.push(input) };
  fake.emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  assert.match(steered[0]!.content[0]!.text, /Review due/);
  fake.emit('agent/turn-stopping', { agent, turn: 2 });
  assert.equal(steered.length, 1, 'the notice is once per session');
});

test('mount reconciles checked applied promotions into an empty policy exactly once', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-ruleset-'));
  const dshHome = path.join(root, 'dsh');
  const dir = path.join(root, 'store');
  fs.mkdirSync(path.join(dshHome, 'workspace'), { recursive: true });
  const policyPath = path.join(dshHome, 'workspace', 'policy.yaml');
  fs.writeFileSync(policyPath, `${JSON.stringify({ version: 1, rules: [] }, null, 2)}\n`);
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'mount-reconcile-check',
    summary: 'A checked rule waiting for its first export.',
    details: 'Seeded before mount.',
    action: 'Read the exit code first.',
  }).entry;
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code first.',
    check: JSON.stringify({ type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' }),
    snippet: '- Read the exit code first.',
  });
  store.update(record.id, { state: 'applied' });
  const previousHome = process.env.DSH_HOME;
  process.env.DSH_HOME = dshHome;
  try {
    /** Mount the plugin once against the seeded home and store. */
    const mountOnce = (): void => {
      const fake = fakeContext();
      resetLiveConfig();
      // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
      apply(fake.ctx as unknown as PluginContext, {
        dataDir: dir,
        exposeSkill: false,
        ruleset: { enabled: true, autoExport: true, exportOnlyChecked: true },
      });
    };
    mountOnce();
    const policy = JSON.parse(fs.readFileSync(policyPath, 'utf8')) as { rules: { id: string }[] };
    assert.ok(policy.rules.some((rule) => rule.id.startsWith('si-')), 'the checked promotion must reach the empty policy on mount');
    const mtime = fs.statSync(policyPath).mtimeMs;
    const backupsAfterFirst = fs.readdirSync(path.join(dshHome, 'workspace')).filter((name) => name.includes('.bak-'));
    mountOnce();
    assert.equal(fs.statSync(policyPath).mtimeMs, mtime, 'a second mount must not rewrite an unchanged policy');
    assert.deepEqual(
      fs.readdirSync(path.join(dshHome, 'workspace')).filter((name) => name.includes('.bak-')),
      backupsAfterFirst,
      'a second mount must not add another backup',
    );
  } finally {
    if (previousHome === undefined) delete process.env.DSH_HOME;
    else process.env.DSH_HOME = previousHome;
  }
});
