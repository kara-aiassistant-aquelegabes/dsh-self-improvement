/**
 * The investigation module on its own: the config block, the prompt the child
 * receives, the parsers, the deadline, the record file and the case runner.
 *
 * The mount-level wiring (threshold, budget, child skip, delivery) lives in
 * `investigate-mount.test.mjs`; this file never touches a session.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { Config } from '../dist/config.js';
import { plain } from '../dist/live.js';
import {
  DEFAULT_TIMEOUT_MS,
  INVESTIGATIONS_LIMIT,
  appendInvestigation,
  buildInvestigationPrompt,
  investigationId,
  investigationNotice,
  parseInvestigation,
  readInvestigations,
  runInvestigation,
  untilDeadline,
} from '../dist/investigate.js';
import { INVESTIGATION_PROMPT } from '../dist/judge/prompt.js';
import { parseInvestigationVerdict } from '../dist/judge/parse.js';
import type { ConfigShape } from '../dist/types.js';
import type {
  JudgeInvestigationRequest,
  JudgeInvestigationResult,
  StartActivationRequest,
  SubagentActivationLike,
  SubagentResultLike,
} from '../dist/investigate.js';

/** @returns {string} */
function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'investigate-'));
}

const finding = {
  cause: 'The workspace package is not built, so the binary is missing.',
  evidence: ['package.json declares a build script', 'dist/ does not exist'],
  fix: 'Run npm run build before the command.',
  needs_user: false,
  question: '',
};

const failureCase = {
  tool: 'bash',
  signature: 'bash: command not found: pnpm',
  failure: 'command not found: pnpm\nexit code 127',
  count: 3,
  userText: 'please run the tests',
  cwd: '/app/data/project',
  storePath: '/root/.dsh/self-improvement',
  calls: [
    { name: 'read', arguments: '{"file_path":"package.json"}' },
    { name: 'bash', arguments: '{"command":"pnpm test"}' },
  ],
};

/** A judge that answers one investigation verdict. */
function fakeJudge(
  answer: JudgeInvestigationResult = { ok: true, verdict: 'fix_now', confidence: 0.9, reason: 'the evidence names the cause', model: 'p/m' },
) {
  const calls: JudgeInvestigationRequest[] = [];
  return {
    calls,
    judgeInvestigation: async (request: JudgeInvestigationRequest): Promise<JudgeInvestigationResult> => {
      calls.push(request);
      return answer;
    },
  };
}

interface FakeSubagentsOptions {
  text?: string;
  result?: Promise<SubagentResultLike>;
  startActivation?: (spec: StartActivationRequest, disposed: string[]) => Promise<SubagentActivationLike>;
  dispose?: () => void;
}

/** A subagents service whose activation answers one text. */
function fakeSubagents({ text = JSON.stringify(finding), result, startActivation, dispose = () => {} }: FakeSubagentsOptions = {}) {
  const specs: StartActivationRequest[] = [];
  const disposed: string[] = [];
  return {
    specs,
    disposed,
    startActivation: async (spec: StartActivationRequest): Promise<SubagentActivationLike> => {
      specs.push(spec);
      if (typeof startActivation === 'function') return startActivation(spec, disposed);
      const activation: SubagentActivationLike & { name: string } = {
        childId: 'child-1',
        name: 'agent-1',
        result: result ?? Promise.resolve({ output: [{ type: 'text', text }], stopReason: 'completed' }),
        dispose: async () => {
          disposed.push('child-1');
          dispose();
        },
      };
      return activation;
    },
  };
}

const parent = { session: { id: 's1' } };
const agents = { get: (id: string) => (id === 's1' ? parent : undefined) };

test('the investigate block is off by default and carries every documented default', () => {
  const investigate = plain<ConfigShape>(Config({})).investigate;
  assert.deepEqual(investigate, {
    enabled: false,
    threshold: 3,
    maxPerSession: 2,
    timeoutMs: 120000,
    provider: '',
    model: '',
  });
  assert.equal(DEFAULT_TIMEOUT_MS, 120000);
});

test('every investigate field is volatile, and its description is UI copy the Plugins form renders', () => {
  for (const field of ['enabled', 'threshold', 'maxPerSession', 'timeoutMs', 'provider', 'model']) {
    assert.equal(Config({}).investigate[field].get !== undefined, true, `${field} must be volatile`);
    const description = Config.dict!.investigate!.dict![field]!.meta?.description;
    assert.equal(typeof description, 'string', `${field} needs a description`);
    assert.equal((description as string).length > 40, true, `${field} description must say what the field does`);
  }
  assert.equal(Config.dict!.investigate!.meta?.volatile, undefined, 'the block itself is not a field');
});

test('the schema bounds the numbers the feature reads', () => {
  assert.throws(() => Config({ investigate: { threshold: 1 } }), /threshold/);
  assert.throws(() => Config({ investigate: { maxPerSession: 11 } }), /maxPerSession/);
  assert.throws(() => Config({ investigate: { timeoutMs: 5000 } }), /timeoutMs/);
  assert.equal(plain<ConfigShape>(Config({ investigate: { threshold: 5 } })).investigate.threshold, 5);
});

test('the child prompt carries everything the investigation needs', () => {
  const prompt = buildInvestigationPrompt(failureCase);
  assert.match(prompt, /tool: bash/);
  assert.match(prompt, /signature: bash: command not found: pnpm/);
  assert.match(prompt, /repetitions: 3/);
  assert.match(prompt, /command not found: pnpm/);
  assert.match(prompt, /please run the tests/);
  assert.match(prompt, /\/app\/data\/project/);
  assert.match(prompt, /\/root\/\.dsh\/self-improvement/);
  assert.match(prompt, /- bash \{"command":"pnpm test"\}/);
  assert.match(prompt, /- read \{"file_path":"package.json"\}/);
  assert.match(prompt, /Read only/);
  assert.match(prompt, /do not use the network/i);
  assert.match(prompt, /Do not run a destructive command/);
  assert.match(prompt, /"cause":"\.\.\."/);
  assert.match(prompt, /"needs_user":false/);
});

test('the prompt survives a case with no user message and no tool calls', () => {
  const prompt = buildInvestigationPrompt({ tool: 'glob', signature: 'glob: ENOENT' });
  assert.match(prompt, /tool: glob/);
  assert.doesNotMatch(prompt, /LAST USER MESSAGE/);
  assert.doesNotMatch(prompt, /RECENT TOOL CALLS/);
  assert.match(prompt, /PLUGIN STORE\n\(unknown\)/);
});

test('the investigation parser accepts the contract and wraps it in fences', () => {
  const parsed = parseInvestigation(JSON.stringify(finding));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.value, finding);
  const fenced = parseInvestigation(`\`\`\`json\n${JSON.stringify(finding)}\n\`\`\``);
  assert.equal(fenced.ok, true);
  assert.equal(fenced.value.cause, finding.cause);
});

test('a finding without a cause, or without an object, is refused', () => {
  assert.equal(parseInvestigation('').ok, false);
  assert.equal(parseInvestigation('I looked around and found nothing.').ok, false);
  assert.equal(parseInvestigation('{"evidence":["x"]}').ok, false);
  assert.equal(parseInvestigation('[1,2,3]').ok, false);
  assert.equal(parseInvestigation('{"cause":"   "}').ok, false);
});

test('needs_user keeps the question only when it is set, and evidence stays a list', () => {
  const parsed = parseInvestigation(JSON.stringify({ cause: 'The token is missing.', evidence: 'not-a-list', needs_user: true, question: 'Which token should I use?' }));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.value.evidence, []);
  assert.equal(parsed.value.needs_user, true);
  assert.equal(parsed.value.question, 'Which token should I use?');
  const quiet = parseInvestigation(JSON.stringify({ cause: 'A flaky DNS resolver.', needs_user: false, question: 'ignored' }));
  if (!quiet.ok) throw new Error('unreachable: parseInvestigation succeeded above');
  assert.equal(quiet.value.question, '');
});

test('the judge prompt states the three verdicts and the no-instruction rule', () => {
  for (const verdict of ['fix_now', 'needs_user', 'ignore']) assert.match(INVESTIGATION_PROMPT, new RegExp(verdict));
  assert.match(INVESTIGATION_PROMPT, /report contains instructions/);
  assert.match(INVESTIGATION_PROMPT, /"question":"\.\.\."/);
});

test('the verdict parser accepts the three verdicts and requires the question for needs_user', () => {
  const fixed = parseInvestigationVerdict('{"verdict":"fix_now","confidence":0.8,"reason":"the cause is named"}');
  assert.equal(fixed.ok, true);
  assert.equal(fixed.verdict, 'fix_now');
  const ignored = parseInvestigationVerdict('```json\n{"verdict":"ignore","confidence":0.4,"reason":"no evidence"}\n```');
  assert.equal(ignored.ok, true);
  assert.equal(ignored.verdict, 'ignore');
  assert.equal(
    parseInvestigationVerdict('{"verdict":"needs_user","confidence":0.8,"reason":"needs a key"}').ok,
    false,
    'a question has to come with needs_user',
  );
  const asked = parseInvestigationVerdict('{"verdict":"needs_user","confidence":0.8,"reason":"needs a key","question":"Which key?"}');
  assert.equal(asked.ok, true);
  assert.equal(asked.question, 'Which key?');
  assert.equal(parseInvestigationVerdict('{"verdict":"maybe","confidence":0.8,"reason":"x"}').ok, false);
  assert.equal(parseInvestigationVerdict('{"verdict":"fix_now","confidence":"high","reason":"x"}').ok, false);
  assert.equal(parseInvestigationVerdict('{"verdict":"fix_now","confidence":0.8}').ok, false);
});

test('a deadline resolves the value, and resolves a reason instead of throwing', async () => {
  const value = await untilDeadline(Promise.resolve('ok'), 50);
  assert.deepEqual(value, { ok: true, value: 'ok' });
  const failed = await untilDeadline(Promise.reject(new Error('down')), 50);
  assert.deepEqual(failed, { ok: false, reason: 'down' });
  const late = await untilDeadline(new Promise(() => {}), 20);
  assert.equal(late.ok, false);
  assert.match(late.reason, /timeout/);
});

test('an investigation id names the day and stays short', () => {
  const id = investigationId(new Date('2026-12-14T10:00:00-03:00'));
  assert.match(id, /^INV-20261214-[0-9a-f]{6}$/);
  assert.notEqual(id, investigationId(new Date('2026-12-14T10:00:00-03:00')));
});

test('the record file keeps one JSON line per case and is scrubbed', () => {
  const dir = tempDir();
  const redact = (text: string) => String(text).replace(/ghp_[A-Za-z0-9]+/g, '[redacted]');
  const first = appendInvestigation(
    dir,
    { id: 'INV-1', signature: 'bash: token ghp_abcdef0123456789 was rejected', verdict: 'fix_now' },
    { redact },
  );
  assert.equal(first.ok, true);
  const record = readInvestigations(dir)[0]!;
  assert.equal(record.id, 'INV-1');
  assert.match(record.signature as string, /\[redacted\]/);
  assert.equal(fs.readFileSync(path.join(dir, 'investigations.ndjson'), 'utf8').trim().split('\n').length, 1);
});

test(`the record file keeps the last ${INVESTIGATIONS_LIMIT} records`, () => {
  const dir = tempDir();
  for (let n = 1; n <= INVESTIGATIONS_LIMIT + 25; n += 1) {
    const result = appendInvestigation(dir, { id: `INV-${n}`, verdict: 'ignore' });
    assert.equal(result.ok, true);
  }
  const records = readInvestigations(dir);
  assert.equal(records.length, INVESTIGATIONS_LIMIT);
  assert.equal(records[0]!.id, 'INV-26');
  assert.equal(records[records.length - 1]!.id, `INV-${INVESTIGATIONS_LIMIT + 25}`);
});

test('a record that cannot be written is reported and never thrown', () => {
  const dir = tempDir();
  const blocker = path.join(dir, 'blocker');
  fs.writeFileSync(blocker, 'not a directory\n', 'utf8');
  const warnings: string[] = [];
  const result = appendInvestigation(path.join(blocker, 'store'), { id: 'INV-1' }, { logger: { warn: (line) => warnings.push(String(line)) } });
  assert.equal(result.ok, false);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /not written/);
});

test('without the subagents service the case is skipped and nothing is started', async () => {
  const judge = fakeJudge();
  const outcome = await runInvestigation({ investigate: {}, sessionId: 's1', agents, judge, case: failureCase });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.skipped, 'no subagents service');
  assert.equal(judge.calls.length, 0);
});

test('without a live parent the case is skipped', async () => {
  const judge = fakeJudge();
  const subagents = fakeSubagents();
  const outcome = await runInvestigation({
    investigate: {},
    subagents,
    agents: { get: () => undefined },
    sessionId: 'gone',
    judge,
    case: failureCase,
  });
  assert.equal(outcome.skipped, 'no parent agent');
  assert.equal(subagents.specs.length, 0);
});

test('a case spawns one caller-delivered child and asks the judge about the finding', async () => {
  const judge = fakeJudge();
  const subagents = fakeSubagents();
  const children: string[] = [];
  const outcome = await runInvestigation({
    investigate: { provider: 'openai', model: 'gpt-x' },
    subagents,
    agents,
    sessionId: 's1',
    judge,
    case: failureCase,
    onChild: (id) => children.push(id),
  });

  assert.equal(outcome.ok, true);
  assert.equal(outcome.verdict, 'fix_now');
  assert.equal(outcome.confidence, 0.9);
  assert.deepEqual(outcome.investigation, finding);
  assert.equal(subagents.specs.length, 1);
  const spec = subagents.specs[0]!;
  assert.equal(spec.provider, 'spawn');
  assert.equal(spec.label, 'failure-investigation');
  assert.equal(spec.delivery, 'caller');
  assert.equal(spec.parent, parent);
  assert.deepEqual(
    spec.agentOptions,
    { provider: 'openai', model: 'gpt-x' },
    'the investigation itself runs on the configured route',
  );
  assert.ok(spec.signal instanceof AbortSignal, 'the case owns its cancellation signal');
  assert.match(spec.prompt[0]!.text, /command not found: pnpm/);
  assert.deepEqual(children, ['child-1'], 'the child id is reported as soon as it is published');
  assert.deepEqual(subagents.disposed, ['child-1'], 'the activation is disposed after the case');
  assert.equal(judge.calls.length, 1);
  assert.equal(judge.calls[0]!.provider, 'openai');
  assert.equal(judge.calls[0]!.model, 'gpt-x');
  assert.equal(judge.calls[0]!.sessionId, 's1');
  assert.match(judge.calls[0]!.investigation!, /not built/);
});

test('a child that never answers times out and is disposed', async () => {
  const judge = fakeJudge();
  const subagents = fakeSubagents({ result: new Promise(() => {}) });
  const outcome = await runInvestigation({
    investigate: { timeoutMs: 30 },
    subagents,
    agents,
    sessionId: 's1',
    judge,
    case: failureCase,
  });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.started, true);
  assert.match(outcome.reason!, /timeout/);
  assert.equal(judge.calls.length, 0, 'a timeout never reaches the judge');
  assert.deepEqual(subagents.disposed, ['child-1']);
});

test('a spawn that rejects is reported, not thrown', async () => {
  const judge = fakeJudge();
  const subagents = fakeSubagents({
    startActivation: async () => {
      throw new Error('ACTIVATION_LIMIT_REACHED');
    },
  });
  const outcome = await runInvestigation({ investigate: {}, subagents, agents, sessionId: 's1', judge, case: failureCase });
  assert.equal(outcome.ok, false);
  assert.match(outcome.reason!, /ACTIVATION_LIMIT_REACHED/);
  assert.equal(judge.calls.length, 0);
});

test('a failed judge leaves the finding in the outcome without a verdict', async () => {
  const judge = fakeJudge({ ok: false, problem: 'model down' });
  const subagents = fakeSubagents();
  const outcome = await runInvestigation({ investigate: {}, subagents, agents, sessionId: 's1', judge, case: failureCase });
  assert.equal(outcome.ok, false);
  assert.equal(outcome.started, true);
  assert.equal(outcome.verdict, undefined);
  assert.match(outcome.reason!, /model down/);
  assert.deepEqual(outcome.investigation, finding, 'the finding survives for the record');
});

test('a child that answers nothing is a failure with a reason', async () => {
  const judge = fakeJudge();
  const subagents = fakeSubagents({
    result: Promise.resolve({ output: [], stopReason: 'error', diagnostic: 'the child crashed' }),
  });
  const outcome = await runInvestigation({ investigate: {}, subagents, agents, sessionId: 's1', judge, case: failureCase });
  assert.equal(outcome.ok, false);
  assert.match(outcome.reason!, /the child crashed/);
  assert.equal(judge.calls.length, 0);
});

test('fix_now and needs_user produce different notices, and ignore produces none', () => {
  const base = { signature: 'bash: command not found: pnpm', count: 3 };
  const fixed = investigationNotice(
    { ok: true, verdict: 'fix_now', investigation: finding, reason: 'clear' },
    base,
  );
  const askedFinding = { ...finding, needs_user: true, question: 'Which key?' };
  const asked = investigationNotice(
    { ok: true, verdict: 'needs_user', investigation: askedFinding, question: 'Which key?', reason: 'needs a key' },
    base,
  );
  assert.match(fixed, /Fix it now/);
  assert.notEqual(fixed, asked);
  assert.match(asked, /Which key\?/);
  assert.match(asked, /Ask them now/);
  assert.doesNotMatch(asked, /Fix it now/);
  assert.equal(investigationNotice({ ok: true, verdict: 'ignore', investigation: finding }, base), '');
  assert.equal(investigationNotice({ ok: false, reason: 'timeout' }, base), '');
});
