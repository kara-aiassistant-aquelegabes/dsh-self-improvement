import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createRouteHandler } from '../dist/route.js';
import { openStore } from '../dist/store.js';
import type { RouteJudge } from '../dist/route.js';
import type { ConfigShape } from '../dist/types.js';
import type { RuleReviewItem } from '../dist/judge/prompt.js';

interface StartOptions {
  noModeSetter?: boolean;
  dshHome?: string;
  mode?: string;
  agentsFile?: string;
  review?: Partial<ConfigShape['review']>;
  setConfig?: (patch: Record<string, unknown>) => Promise<unknown>;
  judge?: unknown;
}

const servers: http.Server[] = [];
after(() => {
  for (const server of servers) server.close();
});

async function start(options: StartOptions = {}) {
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
  const modes: string[] = [];
  const setMode =
    options.noModeSetter === true
      ? undefined
      : async (mode: string) => {
          modes.push(mode);
          return mode;
        };
  const handler = createRouteHandler({
    store,
    dshHome: options.dshHome ?? dir,
    // Partial config on purpose: the route reads only these fields.
    config: () => ({
      dataDir: dir,
      promotion: { reviewAfterDays: 30, mode: options.mode ?? 'manual', agentsFile: options.agentsFile ?? '' },
      review: options.review ?? { enabled: true, maxPerRun: 5, includeSkill: true },
      capture: {},
      limits: {},
      panel: { refreshSeconds: 30 },
    }) as unknown as ConfigShape,
    version: '0.1.0-test',
    setMode,
    setConfig: options.setConfig,
    // Fake judge stub: only the methods each test wires are exercised.
    judge: options.judge as RouteJudge | undefined,
  });
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('test server has no TCP port');
  const port = address.port;
  return { base: `http://127.0.0.1:${port}/self-improvement`, store, entry, dir, modes };
}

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


test('GET review lists an applied rule and POST keep records a verdict', async () => {
  const { base, store, dir, entry } = await start();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, `- Read the exit code first. (${entry.id}, seen 2x)\n`);
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code first.',
    snippet: `- Read the exit code first. (${entry.id}, seen 2x)`,
  });
  store.update(record.id, { state: 'applied', path: agents, review: '2026-01-01' });
  const list = await fetch(`${base}/review`);
  assert.equal(list.status, 200);
  const body = await list.json();
  assert.equal(body.items.length, 1);
  assert.equal(body.items[0].id, record.id);
  assert.equal(body.items[0].present, true);
  assert.ok(body.items[0].due);
  const kept = await fetch(`${base}/review`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: record.id, decision: 'keep', verdict: 'helped' }),
  });
  assert.equal(kept.status, 200);
  assert.equal((await kept.json()).state, 'verified');
  assert.equal(store.get(record.id)!.verdict, 'helped');
});

test('POST review/agent runs the judge stub and stages in manual mode', async () => {
  const { base, store, dir, entry } = await start({
    judge: {
      reviewRules: async ({ items }: { items?: RuleReviewItem[] }) => ({ ok: true, model: 'p/m', results: (items ?? []).map((item: RuleReviewItem) => ({ id: item.id, ok: true, decision: 'keep', confidence: 0.8, reason: 'still useful' })) }),
    },
  });
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, `- Read the exit code first. (${entry.id}, seen 2x)\n`);
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code first.',
    snippet: `- Read the exit code first. (${entry.id}, seen 2x)`,
  });
  store.update(record.id, { state: 'applied', path: agents, review: '2026-01-01' });
  const res = await fetch(`${base}/review/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'manual' }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.auto, false);
  assert.equal(body.results.length, 1);
  assert.equal(body.results[0].decision, 'keep');
  assert.equal(body.results[0].applied, false);
});

test('POST review/agent applies a revise in agent mode', async () => {
  const { base, store, dir, entry } = await start({
    mode: 'agent',
    judge: {
      reviewRules: async ({ items }: { items?: RuleReviewItem[] }) => ({
        ok: true,
        model: 'p/m',
        results: (items ?? []).map((item: RuleReviewItem) => ({ id: item.id, ok: true, decision: 'revise', confidence: 0.9, reason: 'shorter', rule: 'Read the exit code before any claim.' })),
      }),
    },
  });
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, `- Read the exit code first. (${entry.id}, seen 2x)\n`);
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code first.',
    snippet: `- Read the exit code first. (${entry.id}, seen 2x)`,
  });
  store.update(record.id, { state: 'applied', path: agents, review: '2026-01-01' });
  const res = await fetch(`${base}/review/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'agent' }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.auto, true);
  assert.equal(body.results[0].applied, true);
  assert.match(fs.readFileSync(agents, 'utf8'), /Read the exit code before any claim\./);
  assert.equal(store.get(record.id)!.summary, 'Read the exit code before any claim.');
});

test('POST judge starts a background run and GET exposes the status', async () => {
  let runs = 0;
  const judgeStub = {
    config: () => ({ config: { fast: { enabled: false }, models: [] }, source: 'defaults' }),
    resolveModels: () => ({ models: [], source: 'none' }),
    start: async () => {
      runs += 1;
      return { ok: true, started: true, running: true, startedAt: 1, max: 5 };
    },
    status: () => ({ running: true, startedAt: 1, finishedAt: null, lastResult: null }),
  };
  const { base } = await start({ judge: judgeStub });
  const res = await fetch(`${base}/judge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ op: 'run' }),
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).started, true);
  assert.equal(runs, 1);
  const status = await (await fetch(`${base}/judge`)).json();
  assert.equal(status.running, true);
});


test('POST settings writes a partial plugin configuration', async () => {
  const patches: Record<string, unknown>[] = [];
  const { base } = await start({
    setConfig: async (patch: Record<string, unknown>) => {
      patches.push(patch);
    },
  });
  const res = await fetch(`${base}/settings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ config: { recall: { enabled: false }, review: { maxPerRun: 3 } } }),
  });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).ok, true);
  assert.deepEqual(patches, [{ recall: { enabled: false }, review: { maxPerRun: 3 } }]);
});

test('POST settings rejects a non-object patch and reports a missing setter', async () => {
  const { base } = await start({ setConfig: async () => {} });
  const bad = await fetch(`${base}/settings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ config: [] }),
  });
  assert.equal(bad.status, 400);
  const { base: noSetter } = await start();
  const missing = await fetch(`${noSetter}/settings`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ config: { language: 'pt-BR' } }),
  });
  assert.equal(missing.status, 501);
});

test('GET and POST consolidate work through the route', async () => {
  const { base, store, entry } = await start();
  const second = store.log({
    type: 'correction',
    summary: 'Claimed a pass without reading the exit code',
    details: 'exit 1',
    action: 'Read the exit code first',
    pattern: 'read-exit-code-before-pass',
  }).entry;
  const groups = await (await fetch(`${base}/consolidate`)).json();
  assert.ok(groups.total >= 1);
  const cluster = groups.clusters.find((item: { items: { id: string }[]; canonical: { id: string } }) => item.items.some((row: { id: string }) => row.id === entry.id));
  assert.ok(cluster);
  const res = await fetch(`${base}/consolidate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ canonical: cluster.canonical.id, ids: [second.id] }),
  });
  assert.equal(res.status, 200);
  const merged = await res.json();
  assert.equal(merged.canonical, cluster.canonical.id);
  assert.equal(store.get(second.id)!.status, 'resolved');
});

test('the ruleset route exports applied rules and reads the last report', async () => {
  const { base, store, entry, dir } = await start();
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: 'Read the exit code first.',
    check: JSON.stringify({ type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' }),
    snippet: '- Read the exit code first.',
  });
  store.update(record.id, { state: 'applied' });
  const exported = await (await fetch(`${base}/ruleset/export`, { method: 'POST' })).json();
  assert.equal(exported.written, true);
  assert.ok(fs.existsSync(path.join(dir, 'workspace', 'policy.yaml')));
  const missing = await (await fetch(`${base}/ruleset`)).json();
  assert.equal(missing.available, false);
  const reportPath = path.join(dir, 'workspace', '.ruleset', 'report.json');
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify({ at: '2026-12-13T00:00:00Z', summary: { pass: 1, violation: 0 }, rows: [{ id: 'si-a', status: 'pass', title: 'A', hits: 0, base: 2, detail: 'ok' }] }));
  const read = await (await fetch(`${base}/ruleset`)).json();
  assert.equal(read.available, true);
  assert.equal(read.report.summary.pass, 1);
  assert.equal(typeof read.stale, 'boolean');
  assert.equal(typeof read.policyMtime, 'string');
});

test('the entries route accepts kind and returns the split counters', async () => {
  const { base, store, entry } = await start();
  const record = store.proposePromotion(entry.id, { target: 'agents-global', rule: 'Do the thing.', snippet: '- Do the thing.' });
  store.update(record.id, { state: 'applied', verdict: 'hurt' });
  const entries = await (await fetch(`${base}/entries?kind=entry`)).json();
  assert.equal(entries.total, 1);
  assert.equal(entries.entries[0].type !== 'promotion', true);
  const promos = await (await fetch(`${base}/entries?kind=promotion&verdict=hurt`)).json();
  assert.equal(promos.total, 1);
  assert.equal(promos.entries[0].type, 'promotion');
  const summary = await (await fetch(`${base}/summary`)).json();
  assert.equal(summary.stats.entriesTotal, 1);
  assert.equal(summary.stats.promotions.byState.applied, 1);
});
