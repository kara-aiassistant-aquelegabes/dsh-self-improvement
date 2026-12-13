import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createRouteHandler } from '../lib/route.js';
import { openStore } from '../lib/store.js';

const servers = [];
after(() => {
  for (const server of servers) server.close();
});

async function start() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'route-'));
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    summary: 'Claimed a pass without reading the exit code.',
    details: 'exit 1',
    action: 'Read the exit code first.',
    pattern: 'verify-exit-code',
  }).entry;
  const handler = createRouteHandler({
    store,
    config: () => ({ dataDir: dir, promotion: { reviewAfterDays: 30 }, capture: {}, limits: {}, panel: { refreshSeconds: 30 } }),
    version: '0.1.0-test',
  });
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  return { base: `http://127.0.0.1:${port}/self-improvement`, store, entry, dir };
}

test('GET summary returns counters and configuration', async () => {
  const { base } = await start();
  const res = await fetch(`${base}/summary`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.version, '0.1.0-test');
  assert.equal(body.stats.total, 1);
  assert.equal(body.config.promotion.reviewAfterDays, 30);
  assert.equal('awaiting' in body, false, 'the panel no longer shows a queue of approvals');
  assert.equal('approved' in body, false, 'the panel no longer lists approved proposals');
});

test('GET entries filters and pages', async () => {
  const { base } = await start();
  const all = await (await fetch(`${base}/entries`)).json();
  assert.equal(all.total, 1);
  const none = await (await fetch(`${base}/entries?type=best-practice`)).json();
  assert.equal(none.total, 0);
  const byPattern = await (await fetch(`${base}/entries?pattern=verify-exit-code`)).json();
  assert.equal(byPattern.total, 1);
});

test('GET entry returns the full block, and 404 for an unknown id', async () => {
  const { base, entry } = await start();
  const found = await (await fetch(`${base}/entry?id=${entry.id}`)).json();
  assert.equal(found.id, entry.id);
  assert.match(found.raw, /### Summary/);
  const missing = await fetch(`${base}/entry?id=LRN-19990101-001`);
  assert.equal(missing.status, 404);
});

test('POST entry resolves the entry', async () => {
  const { base, entry } = await start();
  const res = await fetch(`${base}/entry`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: entry.id, status: 'resolved', note: 'fixed' }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'resolved');
});

test('POST entry rejects an invalid status with a 400', async () => {
  const { base, entry } = await start();
  const res = await fetch(`${base}/entry`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: entry.id, status: 'whatever' }),
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, 'invalid');
});

test('POST promotion is gone, because the agent applies the rule itself', async () => {
  const { base, entry, store } = await start();
  const promotion = store.createPromotion(entry.id);
  const res = await fetch(`${base}/promotion`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: promotion.id, decision: 'approve', note: 'go ahead' }),
  });
  assert.equal(res.status, 404);
});

test('a cross-site caller is refused', async () => {
  const { base } = await start();
  const res = await fetch(`${base}/summary`, { headers: { 'sec-fetch-site': 'cross-site' } });
  assert.equal(res.status, 403);
});

test('an unknown route is 404 and PUT is 405', async () => {
  const { base } = await start();
  assert.equal((await fetch(`${base}/nope`)).status, 404);
  assert.equal((await fetch(`${base}/summary`, { method: 'PUT' })).status, 405);
});

test('a body that is not JSON is a 400, not a crash', async () => {
  const { base } = await start();
  const res = await fetch(`${base}/entry`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'not json' });
  assert.equal(res.status, 400);
});
