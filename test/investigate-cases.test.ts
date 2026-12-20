import assert from 'node:assert/strict';
import { test } from 'node:test';
import { investigationNotice, runInvestigation } from '../dist/investigate.js';
import { agents, failureCase, fakeJudge, fakeSubagents, finding, parent } from './investigate-harness.ts';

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
