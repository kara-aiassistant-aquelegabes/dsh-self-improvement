import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../dist/store.js';
import { clusterEntries, similarity } from '../dist/consolidate.js';
import { registerTools } from '../dist/tools.js';
import { dateStamp } from '../dist/ids.js';
import type { Cluster } from '../dist/consolidate.js';
import type { PluginContext } from '../dist/types.js';
import type { RegisterToolsDeps } from '../dist/tools.js';

/** Result shape the two tools under test return through the fake registry. */
interface FakeToolResult {
  total?: number;
  clusters?: Cluster[];
  canonical?: string;
}

interface FakeTool {
  name: string;
  description: string;
  execute(input: Record<string, unknown>, exec: unknown): Promise<FakeToolResult>;
}

/** Open a temporary store seeded with near-duplicate, unrelated and already-promoted entries. */
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'consolidate-'));
  const store = openStore({ dir });
  store.ensure();
  const base = {
    type: 'correction',
    summary: 'Claimed a test passed without reading the exit code.',
    details: 'The runner printed FAILED and exited 1.',
    action: 'Read the exit code before claiming a test passed.',
    area: 'tests',
    tags: 'tests,ci',
    related: 'tests/a.mjs',
  };
  const first = store.log({ ...base, pattern: 'verify-exit-code', count: 3 }).entry;
  store.log({ ...base, pattern: 'verify-exit-code', count: 3 });
  store.log({ ...base, pattern: 'verify-exit-code', count: 3 });
  const second = store.log({
    ...base,
    pattern: 'read-exit-code-before-pass',
    summary: 'Claimed a test passed without reading the exit code',
    action: 'Read the exit code before claiming a test passed',
    tags: 'ci',
    related: 'tests/b.mjs',
    memory: 'directive',
  }).entry;
  store.log({ ...base, pattern: 'other-area', area: 'docs', summary: 'A documentation convention.', action: 'Use the house style.', details: 'Unrelated.' });
  const live = store.log({
    ...base,
    pattern: 'live-rule',
    summary: 'A rule that is already applied.',
    action: 'Keep this rule.',
  }).entry;
  const record = store.proposePromotion(live.id, { target: 'agents-global', rule: 'Keep this rule.', snippet: '- Keep this rule.' });
  store.update(record.id, { state: 'applied' });
  return { dir, store, first, second, live };
}

test('clusterEntries groups the near-duplicates and leaves the live promotion out', () => {
  const { store, first, second } = setup();
  const result = clusterEntries(store, { consolidate: { threshold: 0.55, maxClusters: 20 } });
  assert.equal(result.total, 1);
  const cluster = result.clusters[0]!;
  assert.equal(cluster.size, 2);
  assert.ok(cluster.items.some((item) => item.id === first.id));
  assert.ok(cluster.items.some((item) => item.id === second.id));
  assert.ok(!cluster.items.some((item) => item.pattern === 'live-rule'));
  assert.equal(cluster.canonical.id, first.id, 'the highest count is suggested as canonical');
  assert.ok(similarity(store.get(first.id)!, store.get(second.id)!) >= 0.55);
});

test('mergeEntries combines counters, dates, tags and supersedes, and resolves the others', () => {
  const today = dateStamp();
  const { store, first, second } = setup();
  const before = fs.readdirSync(path.join(store.dir, 'backups')).length;
  const result = store.mergeEntries(first.id, [second.id]);
  assert.equal(result.canonical, first.id);
  assert.deepEqual(result.ids, [second.id]);
  assert.equal(result.count, 4);
  assert.equal(result.tasks, 1);
  assert.equal(result.first, today);
  assert.equal(result.last, today);
  assert.ok(result.tags.includes('tests'));
  assert.ok(result.tags.includes('ci'));
  const canonical = store.get(first.id)!;
  assert.match(canonical.supersedes, new RegExp(second.id));
  assert.equal(canonical.status, 'pending');
  const merged = store.get(second.id)!;
  assert.equal(merged.status, 'resolved');
  assert.match(merged.resolution, /Merged into/);
  assert.ok(fs.readdirSync(path.join(store.dir, 'backups')).length >= before);
});

test('mergeEntries refuses a live promotion and keeps the store untouched', () => {
  const { store, first, live } = setup();
  assert.throws(() => store.mergeEntries(first.id, [live.id]), /live promotion/);
  assert.equal(store.get(live.id)!.status, 'pending');
});

test('the consolidate and merge tools work through the model surface', async () => {
  const { dir, store } = setup();
  const tools = new Map<string, FakeTool>();
  // Fake host boundary: the registry only records tools by name.
  const ctx = { tools: { register: (tool: FakeTool) => tools.set(tool.name, tool) } } as unknown as PluginContext;
  // Fake deps boundary: partial config and the ignored storeDir field the tools read at runtime.
  const deps = { store, configOf: () => ({ consolidate: { threshold: 0.55 } }), storeDir: dir } as unknown as RegisterToolsDeps;
  registerTools(ctx, deps);
  const groups = await tools.get('learning_consolidate')!.execute({}, {});
  assert.equal(groups.total, 1);
  const cluster = groups.clusters![0]!;
  const ids = cluster.items.map((item) => item.id).filter((id) => id !== cluster.canonical.id);
  const merged = await tools.get('learning_merge')!.execute({ canonical: cluster.canonical.id, ids: ids.join(',') }, {});
  assert.equal(merged.canonical, cluster.canonical.id);
  assert.equal(store.get(ids[0]!)!.status, 'resolved');
});
