import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createRouteHandler } from '../dist/route.js';
import { openStore } from '../dist/store.js';
import { defaultConfig, readJudgeConfig } from '../dist/judge/settings.js';
import type { JudgeFileConfig } from '../dist/judge/settings.js';
import type { ConfigShape } from '../dist/types.js';

interface StartOverrides {
  busy?: boolean;
  fail?: boolean;
}

/** One recorded call into the fake judge. */
interface RecordedJudgeCall {
  op: string;
  fast?: unknown;
  request?: { ids?: string[]; limit?: number; force?: boolean };
}

const servers: http.Server[] = [];
after(() => {
  for (const server of servers) server.close();
});

/** Start the route handler on an ephemeral port against a temporary store and a fake judge. */
async function start(overrides: StartOverrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judge-route-'));
  const store = openStore({ dir });
  store.ensure();
  const calls: RecordedJudgeCall[] = [];
  const judge = {
    config: () => ({ config: thirdConfig ?? defaultConfig(), source: 'file' }),
    resolveModels: () => ({ models: [{ provider: 'p', id: 'm' }], source: 'configured' }),
    probeFast: async (fast: unknown) => {
      calls.push({ op: 'probe', fast });
      return { ok: true, model: 'x', latencyMs: 4, status: 200, answers: {} };
    },
    judge: async (request: { ids?: string[]; limit?: number; force?: boolean }) => {
      calls.push({ op: 'run', request });
      if (overrides.busy === true) return { ok: false, busy: true };
      if (overrides.fail === true) return { ok: false, problem: 'no judge model: choose one in the panel' };
      const result = {
        ok: true,
        judged: [{ id: 'LRN-1', verdict: 'keep', confidence: 0.8, applied: true, status: 'approved' }],
        skipped: [],
        errors: [],
        cost: { fast: 0, escalations: 1, generations: 1 },
        models: ['p/m'],
        modelSource: 'configured',
      };
      return result;
    },
  };

  const handler = createRouteHandler({
    store,
    // Partial config on purpose: the route reads only these fields.
    config: () => ({ dataDir: dir, judge: { enabled: true, maxEntriesPerRun: 5 }, panel: { refreshSeconds: 30 } }) as unknown as ConfigShape,
    version: '0.2.0-test',
    judge,
    judgeModels: async () => [{ id: 'p', name: 'Provider', models: [{ id: 'm', name: 'Model' }] }],
    defaultModel: () => ({ provider: 'deepseek', model: 'deepseek-chat' }),
  });
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('test server has no TCP port');
  const base = `http://127.0.0.1:${address.port}/self-improvement`;
  return { base, dir, store, calls };
}

let thirdConfig: JudgeFileConfig | undefined;

test('GET judge reports config, providers and the resolved default', async () => {
  thirdConfig = undefined;
  const { base } = await start();
  const body = await (await fetch(`${base}/judge`)).json();
  assert.equal(body.enabled, true);
  assert.equal(body.config.fast.enabled, false, 'the fast judge starts off');
  assert.match(body.defaultPrompt, /You review entries/);
  assert.deepEqual(body.providers[0].models[0], { id: 'm', name: 'Model' });
  assert.deepEqual(body.defaultModel, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(body.resolved.source, 'configured');
  assert.deepEqual(body.log, []);
});

test('POST judge save writes judge.json and rejects too many models', async () => {
  const { base, dir } = await start();
  const tooMany = await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'save', models: [1, 2, 3, 4].map((n) => ({ provider: 'p', id: `m${n}` })) }),
  });
  assert.equal(tooMany.status, 400);

  const saved = await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'save', models: [{ provider: 'p', id: 'm' }], prompt: 'custom prompt' }),
  });
  assert.equal(saved.status, 200);
  const onDisk = readJudgeConfig(dir);
  assert.equal(onDisk.config.models.length, 1);
  assert.equal(onDisk.config.prompt, 'custom prompt');
});

test('POST reset-prompt restores the built-in text', async () => {
  const { base, dir } = await start();
  await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'save', prompt: 'custom' }),
  });
  const reset = await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'reset-prompt' }),
  });
  const body = await reset.json();
  assert.equal(body.config.prompt, null);
  assert.match(body.prompt, /You review entries/);
  assert.equal(readJudgeConfig(dir).config.prompt, null);
});

test('POST probe-fast forwards the configuration it was given', async () => {
  const { base, calls } = await start();
  const res = await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'probe-fast', fast: { kind: 'openai', baseURL: 'http://x/v1' } }),
  });
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(calls[0]!.op, 'probe');
  assert.equal((calls[0]!.fast as { kind: string }).kind, 'openai');
});

test('POST run returns the batch, 409 when busy and 400 when it cannot judge', async () => {
  const ok = await start();
  const res = await fetch(`${ok.base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'run', limit: 2 }),
  });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.judged.length, 1);
  assert.equal(ok.calls[0]!.request!.limit, 2);

  const busy = await start({ busy: true });
  const busyRes = await fetch(`${busy.base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'run' }),
  });
  assert.equal(busyRes.status, 409);

  const failing = await start({ fail: true });
  const failRes = await fetch(`${failing.base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'run' }),
  });
  assert.equal(failRes.status, 400);
  assert.match((await failRes.json()).error.message, /choose one in the panel/);
});

test('POST judge refuses an unknown op', async () => {
  const { base } = await start();
  const res = await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'dance' }),
  });
  assert.equal(res.status, 400);
});

test('GET entries filters by judgement', async () => {
  const { base, store } = await start();
  const entry = store.log({ type: 'correction', summary: 'One.', details: 'd', action: 'a', pattern: 'p1' }).entry;
  store.update(entry.id, { judgement: 'deny', confidence: '0.9' });
  const denied = await (await fetch(`${base}/entries?judgement=deny`)).json();
  assert.equal(denied.total, 1);
  const promoted = await (await fetch(`${base}/entries?judgement=promote`)).json();
  assert.equal(promoted.total, 0);
});
