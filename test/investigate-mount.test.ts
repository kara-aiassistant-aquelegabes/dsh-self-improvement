/**
 * Mount-level behaviour of the failure investigation.
 *
 * The module is tested on its own; this file checks the wiring: that a repeated
 * failure starts one case, that the budget and the child-session guard hold,
 * that a missing delegation service degrades to the nudge, and that the verdict
 * reaches the agent through the notice queue at the end of the turn.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { apply } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { openStore } from '../dist/store.js';
import { INVESTIGATIONS_FILE, readInvestigations } from '../dist/investigate.js';
import type { PluginContext } from '../dist/types.js';
import type { StartActivationRequest, SubagentActivationLike, SubagentResultLike } from '../dist/investigate.js';

const CWD = '/app/data/demo';

interface SteeredMessage {
  content: { type?: string; text: string }[];
  [key: string]: unknown;
}

interface FakeTool {
  name: string;
  [key: string]: unknown;
}

type Handler = (...args: unknown[]) => unknown;
type EmitFn = (name: string, ...args: unknown[]) => void;

interface JudgeVerdictLike {
  verdict?: string;
  confidence?: number;
  reason?: string;
  question?: string;
  [key: string]: unknown;
}

interface FakeLlm {
  listProviders(): { id: string; name: string }[];
  listModels(): Promise<{ provider: string; id: string; name: string }[]>;
  prepareCall(config: Record<string, unknown>): Promise<{ config: Record<string, unknown> }>;
  stream(): AsyncGenerator<unknown>;
}

interface FakeSubagents {
  specs: StartActivationRequest[];
  disposed: string[];
  startActivation(spec: StartActivationRequest): Promise<SubagentActivationLike>;
}

interface FakeServices {
  subagents: FakeSubagents | undefined;
  agents: { get(id: string): unknown } | undefined;
  llm: FakeLlm | undefined;
}

interface FakeContext {
  logger: () => { info(): void; warn(): void; error(): void };
  get(key: string): unknown;
  on(name: string, fn: Handler): () => void;
  effect(): void;
  webServer: { register(): () => void };
  tools: { register(tool: FakeTool): () => void };
}

interface FakeHarness {
  ctx: FakeContext;
  tools: Map<string, FakeTool>;
  services: FakeServices;
  emit: EmitFn;
}

/** A context with the services `apply` reads, including the optional ones. */
function fakeContext(): FakeHarness {
  const handlers = new Map<string, Handler[]>();
  const tools = new Map<string, FakeTool>();
  const services: FakeServices = { subagents: undefined, agents: undefined, llm: undefined };
  const ctx: FakeContext = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: (key: string): unknown => {
      if (key === 'subagents' || key === 'agents' || key === 'llm') return services[key];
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
  };
  const emit: EmitFn = (name: string, ...args: unknown[]): void => {
    for (const fn of handlers.get(name) ?? []) fn(...args);
  };
  return { ctx, tools, services, emit };
}

/** The judge's model service, answering one investigation verdict. */
function fakeLlm(verdict: JudgeVerdictLike): FakeLlm {
  return {
    listProviders: () => [{ id: 'p', name: 'Provider' }],
    listModels: async () => [{ provider: 'p', id: 'm', name: 'Model' }],
    prepareCall: async (config: Record<string, unknown>) => ({ config: { ...config } }),
    async *stream() {
      yield { type: 'text-delta', text: JSON.stringify(verdict) };
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
}

const finding = {
  cause: 'The workspace package is not built, so the binary is missing.',
  evidence: ['package.json declares a build script', 'dist/ does not exist'],
  fix: 'Run npm run build before the test command.',
  needs_user: false,
  question: '',
};

interface FakeSubagentsOptions {
  result?: Promise<SubagentResultLike>;
  childId?: string;
}

/**
 * A delegation service that records every activation and answers one finding.
 */
function fakeSubagents(options: FakeSubagentsOptions = {}): FakeSubagents {
  const specs: StartActivationRequest[] = [];
  const disposed: string[] = [];
  return {
    specs,
    disposed,
    startActivation: async (spec: StartActivationRequest): Promise<SubagentActivationLike> => {
      const activation: SubagentActivationLike & { name: string } = {
        childId: options.childId ?? `child-${specs.length + 1}`,
        name: `agent-${specs.length + 1}`,
        result: options.result ?? Promise.resolve({ output: [{ type: 'text', text: JSON.stringify(finding) }], stopReason: 'completed' }),
        dispose: async () => {
          disposed.push(activation.childId!);
        },
      };
      specs.push(spec);
      return activation;
    },
  };
}

interface MountOptions {
  sessionId?: string;
  verdict?: JudgeVerdictLike;
  subagents?: FakeSubagents;
  captureEnabled?: boolean;
  repeatThreshold?: number;
  ignoreTools?: string[];
  threshold?: number;
  maxPerSession?: number;
  timeoutMs?: number;
  judgeEnabled?: boolean;
}

function mount(options: MountOptions = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'investigate-mount-'));
  const fake = fakeContext();
  const sessionId = options.sessionId ?? 's1';
  const parent = { session: { id: sessionId }, steer() {} };
  fake.services.llm = fakeLlm(options.verdict ?? { verdict: 'fix_now', confidence: 0.9, reason: 'the evidence names the cause' });
  fake.services.subagents = options.subagents;
  fake.services.agents = { get: (id: string) => (id === sessionId ? parent : undefined) };
  resetLiveConfig();
  // `apply` resolves the DSH home at mount. Point it at the temporary directory
  // so this suite can never read or write the developer's real one.
  process.env.DSH_HOME = dir;
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(fake.ctx as unknown as PluginContext, {
    dataDir: dir,
    exposeSkill: false,
    ruleset: { enabled: false },
    review: { notifyDue: false },
    capture: {
      enabled: options.captureEnabled !== false,
      nudge: true,
      maxPerTurn: 1,
      maxPerSession: 5,
      cooldownTurns: 0,
      repeatThreshold: options.repeatThreshold ?? 2,
      ignoreTools: options.ignoreTools ?? [],
    },
    investigate: {
      enabled: true,
      threshold: options.threshold ?? 3,
      maxPerSession: options.maxPerSession ?? 2,
      timeoutMs: options.timeoutMs ?? 60_000,
      provider: '',
      model: '',
    },
    judge: {
      enabled: options.judgeEnabled !== false,
      maxEntriesPerRun: 5,
      minConfidenceToApply: 0.7,
      maxOutputTokens: 400,
      timeoutMs: 5000,
      maxAgentsChars: 200,
    },
  });
  return { dir, parent, sessionId, store: openStore({ dir }), ...fake };
}

/** One failed tool call, the way the session log carries it. */
function fail(
  emit: EmitFn,
  sessionId: string,
  { callId, name = 'bash', text = 'command not found: pnpm' }: { callId: string; name?: string; text?: string },
): void {
  const session = { id: sessionId, header: { cwd: CWD } };
  emit('session/event', session, { type: 'tool/call', data: { callId, name, arguments: '{"command":"pnpm test"}' } });
  emit('session/event', session, {
    type: 'tool/result',
    data: { message: { callId, isError: true, content: [{ type: 'text', text }] } },
  });
}

async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return false;
}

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
