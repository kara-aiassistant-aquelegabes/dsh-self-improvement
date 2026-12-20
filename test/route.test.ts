import assert from 'node:assert/strict';
import { test } from 'node:test';
import { start } from './route-harness.ts';

test('GET summary returns counters and configuration', async () => {
  const { base } = await start();
  const res = await fetch(`${base}/summary`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.version, '0.1.0-test');
  assert.equal(body.stats.total, 1);
  assert.equal(body.config.promotion.reviewAfterDays, 30);
  assert.equal(body.config.promotion.mode, 'manual');
  assert.equal(body.config.review.enabled, true);
  assert.equal('awaiting' in body, true, 'manual mode still exposes the approval queue');
  assert.equal('approved' in body, true, 'manual mode still exposes approved proposals');
});

test('POST mode changes the decision path', async () => {
  const { base, modes } = await start();
  const res = await fetch(`${base}/mode`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'agent' }),
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { mode: 'agent' });
  assert.deepEqual(modes, ['agent']);
});

test('POST mode rejects an unknown value', async () => {
  const { base } = await start();
  const res = await fetch(`${base}/mode`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'whatever' }),
  });
  assert.equal(res.status, 400);
});

test('POST mode reports when the deployment cannot write settings', async () => {
  const { base } = await start({ noModeSetter: true });
  const res = await fetch(`${base}/mode`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'agent' }),
  });
  assert.equal(res.status, 501);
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

test('POST promotion approves a proposal', async () => {
  const { base, entry, store } = await start();
  const promotion = store.createPromotion(entry.id);
  const res = await fetch(`${base}/promotion`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: promotion!.id, decision: 'approve', note: 'go ahead' }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.state, 'approved');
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
