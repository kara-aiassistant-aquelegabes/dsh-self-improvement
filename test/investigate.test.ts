/**
 * The investigation module on its own: the config block, the prompt the child
 * receives, the parsers, the deadline, the record file and the case runner.
 *
 * The mount-level wiring (threshold, budget, child skip, delivery) lives in
 * `investigate-mount.test.mjs`; this file never touches a session.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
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
  parseInvestigation,
  readInvestigations,
  untilDeadline,
} from '../dist/investigate.js';
import { INVESTIGATION_PROMPT } from '../dist/judge/prompt.js';
import { parseInvestigationVerdict } from '../dist/judge/parse.js';
import type { ConfigShape } from '../dist/types.js';
import { failureCase, finding, tempDir } from './investigate-harness.ts';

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
  // Replace GitHub-token-shaped strings with a redaction marker.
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
