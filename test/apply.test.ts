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
import type { IncomingMessage, ServerResponse } from 'node:http';

interface SteeredMessage {
  id?: string;
  role?: string;
  content: { type?: string; text: string }[];
  source: { kind: string; form?: string; summary?: string };
  [key: string]: unknown;
}

interface FakeTool {
  name: string;
  description: string;
  [key: string]: unknown;
}

interface RouteOptions {
  kind: 'exact' | 'prefix';
  path: string;
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
}

interface FakeSkill {
  name: string;
  [key: string]: unknown;
}

interface FakeSkillProvider {
  list(): Promise<FakeSkill[]>;
  get(): Promise<{ content: string }>;
}

interface SettingsEntry {
  ns: string;
  schema?: unknown;
  revision?: number;
  autoGenerate?: boolean;
  value?: Record<string, unknown>;
}

interface FakeSettings {
  describe(): SettingsEntry[];
  update?(ns: string, patch: Record<string, unknown>, revision: number): Promise<void>;
}

type Handler = (...args: unknown[]) => unknown;

interface FakeContext {
  logger: () => { info(): void; warn(): void; error(): void };
  get(key: string): unknown;
  settings: FakeSettings | undefined;
  on(name: string, fn: Handler): () => void;
  effect(fn: () => unknown): void;
  webServer: { register(options: RouteOptions): () => void };
  tools: { register(tool: FakeTool): () => void };
  skills: {
    registerProvider(
      create: (options: { signal: AbortSignal; invalidate(): void }) => FakeSkillProvider,
    ): () => void;
  };
}

interface FakeHarness {
  ctx: FakeContext;
  tools: Map<string, FakeTool>;
  effects: (() => unknown)[];
  route: () => RouteOptions;
  provider: () => FakeSkillProvider;
  emit: (name: string, ...args: unknown[]) => void;
}

function fakeContext(): FakeHarness {
  const handlers = new Map<string, Handler[]>();
  const tools = new Map<string, FakeTool>();
  const effects: (() => unknown)[] = [];
  let route: RouteOptions | undefined;
  let provider: FakeSkillProvider | undefined;
  const ctx: FakeContext = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: (key: string): unknown => {
      if (key === 'skills') return ctx.skills;
      if (key === 'settings') return ctx.settings;
      return undefined;
    },
    settings: undefined,
    on: (name: string, fn: Handler) => {
      const list = handlers.get(name) ?? [];
      list.push(fn);
      handlers.set(name, list);
      return () => {};
    },
    effect: (fn: () => unknown) => {
      effects.push(fn);
    },
    webServer: {
      register: (options: RouteOptions) => {
        route = options;
        return () => {};
      },
    },
    tools: {
      register: (tool: FakeTool) => {
        tools.set(tool.name, tool);
        return () => {};
      },
    },
    skills: {
      registerProvider: (
        create: (options: { signal: AbortSignal; invalidate(): void }) => FakeSkillProvider,
      ) => {
        provider = create({ signal: new AbortController().signal, invalidate() {} });
        return () => {};
      },
    },
  };
  const emit = (name: string, ...args: unknown[]): void => {
    for (const fn of handlers.get(name) ?? []) fn(...args);
  };
  return { ctx, tools, effects, route: () => route!, provider: () => provider!, emit };
}

function mount(overrides: Record<string, unknown> = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-'));
  const fake = fakeContext();
  resetLiveConfig();
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(fake.ctx as unknown as PluginContext, {
    dataDir: dir,
    exposeSkill: true,
    capture: { enabled: true, nudge: true, maxPerTurn: 1, maxPerSession: 1, cooldownTurns: 1 },
    ruleset: { enabled: false },
    ...overrides,
  });
  return { dir, ...fake };
}

test('apply registers the tools, the route and the skill provider', async () => {
  const { tools, route, provider, dir } = mount();
  assert.deepEqual([...tools.keys()].sort(), [
    'learning_consolidate',
    'learning_judge',
    'learning_log',
    'learning_merge',
    'learning_promote',
    'learning_search',
    'learning_update',
  ]);
  assert.equal(route().path, '/self-improvement');
  assert.equal(route().kind, 'prefix');
  const skills = await provider().list();
  assert.equal(skills.length, 1);
  assert.equal(skills[0]!.name, 'learning-loop');
  const loaded = await provider().get();
  assert.match(loaded.content, /# Learning loop/);
  assert.ok(fs.existsSync(path.join(dir, 'LEARNINGS.md')));
});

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

test('the route answers summary over a real server', async () => {
  const { route, dir } = mount();
  const http = await import('node:http');
  const server = http.createServer(route().handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('test server has no port');
    const port = address.port;
    const res = await fetch(`http://127.0.0.1:${port}/self-improvement/summary`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.stats.dir, dir);
  } finally {
    server.close();
  }
});

test('the panel can change the language, and the write goes through the settings service', async () => {
  const { route, ctx } = mount();
  const writes: { ns: string; patch: Record<string, unknown>; revision: number }[] = [];
  ctx.settings = {
    describe: () => [{ ns: 'self-improvement', schema: {}, revision: 7, value: { language: 'en' } }],
    update: async (ns, patch, revision) => {
      writes.push({ ns, patch, revision });
    },
  };
  const http = await import('node:http');
  const server = http.createServer(route().handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('test server has no port');
    const port = address.port;
    const res = await fetch(`http://127.0.0.1:${port}/self-improvement/language`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ language: 'pt-BR' }),
    });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { language: 'pt-BR' });
    assert.deepEqual(writes, [{ ns: 'self-improvement', patch: { language: 'pt-BR' }, revision: 7 }]);

    const empty = await fetch(`http://127.0.0.1:${port}/self-improvement/language`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ language: '  ' }),
    });
    assert.equal(empty.status, 400);
    assert.equal(writes.length, 1, 'an empty language must not reach the settings service');
  } finally {
    server.close();
  }
});

test('the language route refuses cleanly when there is no settings service', async () => {
  const { route, ctx } = mount();
  ctx.settings = undefined;
  const http = await import('node:http');
  const server = http.createServer(route().handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('test server has no port');
    const port = address.port;
    const res = await fetch(`http://127.0.0.1:${port}/self-improvement/language`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ language: 'pt-BR' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error.message, /settings service/);
  } finally {
    server.close();
  }
});

test('the health route reports what the settings service knows', async () => {
  const { route, ctx } = mount();
  ctx.settings = {
    describe: () => [
      { ns: 'other-plugin', schema: {}, value: {} },
      { ns: 'self-improvement', schema: {}, autoGenerate: true, revision: 3, value: { language: 'en' } },
    ],
  };
  const http = await import('node:http');
  const server = http.createServer(route().handler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('test server has no port');
    const port = address.port;
    const body = await (await fetch(`http://127.0.0.1:${port}/self-improvement/health`)).json();
    assert.equal(body.settings.available, true);
    assert.deepEqual(body.settings.namespaces, ['other-plugin', 'self-improvement']);
    assert.equal(body.settings.ours.hasSchema, true);
    assert.equal(body.settings.ours.revision, 3);
  } finally {
    server.close();
  }
});

test('a language change reaches the tool descriptions on the next turn', () => {
  const { ctx, tools, emit } = mount();
  assert.match(tools.get('learning_log')!.description, /in English\./);
  // The settings service is what a live deployment edits; the plugin reads it
  // on demand, so the test only has to hand over a new value.
  ctx.settings = { describe: () => [{ ns: 'self-improvement', value: { language: 'pt-BR' } }] };
  resetLiveConfig();
  emit('session/event', { id: 's6' }, { type: 'turn/start', data: {} });
  assert.match(tools.get('learning_log')!.description, /in Brazilian Portuguese\./);
  assert.match(tools.get('learning_update')!.description, /in Brazilian Portuguese\./);
  assert.match(tools.get('learning_promote')!.description, /in Brazilian Portuguese\./);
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
