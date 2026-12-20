import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../dist/store.js';
import { registerTools } from '../dist/tools.js';
import { dateAfter } from '../dist/ids.js';
import type { ConfigShape, PluginContext } from '../dist/types.js';

/** Result shape the registered tools return, as the assertions read it. */
interface ToolResult {
  id: string;
  created: boolean;
  count: number;
  promotion: string | null;
  memory: string;
  total: number;
  promotionId: string;
  status: string;
  state: string;
  review: string;
  requiresApproval: boolean;
  applied: boolean;
  path: string;
  snippet: string;
  target: string;
  paths: string[];
  check: string;
  counts: { byStatus: Record<string, number>; byMemory: Record<string, number> };
  entries: { pattern: string }[];
  [key: string]: unknown;
}

/** A registered tool, with the execute surface the tests call. */
interface FakeTool {
  name: string;
  execute(args: Record<string, unknown>, exec?: unknown): Promise<ToolResult>;
}

/** Tools map keyed by the names `registerTools` registers; `get` never misses those. */
interface ToolMap {
  set(name: string, tool: FakeTool): ToolMap;
  get(name: string): FakeTool;
}

/** Open a temporary store and register the tools into a fake registry. */
function setup(options: { mode?: string } = {}): { dir: string; store: ReturnType<typeof openStore>; tools: ToolMap } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-'));
  const store = openStore({ dir });
  store.ensure();
  // Fake tools registry: `registerTools` fills it under the four tool names.
  const tools = new Map<string, FakeTool>() as unknown as ToolMap;
  const ctx = { tools: { register: (tool: FakeTool) => tools.set(tool.name, tool) } };
  // Fake host context: only the tools registry is exercised.
  registerTools(ctx as unknown as PluginContext, {
    // Partial config on purpose: the tools read only these fields.
    configOf: () => ({ promotion: { reviewAfterDays: 30, ...(options.mode ? { mode: options.mode } : {}) } }) as unknown as ConfigShape,
    store,
    dshHome: dir,
    note: () => {},
  });
  return { dir, store, tools };
}

const base = {
  type: 'correction',
  summary: 'Claimed a pass without reading the exit code.',
  details: 'The command exited 1.',
  action: 'Read the exit code first.',
  pattern: 'verify-exit-code',
  area: 'tests',
};

test('learning_log records an entry and reports its id', async () => {
  const { tools } = setup();
  const result = await tools.get('learning_log').execute(base, {});
  assert.match(result.id, /^LRN-\d{8}-001$/);
  assert.equal(result.created, true);
  assert.equal(result.count, 1);
  assert.equal(result.promotion, null);
});

test('logging the same pattern twice updates the count', async () => {
  const { tools } = setup();
  const first = await tools.get('learning_log').execute(base, {});
  const second = await tools.get('learning_log').execute({ ...base, details: 'Again today.' }, {});
  assert.equal(second.id, first.id);
  assert.equal(second.created, false);
  assert.equal(second.count, 2);
});

test('an unknown type is refused with a useful message', async () => {
  const { tools } = setup();
  await assert.rejects(() => tools.get('learning_log').execute({ ...base, type: 'whatever' }, {}), /type must be one of/);
});

test('a missing summary is refused before anything is written', async () => {
  const { tools } = setup();
  await assert.rejects(() => tools.get('learning_log').execute({ ...base, summary: '' }, {}), /summary is required/);
});

test('learning_search returns entries and counters', async () => {
  const { tools } = setup();
  await tools.get('learning_log').execute(base, {});
  const found = await tools.get('learning_search').execute({ query: 'exit code' }, {});
  assert.equal(found.total, 1);
  assert.equal(found.counts.byStatus.pending, 1);
  assert.equal(found.entries[0]!.pattern, 'verify-exit-code');
});

test('learning_update changes status and rejects an invalid one', async () => {
  const { tools } = setup();
  const { id } = await tools.get('learning_log').execute(base, {});
  await assert.rejects(() => tools.get('learning_update').execute({ id, status: 'done' }, {}), /status must be one of/);
  const updated = await tools.get('learning_update').execute({ id, status: 'resolved' }, {});
  assert.equal(updated.status, 'resolved');
});

test('learning_promote proposes without writing the target', async () => {
  const { tools, dir } = setup();
  const { id } = await tools.get('learning_log').execute(base, {});
  const proposal = await tools.get('learning_promote').execute(
    { id, target: 'agents-global', rule: 'Read the exit code before claiming a pass.' },
    { agent: { session: { cwd: dir } } },
  );
  assert.match(proposal.promotionId, /^PMO-\d{8}-001$/);
  assert.equal(proposal.requiresApproval, true);
  assert.equal(proposal.path, path.join(dir, 'AGENTS.md'));
  assert.equal(fs.existsSync(proposal.path), false, 'the proposal must not create the target');
  assert.match(proposal.snippet, /Read the exit code/);
});

test('agent mode writes the rule and settles both records', async () => {
  const { tools, dir, store } = setup({ mode: 'agent' });
  const { id } = await tools.get('learning_log').execute(base, {});
  const proposal = await tools.get('learning_promote').execute(
    { id, target: 'agents-global', rule: 'Read the exit code before claiming a pass.' },
    { agent: { session: { cwd: dir } } },
  );
  assert.equal(proposal.requiresApproval, false);
  assert.equal(proposal.applied, true);
  assert.equal(proposal.state, 'applied');
  assert.match(fs.readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), /Read the exit code/);
  assert.equal(store.get(id)!.status, 'promoted');
  assert.equal(store.get(proposal.promotionId!)!.state, 'applied');
});

test('agent mode with apply false stages without writing', async () => {
  const { tools, dir } = setup({ mode: 'agent' });
  const { id } = await tools.get('learning_log').execute(base, {});
  const proposal = await tools.get('learning_promote').execute(
    { id, target: 'agents-global', rule: 'Read the exit code before claiming a pass.', apply: false },
    { agent: { session: { cwd: dir } } },
  );
  assert.equal(proposal.applied, false);
  assert.equal(proposal.state, 'proposed');
  assert.equal(proposal.requiresApproval, false);
  assert.equal(fs.existsSync(path.join(dir, 'AGENTS.md')), false, 'staging must not create the target');
});

test('agent mode creates a skill and refuses to overwrite an existing one', async () => {
  const { tools, dir } = setup({ mode: 'agent' });
  const { id } = await tools.get('learning_log').execute(base, {});
  const skill = await tools.get('learning_promote').execute(
    { id, target: 'skill', rule: 'Read the exit code before claiming a pass.' },
    { agent: { session: { cwd: dir } } },
  );
  assert.equal(skill.applied, true);
  assert.equal(skill.path, path.join(dir, 'skills', 'verify-exit-code', 'SKILL.md'));
  assert.match(fs.readFileSync(skill.path, 'utf8'), /Read the exit code/);
  await assert.rejects(
    () =>
      tools.get('learning_promote').execute(
        { id, target: 'skill', rule: 'A different rule for the same skill.' },
        { agent: { session: { cwd: dir } } },
      ),
    /already exists/,
  );
});

test('recording an applied promotion sets a review date', async () => {
  const { tools, dir } = setup();
  const { id } = await tools.get('learning_log').execute(base, {});
  const proposal = await tools.get('learning_promote').execute(
    { id, target: 'agents-global', rule: 'Read the exit code before claiming a pass.' },
    { agent: { session: { cwd: dir } } },
  );
  const applied = await tools.get('learning_update').execute(
    { promotionId: proposal.promotionId, state: 'applied', note: 'written to AGENTS.md' },
    {},
  );
  assert.equal(applied.state, 'applied');
  assert.equal(applied.review, dateAfter(30));
});

test('a promotion id passed as an entry id is refused', async () => {
  const { tools, dir } = setup();
  const { id } = await tools.get('learning_log').execute(base, {});
  const proposal = await tools.get('learning_promote').execute(
    { id, target: 'agents-global', rule: 'Read the exit code before claiming a pass.' },
    { agent: { session: { cwd: dir } } },
  );
  await assert.rejects(() => tools.get('learning_update').execute({ id: proposal.promotionId, status: 'resolved' }, {}));
});

test('learning_log records the memory role, the quote and the session', async () => {
  const { tools, store } = setup();
  const result = await tools.get('learning_log').execute(
    { ...base, memory: 'directive', evidence: 'the command printed FAILED' },
    { agent: { session: { id: 'session-7', cwd: '/' } } },
  );
  assert.equal(result.memory, 'directive');
  const row = store.get(result.id);
  assert.equal(row!.memory, 'directive');
  assert.equal(row!.quote, 'the command printed FAILED');
  assert.equal(row!.session, 'session-7');
});

test('learning_search filters by memory and learning_update can change it', async () => {
  const { tools } = setup();
  const first = await tools.get('learning_log').execute({ ...base, memory: 'directive' });
  await tools.get('learning_log').execute({ ...base, pattern: 'plain-lesson' });
  const found = await tools.get('learning_search').execute({ memory: 'directive' });
  assert.equal(found.total, 1);
  assert.equal(found.counts.byMemory.directive, 1);
  const updated = await tools.get('learning_update').execute({ id: first.id, memory: 'profile', evidence: 'a fact' });
  assert.equal(updated.memory, 'profile');
});

test('learning_promote refuses a profile fact', async () => {
  const { tools } = setup();
  const profile = await tools.get('learning_log').execute({ ...base, memory: 'profile' });
  await assert.rejects(
    () => tools.get('learning_promote').execute({ id: profile.id, target: 'agents-global', rule: 'Do not promote a fact.' }, {}),
    /profile fact is context, not a rule/,
  );
});

test('a scoped promotion needs paths and writes a path-scoped rule file', async () => {
  const { tools, store, dir } = setup({ mode: 'agent' });
  await assert.rejects(
    () => tools.get('learning_promote').execute({ id: 'missing', target: 'agents-scoped' }, {}),
    /no entry matched/,
  );
  const entry = await tools.get('learning_log').execute(base, {});
  await assert.rejects(
    () => tools.get('learning_promote').execute({ id: entry.id, target: 'agents-scoped', rule: 'Read the exit code first.' }, {}),
    /at least one path glob/,
  );
  const result = await tools.get('learning_promote').execute(
    { id: entry.id, target: 'agents-scoped', rule: 'Read the exit code first.', paths: '**/*.go, cmd/**/*.go' },
    {},
  );
  assert.equal(result.target, 'agents-scoped');
  assert.deepEqual(result.paths, ['**/*.go', 'cmd/**/*.go']);
  assert.equal(result.applied, true);
  const file = path.join(dir, 'rules', 'verify-exit-code.md');
  const text = fs.readFileSync(file, 'utf8');
  assert.match(text, /paths: \["\*\*\/\*\.go","cmd\/\*\*\/\*\.go"\]/);
  assert.match(text, /Read the exit code first/);
  assert.equal(store.get(result.promotionId!)!.paths, '**/*.go, cmd/**/*.go');
  assert.equal(store.get(entry.id)!.status, 'promoted');
});

test('a promotion can carry a ruleset check and update it', async () => {
  const { tools, store } = setup({ mode: 'agent' });
  const entry = await tools.get('learning_log').execute(base, {});
  const check = JSON.stringify({ type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' });
  const result = await tools.get('learning_promote').execute(
    { id: entry.id, target: 'agents-global', rule: 'Read the exit code first.', check },
    {},
  );
  assert.equal(result.check, check);
  assert.equal(store.get(result.promotionId!)!.check, check);
  const next = JSON.stringify({ type: 'path-boundary', pattern: '^\\.\\./' });
  const updated = await tools.get('learning_update').execute({ promotionId: result.promotionId, check: next }, {});
  assert.equal(store.get(updated.id)!.check, next);
});
