import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { apply } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { openStore } from '../dist/store.js';
import { defaultConfig, writeJudgeConfig } from '../dist/judge/settings.js';
import type { PluginContext } from '../dist/types.js';

interface JudgeVerdict {
  verdict: string;
  confidence?: number;
  reason?: string;
  rule?: string;
  target?: string;
  [key: string]: unknown;
}

interface SteeredMessage {
  id?: string;
  role?: string;
  content: { type?: string; text: string }[];
  source: { kind: string; form?: string; summary: string };
  [key: string]: unknown;
}

interface StreamRequest {
  sessionId?: string;
  [key: string]: unknown;
}

interface FakeToolResult {
  id: string;
  judge?: { queued?: boolean; reason?: string };
  ok?: boolean;
  configProblem?: unknown;
  [key: string]: unknown;
}

interface FakeTool {
  name: string;
  execute(input: Record<string, unknown>, exec: unknown): Promise<FakeToolResult>;
  [key: string]: unknown;
}

type Handler = (...args: unknown[]) => unknown;

interface FakeContext {
  logger: () => { info(): void; warn(): void; error(): void };
  get(key: string): unknown;
  on(name: string, fn: Handler): () => void;
  effect(): void;
  webServer: { register(): () => void };
  tools: { register(tool: FakeTool): () => void };
  skills: { registerProvider(): () => void };
  llm: {
    listProviders(): { id: string; name: string }[];
    listModels(): Promise<{ provider: string; id: string; name: string }[]>;
    prepareCall(config: Record<string, unknown>): Promise<{ config: Record<string, unknown> }>;
    stream(request: StreamRequest): AsyncGenerator<unknown>;
  };
}

interface FakeHarness {
  ctx: FakeContext;
  tools: Map<string, FakeTool>;
  emit: (name: string, ...args: unknown[]) => void;
  calls: { streams: StreamRequest[] };
}

/** A fake plugin context whose LLM answers one verdict and whose calls are recorded. */
function fakeContext(verdict: JudgeVerdict, options: { text?: string } = {}): FakeHarness {
  const handlers = new Map<string, Handler[]>();
  const tools = new Map<string, FakeTool>();
  const calls: { streams: StreamRequest[] } = { streams: [] };
  const ctx: FakeContext = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: (key: string): unknown => {
      if (key === 'skills') return ctx.skills;
      if (key === 'llm') return ctx.llm;
      if (key === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'p', model: 'm' }) };
      if (key === 'credentials') return { resolve: async () => undefined };
      return undefined;
    },
    on: (name: string, fn: Handler) => {
      const list = handlers.get(name) ?? [];
      list.push(fn);
      handlers.set(name, list);
      return () => {};
    },
    effect: () => {},
    webServer: { register: () => () => {} },
    tools: {
      register: (tool: FakeTool) => {
        tools.set(tool.name, tool);
        return () => {};
      },
    },
    skills: { registerProvider: () => () => {} },
    llm: {
      listProviders: () => [{ id: 'p', name: 'Provider' }],
      listModels: async () => [{ provider: 'p', id: 'm', name: 'Model' }],
      prepareCall: async (config: Record<string, unknown>) => ({ config: { ...config } }),
      async *stream(request: StreamRequest) {
        calls.streams.push(request);
        yield { type: 'text-delta', text: options.text ?? JSON.stringify(verdict) };
        yield { type: 'finish', reason: { kind: 'stop' } };
      },
    },
  };
  // Dispatch one named event to every handler registered for it.
  const emit = (name: string, ...args: unknown[]): void => {
    for (const fn of handlers.get(name) ?? []) fn(...args);
  };
  return { ctx, tools, emit, calls };
}

interface MountOptions {
  auto?: boolean;
  text?: string;
  verdict?: JudgeVerdict;
  mode?: string;
}

/** Mount the plugin in a temporary home with auto-judge config and a stub LLM. */
function mount(options: MountOptions = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-judge-'));
  writeJudgeConfig(dir, {
    ...defaultConfig(),
    fast: { ...defaultConfig().fast, enabled: false },
    auto: { enabled: options.auto !== false, maxPerHour: 20 },
  });
  const fake = fakeContext(options.verdict ?? { verdict: 'keep', confidence: 0.9, reason: 'Real lesson.' }, { text: options.text });
  resetLiveConfig();
  // `apply` resolves the DSH home at mount, and agent mode writes an applied
  // promotion. Point both at the temporary directory so this suite can never
  // touch the developer's real AGENTS.md.
  process.env.DSH_HOME = dir;
  const agentsFile = path.join(dir, 'AGENTS.md');
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(fake.ctx as unknown as PluginContext, {
    dataDir: dir,
    exposeSkill: false,
    promotion: { agentsFile, ...(options.mode ? { mode: options.mode } : {}) },
    judge: { enabled: true, maxEntriesPerRun: 5, minConfidenceToApply: 0.7, maxOutputTokens: 400, timeoutMs: 5000, maxAgentsChars: 200 },
  });
  const store = openStore({ dir });
  return { dir, store, agentsFile, ...fake };
}

/** Poll a predicate until it holds or the timeout passes, reporting which happened. */
async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return false;
}

const logArgs = {
  type: 'correction',
  summary: 'Claimed a pass while the command exited 1.',
  details: 'The runner printed FAILED.',
  action: 'Read the exit code before claiming a pass.',
  pattern: 'verify-exit-code',
};

test('a logged entry is queued and judged without another tool call', async () => {
  const { tools, store, emit, calls } = mount();
  const steered: SteeredMessage[] = [];
  const exec = { agent: { session: { id: 's1' } } };
  const result = await tools.get('learning_log')!.execute(logArgs, exec);
  assert.equal(result.judge?.queued, true);
  assert.equal(store.get(result.id)!.judgement ?? '', '', 'the tool does not wait for the verdict');

  const judged = await waitFor(() => (store.get(result.id)!.judgement ?? '').length > 0);
  assert.equal(judged, true, 'the verdict lands in the store');
  assert.equal(store.get(result.id)!.judgement, 'keep');
  assert.equal(store.get(result.id)!.status, 'approved');
  assert.equal(calls.streams.at(-1)!.sessionId, 's1');

  emit('agent/turn-stopping', { agent: { session: { id: 's1' }, steer: (text: SteeredMessage) => steered.push(text) }, turn: 2 });
  assert.equal(steered.length, 0, 'a settled verdict says nothing to the user');
});

test('a verdict that needs a person is announced in the chat', async () => {
  const { tools, store, emit } = mount({ verdict: { verdict: 'needs-evidence', confidence: 0.4, reason: 'The action is vague.' } });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's2' }, steer: (text: SteeredMessage) => steered.push(text) };
  const result = await tools.get('learning_log')!.execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id)!.judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id)!.status, 'pending');

  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  // `agent.steer` writes its argument straight into the durable inbox log, and
  // the log reader refuses anything in `inserted` that is not a message object.
  // A bare string here makes the whole session unreadable on its next load.
  const message = steered[0]!;
  assert.equal(typeof message, 'object', 'steer must receive a message, not text');
  assert.notEqual(message, null);
  assert.equal(typeof message.id, 'string');
  assert.equal(message.role, 'user');
  assert.deepEqual(
    message.content.map((block) => block.type),
    ['text'],
  );
  const text = message.content.map((block) => block.text).join('');
  assert.match(text, new RegExp(result.id));
  assert.match(text, /needs the user/);
  assert.equal(message.source.kind, 'self-improvement');
  assert.equal(message.source.form, 'notice');
});

test('agent mode applies a promote and leaves nothing for the user', async () => {
  const { tools, store, agentsFile, emit } = mount({
    mode: 'agent',
    verdict: { verdict: 'promote', confidence: 0.9, reason: 'Real rule.', rule: 'Read the exit code before claiming a pass.', target: 'agents-global' },
  });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's5' }, steer: (text: SteeredMessage) => steered.push(text) };
  const result = await tools.get('learning_log')!.execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id)!.judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id)!.status, 'promoted');
  assert.equal(store.search({ type: 'promotion' }).entries[0]!.state, 'applied');
  assert.match(fs.readFileSync(agentsFile, 'utf8'), /Read the exit code/);
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0);
});

test('agent mode hands a case it cannot settle to the agent', async () => {
  const { tools, store, emit } = mount({
    mode: 'agent',
    verdict: { verdict: 'needs-evidence', confidence: 0.4, reason: 'The action is vague.' },
  });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's6' }, steer: (text: SteeredMessage) => steered.push(text) };
  const result = await tools.get('learning_log')!.execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id)!.judgement ?? '').length > 0);
  assert.equal(judged, true);
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  const text = steered[0]!.content.map((block) => block.text).join('');
  assert.match(text, /Decide it yourself/);
  assert.doesNotMatch(text, /needs the user/i);
  assert.match(steered[0]!.source.summary, /from the agent/);
});

test('automatic judgment off leaves the entry pending and silent', async () => {
  const { tools, store, emit } = mount({ auto: false });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's3' }, steer: (text: SteeredMessage) => steered.push(text) };
  const result = await tools.get('learning_log')!.execute(logArgs, { agent });
  assert.equal(result.judge?.queued, false);
  assert.match(result.judge?.reason ?? '', /automatic judgment is off/);

  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(store.get(result.id)!.judgement ?? '', '');
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0);
});

test('a judge failure is announced as unavailable and leaves the entry pending', async () => {
  const { tools, store, emit, dir } = mount({ text: 'not json', mode: 'agent' });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's7' }, steer: (text: SteeredMessage) => steered.push(text) };
  const result = await tools.get('learning_log')!.execute(logArgs, { agent });
  const logged = await waitFor(() => {
    const file = path.join(dir, 'judge-log.jsonl');
    if (!fs.existsSync(file)) return false;
    return fs.readFileSync(file, 'utf8').includes('"stage":"text"');
  });
  assert.equal(logged, true, 'the failed text call is in the judge log');
  assert.equal(store.get(result.id)!.status, 'pending');
  assert.equal(store.get(result.id)!.judgement ?? '', '');

  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  const text = steered[0]!.content.map((block) => block.text).join('');
  assert.match(text, new RegExp(result.id));
  assert.match(text, /was not judged because the judge failed/);
  assert.doesNotMatch(text, /Decide it yourself/);
});

test('a promote whose rule fails the bar is handed back instead of read as settled', async () => {
  // The verdict said promote, so the entry would be approved. The rule cannot
  // become a proposal, though, and an approval with no rule anywhere reads as
  // finished when nothing is written. The case has to come back to a person.
  const { tools, store, emit } = mount({
    verdict: { verdict: 'promote', confidence: 0.9, reason: 'Real rule.', rule: 'Consider reading the exit code.', target: 'agents-global' },
  });
  const steered: SteeredMessage[] = [];
  const agent = { session: { id: 's4' }, steer: (text: SteeredMessage) => steered.push(text) };
  const result = await tools.get('learning_log')!.execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id)!.judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id)!.judgement, 'promote');

  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1, 'the missing rule is announced, not swallowed');
  const text = steered[0]!.content.map((block) => block.text).join('');
  assert.match(text, new RegExp(result.id));
});

test('learning_judge forwards the calling session id to the text model', async () => {
  const { tools, calls } = mount({ auto: false });
  const agent = { session: { id: 'tool-session' } };
  const logged = await tools.get('learning_log')!.execute(logArgs, { agent });
  const result = await tools.get('learning_judge')!.execute({ ids: logged.id, force: true }, { agent });
  assert.equal(result.ok, true);
  assert.equal(result.configProblem, null);
  assert.equal(calls.streams.at(-1)!.sessionId, 'tool-session');
});
