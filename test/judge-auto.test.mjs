import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { apply } from '../lib/index.js';
import { resetLiveConfig } from '../lib/live.js';
import { openStore } from '../lib/store.js';
import { defaultConfig, writeJudgeConfig } from '../lib/judge/config.js';

function fakeContext(verdict) {
  const handlers = new Map();
  const tools = new Map();
  const ctx = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: (key) => {
      if (key === 'skills') return ctx.skills;
      if (key === 'llm') return ctx.llm;
      if (key === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'p', model: 'm' }) };
      if (key === 'credentials') return { resolve: async () => undefined };
      return undefined;
    },
    on: (name, fn) => {
      const list = handlers.get(name) ?? [];
      list.push(fn);
      handlers.set(name, list);
      return () => {};
    },
    effect: () => {},
    webServer: { register: () => () => {} },
    tools: { register: (tool) => tools.set(tool.name, tool) },
    skills: { registerProvider: () => () => {} },
    llm: {
      listProviders: () => [{ id: 'p', name: 'Provider' }],
      listModels: async () => [{ provider: 'p', id: 'm', name: 'Model' }],
      prepareCall: async (config) => ({ config: { ...config } }),
      async *stream() {
        yield { type: 'text-delta', text: JSON.stringify(verdict) };
        yield { type: 'finish', reason: { kind: 'stop' } };
      },
    },
  };
  const emit = (name, ...args) => {
    for (const fn of handlers.get(name) ?? []) fn(...args);
  };
  return { ctx, tools, emit };
}

function mount(options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-judge-'));
  writeJudgeConfig(dir, {
    ...defaultConfig(),
    fast: { ...defaultConfig().fast, enabled: false },
    auto: { enabled: options.auto !== false, maxPerHour: 20 },
  });
  const fake = fakeContext(options.verdict ?? { verdict: 'keep', confidence: 0.9, reason: 'Real lesson.' });
  resetLiveConfig();
  // `apply` resolves the DSH home at mount, and the default is to write an
  // applied promotion. Point both at the temporary directory so this suite can
  // never touch the developer's real AGENTS.md.
  process.env.DSH_HOME = dir;
  const agentsFile = path.join(dir, 'AGENTS.md');
  apply(fake.ctx, {
    dataDir: dir,
    exposeSkill: false,
    promotion: { agentsFile, ...(options.autoApply === false ? { autoApply: false } : {}) },
    judge: { enabled: true, maxEntriesPerRun: 5, minConfidenceToApply: 0.7, maxOutputTokens: 400, timeoutMs: 5000, maxAgentsChars: 200 },
  });
  const store = openStore({ dir });
  return { dir, store, agentsFile, ...fake };
}

async function waitFor(predicate, timeoutMs = 3000) {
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
  const { tools, store, emit } = mount();
  const steered = [];
  const exec = { agent: { session: { id: 's1' } } };
  const result = await tools.get('learning_log').execute(logArgs, exec);
  assert.equal(result.judge?.queued, true);
  assert.equal(store.get(result.id).judgement ?? '', '', 'the tool does not wait for the verdict');

  const judged = await waitFor(() => (store.get(result.id).judgement ?? '').length > 0);
  assert.equal(judged, true, 'the verdict lands in the store');
  assert.equal(store.get(result.id).judgement, 'keep');
  assert.equal(store.get(result.id).status, 'approved');

  emit('agent/turn-stopping', { agent: { session: { id: 's1' }, steer: (text) => steered.push(text) }, turn: 2 });
  assert.equal(steered.length, 0, 'a settled verdict says nothing to the user');
});

test('a verdict the judge cannot settle is handed to the agent, not the user', async () => {
  const { tools, store, emit } = mount({ verdict: { verdict: 'needs-evidence', confidence: 0.4, reason: 'The action is vague.' } });
  const steered = [];
  const agent = { session: { id: 's2' }, steer: (text) => steered.push(text) };
  const result = await tools.get('learning_log').execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id).judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id).status, 'pending');

  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  // `agent.steer` writes its argument straight into the durable inbox log, and
  // the log reader refuses anything in `inserted` that is not a message object.
  // A bare string here makes the whole session unreadable on its next load.
  const [message] = steered;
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
  assert.match(text, /still open/);
  assert.match(text, /Decide it yourself/);
  assert.doesNotMatch(text, /needs the user/i);
  assert.doesNotMatch(text, /Tell them/);
  assert.equal(message.source.kind, 'self-improvement');
  assert.equal(message.source.form, 'notice');
  assert.match(message.source.summary, /from the agent/);
});

test('a promote verdict applies the rule by default', async () => {
  const { tools, store, agentsFile, emit } = mount({
    verdict: { verdict: 'promote', confidence: 0.9, reason: 'Real rule.', rule: 'Read the exit code before claiming a pass.', target: 'agents-global' },
  });
  const steered = [];
  const agent = { session: { id: 's5' }, steer: (text) => steered.push(text) };
  const result = await tools.get('learning_log').execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id).judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id).status, 'promoted');
  const promotions = store.search({ type: 'promotion' }).entries;
  assert.equal(promotions.length, 1);
  assert.equal(promotions[0].state, 'applied');
  assert.match(fs.readFileSync(agentsFile, 'utf8'), /Read the exit code/);
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0, 'an applied promotion leaves nothing to decide');
});

test('a promote verdict is staged when autoApply is off, and the agent is told', async () => {
  const { tools, store, agentsFile, emit } = mount({
    autoApply: false,
    verdict: { verdict: 'promote', confidence: 0.9, reason: 'Real rule.', rule: 'Read the exit code before claiming a pass.', target: 'agents-global' },
  });
  const steered = [];
  const agent = { session: { id: 's6' }, steer: (text) => steered.push(text) };
  const result = await tools.get('learning_log').execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id).judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id).status, 'approved');
  assert.equal(store.search({ type: 'promotion' }).entries[0].state, 'proposed');
  assert.equal(fs.existsSync(agentsFile), false, 'automatic application is off');
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1);
  const text = steered[0].content.map((block) => block.text).join('');
  assert.match(text, /staged but not applied/);
  assert.match(text, /Decide it yourself/);
});

test('automatic judgment off leaves the entry pending and silent', async () => {
  const { tools, store, emit } = mount({ auto: false });
  const steered = [];
  const agent = { session: { id: 's3' }, steer: (text) => steered.push(text) };
  const result = await tools.get('learning_log').execute(logArgs, { agent });
  assert.equal(result.judge?.queued, false);
  assert.match(result.judge?.reason ?? '', /automatic judgment is off/);

  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal(store.get(result.id).judgement ?? '', '');
  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 0);
});

test('a promote whose rule fails the bar is handed back instead of read as settled', async () => {
  // The verdict said promote, so the entry would be approved. The rule cannot
  // become a proposal, though, and an approval with no rule anywhere reads as
  // finished when nothing is written. The case has to come back to the agent.
  const { tools, store, emit } = mount({
    verdict: { verdict: 'promote', confidence: 0.9, reason: 'Real rule.', rule: 'Consider reading the exit code.', target: 'agents-global' },
  });
  const steered = [];
  const agent = { session: { id: 's4' }, steer: (text) => steered.push(text) };
  const result = await tools.get('learning_log').execute(logArgs, { agent });
  const judged = await waitFor(() => (store.get(result.id).judgement ?? '').length > 0);
  assert.equal(judged, true);
  assert.equal(store.get(result.id).judgement, 'promote');

  emit('agent/turn-stopping', { agent, turn: 1 });
  assert.equal(steered.length, 1, 'the missing rule is announced, not swallowed');
  const text = steered[0].content.map((block) => block.text).join('');
  assert.match(text, new RegExp(result.id));
  assert.match(text, /refused/);
});
