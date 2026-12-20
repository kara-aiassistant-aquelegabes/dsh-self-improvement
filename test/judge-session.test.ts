import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { askJudgeModel } from '../dist/judge/llm.js';
import { createJudge } from '../dist/judge/index.js';
import { openStore } from '../dist/store.js';
import { defaultConfig, writeJudgeConfig } from '../dist/judge/settings.js';
import type { JudgeLlmStreamRequest, LlmCallBase } from '../dist/judge/llm.js';
import type { ConfigShape } from '../dist/types.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** An LLM stub that records each stream request and answers one fixed text. */
function captureLlm(text = '{"verdict":"fix_now","confidence":0.9,"reason":"clear"}') {
  const calls: JudgeLlmStreamRequest[] = [];
  const llm = {
    listProviders: () => [{ id: 'p', name: 'Provider' }],
    listModels: async () => [{ provider: 'p', id: 'm', name: 'Model' }],
    prepareCall: async (config: LlmCallBase) => ({ config: { ...config } }),
    stream(options: JudgeLlmStreamRequest) {
      calls.push(options);
      return (async function* () {
        yield { type: 'text-delta', text };
        yield { type: 'finish', reason: { kind: 'stop' } };
      })();
    },
  };
  return { llm, calls };
}

/** Ask the judge model through the stub and return the one captured request. */
async function ask(options: { sessionId?: string } = {}): Promise<JudgeLlmStreamRequest> {
  const { llm, calls } = captureLlm();
  await askJudgeModel({
    llm,
    provider: 'p',
    model: 'm',
    system: 'system',
    user: 'user',
    maxTokens: 100,
    timeoutMs: 5000,
    ...options,
  });
  return calls[0]!;
}

test('askJudgeModel forwards the caller session id and keeps the request one-shot', async () => {
  const call = await ask({ sessionId: '  session-abc  ' });
  assert.equal(call.sessionId, 'session-abc');
  assert.equal(call.purpose, 'self-improvement-judge');
  assert.equal(call.messages.length, 1);
});

test('askJudgeModel generates a fresh UUID when the session id is absent or blank', async () => {
  const missing = await ask();
  const blank = await ask({ sessionId: '   ' });
  const empty = await ask({ sessionId: '' });
  for (const call of [missing, blank, empty]) assert.match(call.sessionId, UUID);
  assert.notEqual(missing.sessionId, blank.sessionId);
  assert.notEqual(blank.sessionId, empty.sessionId);
});

test('judgeInvestigation forwards its session id to the model', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judge-session-'));
  const store = openStore({ dir });
  store.ensure();
  const base = defaultConfig();
  writeJudgeConfig(dir, {
    ...base,
    fast: { ...base.fast, enabled: false },
    models: [{ provider: 'p', id: 'm' }],
  });
  const { llm, calls } = captureLlm();
  const judge = createJudge({
    store,
    // Partial config on purpose: the judge reads only these fields.
    configOf: () => ({ judge: { enabled: true, maxEntriesPerRun: 5, timeoutMs: 5000 } }) as unknown as ConfigShape,
    dshHome: dir,
    llmOf: () => llm,
    defaultModelOf: () => ({ provider: 'p', model: 'm' }),
  });
  const result = await judge.judgeInvestigation({ sessionId: 'inv-session', investigation: 'finding', case: {} });
  assert.equal(result.ok, true);
  assert.equal(calls[0]!.sessionId, 'inv-session');
});
