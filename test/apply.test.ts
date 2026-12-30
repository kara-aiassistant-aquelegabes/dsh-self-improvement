import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { resetLiveConfig } from '../dist/live.js';
import { mount } from './apply-harness.ts';

test('apply registers the tools, the route and the skill provider', async () => {
  const { tools, route, provider, dir } = mount();
  assert.deepEqual([...tools.keys()].sort(), [
    'journal_config',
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
