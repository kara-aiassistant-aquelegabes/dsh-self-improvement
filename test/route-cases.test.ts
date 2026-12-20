import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { RuleReviewItem } from '../dist/judge/prompt.js';
import { start } from './route-harness.ts';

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

const RULESET_CHECK = { type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' };

/** Seed one promotion in the given state, with or without a check. */
function seedPromotion(
  store: Awaited<ReturnType<typeof start>>['store'],
  pattern: string,
  options: { state: string; check?: string } = { state: 'applied' },
): string {
  const seeded = store.log({
    type: 'correction',
    pattern,
    summary: `Rule for ${pattern}.`,
    details: 'Seeded for the ruleset route tests.',
    action: `Follow ${pattern}.`,
  }).entry;
  const record = store.proposePromotion(seeded.id, {
    target: 'agents-global',
    rule: `Follow ${pattern}.`,
    snippet: `- Follow ${pattern}.`,
    ...(options.check !== undefined ? { check: options.check } : {}),
  });
  store.update(record.id, { state: options.state });
  return record.id;
}

/** POST one JSON body to a panel route. */
async function postJson(base: string, route: string, body: unknown): Promise<{ status: number; payload: Record<string, unknown> }> {
  const response = await fetch(`${base}${route}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: response.status, payload: (await response.json()) as Record<string, unknown> };
}

test('GET /ruleset includes coverage and candidates list unchecked applied promotions', async () => {
  const { base, store } = await start();
  seedPromotion(store, 'coverage-checked', { state: 'applied', check: JSON.stringify(RULESET_CHECK) });
  const unchecked = seedPromotion(store, 'coverage-unchecked', { state: 'applied' });
  const verified = seedPromotion(store, 'coverage-verified', { state: 'verified' });
  seedPromotion(store, 'coverage-pending', { state: 'pending', check: JSON.stringify(RULESET_CHECK) });
  const status = await (await fetch(`${base}/ruleset`)).json();
  assert.deepEqual(status.coverage, { applied: 3, checked: 1, unchecked: 2 });
  const candidates = await (await fetch(`${base}/ruleset/candidates`)).json();
  assert.deepEqual(
    (candidates.items as { id: string }[]).map((item) => item.id),
    [unchecked, verified],
  );
});

test('POST /ruleset/check saves the check and exports the policy', async () => {
  const { base, store, dir } = await start();
  const id = seedPromotion(store, 'check-save', { state: 'applied' });
  const { status, payload } = await postJson(base, '/ruleset/check', { id, check: RULESET_CHECK });
  assert.equal(status, 200);
  assert.equal(payload.saved, true);
  assert.equal(payload.exported, true);
  assert.match(store.get(id)?.check ?? '', /regex/);
  const policy = JSON.parse(fs.readFileSync(path.join(dir, 'workspace', 'policy.yaml'), 'utf8')) as { rules: { observe: { bind?: { type?: string } } }[] };
  assert.ok(policy.rules.some((rule) => rule.observe.bind?.type === 'regex'));
});

test('POST /ruleset/check reports an export failure without rolling back the saved check', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ruleset-check-home-'));
  fs.writeFileSync(path.join(home, 'workspace'), 'not a directory');
  const { base, store } = await start({ dshHome: home });
  const id = seedPromotion(store, 'check-export-fails', { state: 'applied' });
  const { status, payload } = await postJson(base, '/ruleset/check', { id, check: RULESET_CHECK });
  assert.equal(status, 200);
  assert.equal(payload.saved, true);
  assert.equal(payload.exported, false);
  assert.equal(typeof payload.exportError, 'string');
  assert.match(store.get(id)?.check ?? '', /regex/);
});

test('POST /ruleset/check refuses pending, missing and malformed checks', async () => {
  const { base, store } = await start();
  const pending = seedPromotion(store, 'check-pending', { state: 'pending' });
  const applied = seedPromotion(store, 'check-malformed', { state: 'applied' });
  const refusedState = await postJson(base, '/ruleset/check', { id: pending, check: RULESET_CHECK });
  assert.equal(refusedState.status, 400);
  assert.equal((refusedState.payload.error as { code: string }).code, 'bad-state');
  const missing = await postJson(base, '/ruleset/check', { id: 'PMO-404', check: RULESET_CHECK });
  assert.equal(missing.status, 404);
  const malformed = await postJson(base, '/ruleset/check', { id: applied, check: { pattern: '^git push' } });
  assert.equal(malformed.status, 400);
  assert.equal((malformed.payload.error as { code: string }).code, 'bad-body');
});
