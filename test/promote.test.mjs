import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { agentsSnippet, buildProposal, hashOf, readTarget, resolveTarget, ruleProblem, skillDocument } from '../lib/promote.js';

const entry = {
  id: 'LRN-20261204-001',
  type: 'correction',
  area: 'tests',
  pattern: 'verify-exit-code',
  count: 3,
  first: '2026-12-01',
  summary: 'A pass was claimed without reading the exit code.',
  details: 'Claimed a pass without reading the exit code.',
  quote: 'the runner printed FAILED and exited 1',
  session: 'session-42',
  memory: 'directive',
  action: 'Read the exit code before claiming anything passed.',
};

test('targets resolve under the home and the project', () => {
  const home = '/home/u/.dsh';
  assert.equal(resolveTarget('agents-global', { dshHome: home, cwd: '/p' }).path, path.join(home, 'AGENTS.md'));
  assert.equal(resolveTarget('agents-project', { dshHome: home, cwd: '/p' }).path, '/p/AGENTS.md');
  const skill = resolveTarget('skill', { dshHome: home, cwd: '/p', pattern: 'verify-exit-code' });
  assert.equal(skill.path, path.join(home, 'skills', 'verify-exit-code', 'SKILL.md'));
  assert.throws(() => resolveTarget('elsewhere', { dshHome: home, cwd: '/p' }), /unknown promotion target/);
});

test('a rule that hedges is refused', () => {
  assert.equal(ruleProblem(''), 'the rule is empty');
  assert.match(ruleProblem('x'.repeat(400)), /above 320/);
  assert.match(ruleProblem('one\ntwo\nthree'), /more than two lines/);
  assert.match(ruleProblem('Consider reading the exit code'), /hedges/);
  assert.equal(ruleProblem('Read the exit code before claiming a pass.'), undefined);
});

test('the agents snippet is one line with its evidence', () => {
  const line = agentsSnippet(entry, 'Read the exit code before claiming a pass.');
  assert.equal(line.split('\n').length, 1);
  assert.match(line, /LRN-20261204-001/);
  assert.match(line, /seen 3x since 2026-12-01/);
});

test('the skill document has valid frontmatter', () => {
  const doc = skillDocument(entry, 'Read the exit code before claiming a pass.', 'verify-exit-code');
  assert.match(doc, /^---\nname: verify-exit-code\ndescription: "Read the exit code/);
  assert.match(doc, /## When to use/);
  assert.match(doc, /## How to check/);
  assert.match(doc, /## Example/);
  assert.match(doc, /## Evidence/);
  assert.match(doc, /Memory: directive/);
  assert.match(doc, /Quote: the runner printed FAILED/);
  assert.match(doc, /Session: session-42/);
});

test('buildProposal reports the target state without writing it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'promote-'));
  const target = path.join(dir, 'AGENTS.md');
  const empty = buildProposal(entry, 'agents-global', {
    dshHome: dir,
    cwd: dir,
    rule: 'Read the exit code before claiming a pass.',
  });
  assert.equal(empty.exists, false);
  assert.equal(empty.alreadyPresent, false);
  assert.equal(empty.currentHash, hashOf(''));
  fs.writeFileSync(target, '# Notes\n');
  const filled = buildProposal(entry, 'agents-global', {
    dshHome: dir,
    cwd: dir,
    rule: 'Read the exit code before claiming a pass.',
  });
  assert.equal(filled.exists, true);
  assert.equal(filled.alreadyPresent, false);
  assert.match(filled.instructions, /Append the snippet/);
  fs.appendFileSync(target, `- Read the exit code before claiming a pass.\n`);
  const present = buildProposal(entry, 'agents-global', {
    dshHome: dir,
    cwd: dir,
    rule: 'Read the exit code before claiming a pass.',
  });
  assert.equal(present.alreadyPresent, true);
  assert.equal(readTarget(path.join(dir, 'missing.md')), '');
});

test('a configured agents file wins over the home default', () => {
  const home = '/home/u/.dsh';
  const custom = '/srv/notes/AGENTS.md';
  // Both paths read the proposal, and the configured one wins: a proposal that
  // pointed at the home file while the sweep writes the configured file would
  // be an instruction about a file nothing else uses.
  assert.equal(resolveTarget('agents-global', { dshHome: home, cwd: '/p' }).path, path.join(home, 'AGENTS.md'));
  assert.equal(resolveTarget('agents-global', { dshHome: home, cwd: '/p', agentsFile: custom }).path, path.resolve(custom));
  assert.equal(resolveTarget('agents-global', { dshHome: home, cwd: '/p', agentsFile: '   ' }).path, path.join(home, 'AGENTS.md'));
});

test('the proposal and the sweep build the same snippet', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'promote-'));
  const rule = 'Read the exit code before claiming a pass.';
  const proposal = buildProposal(entry, 'agents-global', { dshHome: dir, cwd: dir, rule });
  // One builder, two callers: the automatic write and the proposal a person
  // approves cannot format the same rule differently.
  assert.equal(proposal.snippet, agentsSnippet(entry, rule));
  assert.match(proposal.snippet, /\(LRN-20261204-001, seen 3x since 2026-12-01\)/);
});
