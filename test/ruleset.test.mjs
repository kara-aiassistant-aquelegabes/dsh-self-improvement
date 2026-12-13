import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../lib/store.js';
import { buildRulesetPolicy, exportRulesetPolicy, readRulesetReport, reportSummary, rulesetPaths } from '../lib/ruleset.js';

const RULE = 'Read the exit code before claiming a test passed.';
const CHECK = { type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' };

function setup() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ruleset-'));
  const dshHome = path.join(root, 'dsh');
  fs.mkdirSync(dshHome, { recursive: true });
  const store = openStore({ dir: path.join(root, 'store') });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'verify-exit-code',
    summary: 'Claimed a pass without reading the exit code.',
    details: 'The runner printed FAILED.',
    action: RULE,
    area: 'tests',
  }).entry;
  const record = store.proposePromotion(entry.id, {
    target: 'agents-global',
    rule: RULE,
    check: JSON.stringify(CHECK),
    snippet: `- ${RULE}`,
  });
  store.update(record.id, { state: 'applied', path: path.join(dshHome, 'AGENTS.md') });
  return { root, dshHome, store, entry, record };
}

test('a check becomes a ruleset bind; a rule without one stays unbound', () => {
  const { store, entry } = setup();
  const second = store.log({
    type: 'correction',
    pattern: 'second-rule',
    summary: 'A semantic rule.',
    details: 'No predicate.',
    action: 'Be careful.',
  }).entry;
  const record = store.proposePromotion(second.id, { target: 'agents-global', rule: 'Be careful.', snippet: '- Be careful.' });
  store.update(record.id, { state: 'applied' });
  const policy = buildRulesetPolicy(store);
  assert.equal(policy.version, 1);
  assert.equal(policy.rules.length, 2);
  const checked = policy.rules.find((rule) => rule.id.includes('verify-exit-code'));
  assert.equal(checked.observe.bind.type, 'regex');
  assert.equal(checked.observe.bind.pattern, '^git push');
  const semantic = policy.rules.find((rule) => rule.id.includes('second-rule'));
  assert.equal(semantic.observe.bind, undefined);
  assert.ok(policy.rules.every((rule) => /^[a-z][a-z0-9-]*$/.test(rule.id)));
});

test('export creates a JSON policy, then merges into a JSON policy and backs it up', () => {
  const { dshHome, store } = setup();
  const { policy: policyPath } = rulesetPaths(dshHome);
  const first = exportRulesetPolicy(dshHome, store);
  assert.equal(first.written, true);
  assert.equal(first.merged, false);
  const created = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
  assert.equal(created.rules.length, 1);

  fs.writeFileSync(policyPath, JSON.stringify({ version: 1, rules: [{ id: 'foreign', kind: 'protocol', title: 'Foreign', text: 'Keep me.' }] }, null, 2));
  const second = exportRulesetPolicy(dshHome, store);
  assert.equal(second.merged, true);
  const merged = JSON.parse(fs.readFileSync(policyPath, 'utf8'));
  assert.ok(merged.rules.some((rule) => rule.id === 'foreign'));
  assert.ok(merged.rules.some((rule) => rule.id.startsWith('si-')));
  assert.ok(fs.readdirSync(dshHome + '/workspace').some((name) => name.startsWith('policy.yaml.bak-')));
});

test('an existing YAML policy is left alone and the rules go to a sidecar', () => {
  const { dshHome, store } = setup();
  const { policy: policyPath } = rulesetPaths(dshHome);
  fs.mkdirSync(path.dirname(policyPath), { recursive: true });
  const yaml = 'version: 1\nrules:\n  - id: foreign\n    kind: protocol\n    title: Foreign\n    text: Keep me.\n';
  fs.writeFileSync(policyPath, yaml);
  const result = exportRulesetPolicy(dshHome, store);
  assert.equal(result.sidecar, true);
  assert.equal(fs.readFileSync(policyPath, 'utf8'), yaml);
  assert.equal(fs.existsSync(`${policyPath}.self-improvement.yaml`), true);
});

test('the report reader is explicit about missing and invalid files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ruleset-report-'));
  const missing = readRulesetReport(path.join(dir, 'none.json'));
  assert.equal(missing.available, false);
  assert.equal(missing.reason, 'not-found');
  const reportPath = path.join(dir, 'report.json');
  fs.writeFileSync(reportPath, '{ not json');
  assert.equal(readRulesetReport(reportPath).reason, 'invalid');
  fs.writeFileSync(reportPath, JSON.stringify({ at: '2026-12-13T00:00:00Z', summary: { pass: 1, violation: 1, unknown: 1 }, rows: [{ id: 'si-a', status: 'violation', title: 'A', hits: 1, base: 2, detail: 'evidence' }] }));
  const read = readRulesetReport(reportPath);
  assert.equal(read.available, true);
  const summary = reportSummary(read.report);
  assert.equal(summary.summary.violation, 1);
  assert.equal(summary.rows[0].status, 'violation');
});
