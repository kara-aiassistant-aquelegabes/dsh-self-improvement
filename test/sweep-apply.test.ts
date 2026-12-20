import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { AGENTS_BACKUPS_KEPT, applyPromotion } from '../dist/sweep.js';
import { lesson, rewriteField, rewriteSection, run, setField, storeWithPromotion } from './sweep-harness.ts';

test('an enabled sweep writes the rule once and marks both records', () => {
  const { store, agents, entryId, promoId, config } = storeWithPromotion({ promotion: { autoApply: true } });
  const report = run(store, config);
  assert.equal(report.applied, 1, 'exactly one promotion is applied');
  const text = fs.readFileSync(agents, 'utf8');
  assert.match(text, /Read the exit code before claiming anything passed\./);
  assert.match(text, /\(LRN-\d{8}-\d{3}, seen 3x since 2026-11-01\)/);
  assert.match(text, /A fact that was already here/, 'the earlier content survives');
  assert.equal(store.get(entryId)!.status, 'promoted');
  assert.equal(store.get(promoId)!.state, 'applied');
  assert.equal(store.get(promoId)!.review.length > 0, true);
});

test('a second sweep does not write the same rule again', () => {
  const { store, agents, config } = storeWithPromotion({ promotion: { autoApply: true } });
  run(store, config);
  const after = fs.readFileSync(agents, 'utf8');
  const report = run(store, config);
  assert.equal(report.applied + report.skipped + report.refused, 0, 'nothing is eligible the second time');
  assert.equal(fs.readFileSync(agents, 'utf8'), after);
});

test('a rule already in the file is recorded without a second write', () => {
  const { store, agents, promoId, config } = storeWithPromotion({ promotion: { autoApply: true } });
  fs.writeFileSync(agents, '# About the user\n\n- Read the exit code before claiming anything passed. (LRN-20260101-001, seen 9x)\n', 'utf8');
  const report = run(store, config);
  assert.equal(report.applied, 0);
  assert.equal(report.skipped, 1);
  assert.equal(fs.readFileSync(agents, 'utf8').match(/Read the exit code/g)!.length, 1, 'the line is not duplicated');
  assert.equal(store.get(promoId)!.state, 'applied');
});

test('a rule above the quality bar is refused instead of applied', () => {
  const { store, agents, entryId, promoId, config } = storeWithPromotion({ promotion: { autoApply: true } });
  rewriteSection(store, 'LEARNINGS.md', 'Action', 'Consider reading the exit code.');
  const before = fs.readFileSync(agents, 'utf8');
  const report = run(store, config);
  assert.equal(report.applied, 0);
  assert.equal(report.refused, 1);
  assert.equal(fs.readFileSync(agents, 'utf8'), before, 'the file is untouched');
  assert.equal(store.get(entryId)!.status, 'pending', 'the entry is not marked promoted');
  assert.equal(store.get(promoId)!.state, 'rejected');
  assert.match(store.get(promoId)!.resolution, /hedges/);
});

test('a skill promotion is never applied automatically', () => {
  const { store, agents, promoId, config } = storeWithPromotion({ promotion: { autoApply: true } });
  setField(store, 'PROMOTIONS.md', promoId, 'Target', 'skill');
  assert.equal(store.get(promoId)!.target, 'skill', 'the fixture set a target the sweep can see');
  const before = fs.readFileSync(agents, 'utf8');
  const report = run(store, config);
  assert.equal(report.applied, 0);
  assert.equal(fs.readFileSync(agents, 'utf8'), before);
  assert.equal(store.get(promoId)!.state, 'pending', 'a skill promotion stays for the tool or judge');
});

test('the shared writer inserts a rule under the learned-rules heading', () => {
  const { store, dir, entryId, promoId, config } = storeWithPromotion();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# About the user\n\n## Learned rules\n\n- An older rule.\n\n## Technical environment\n\n- A fact.\n', 'utf8');
  const result = applyPromotion(store, store.get(promoId)!, {
    kind: 'agents',
    path: agents,
    snippet: '- Read the exit code before claiming anything passed.',
    rule: 'Read the exit code before claiming anything passed.',
    entryId,
    config,
    decidedBy: 'agent',
  });
  assert.equal(result.ok, true);
  assert.equal(result.created, true);
  const text = fs.readFileSync(agents, 'utf8');
  const learned = text.slice(text.indexOf('## Learned rules'), text.indexOf('## Technical environment'));
  assert.match(learned, /Read the exit code/);
  assert.doesNotMatch(text.slice(text.indexOf('## Technical environment')), /Read the exit code/);
  assert.equal(store.get(promoId)!.state, 'applied');
  assert.equal(store.get(entryId)!.status, 'promoted');
});

test('a dated learned-rules heading is the same section, never a reason to add a second one', () => {
  const { store, dir, entryId, promoId, config } = storeWithPromotion();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(
    agents,
    '# About the user\n\n## Learned rules (applied 2026-12-12 from the ledger)\n\n- An older rule.\n\n## Expected working style\n\n- A style note.\n',
    'utf8',
  );
  const result = applyPromotion(store, store.get(promoId)!, {
    kind: 'agents',
    path: agents,
    snippet: '- Read the exit code before claiming anything passed.',
    rule: 'Read the exit code before claiming anything passed.',
    entryId,
    config,
    decidedBy: 'agent',
  });
  assert.equal(result.created, true);
  const text = fs.readFileSync(agents, 'utf8');
  assert.equal(text.match(/^## Learned rules/gm)?.length, 1, 'the dated heading is reused, never duplicated');
  const learned = text.slice(text.indexOf('## Learned rules'), text.indexOf('## Expected working style'));
  assert.match(learned, /Read the exit code/);
  assert.doesNotMatch(text.slice(text.indexOf('## Expected working style')), /Read the exit code/);
});

test('a file with no learned-rules heading gets one at the end', () => {
  const { store, dir, entryId, promoId, config } = storeWithPromotion();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# About the user\n\n- A fact that was already here.\n', 'utf8');
  const result = applyPromotion(store, store.get(promoId)!, {
    kind: 'agents',
    path: agents,
    snippet: '- Read the exit code before claiming anything passed.',
    rule: 'Read the exit code before claiming anything passed.',
    entryId,
    config,
    decidedBy: 'agent',
  });
  assert.equal(result.created, true);
  const text = fs.readFileSync(agents, 'utf8');
  assert.match(text, /## Learned rules\n\n- Read the exit code/);
  assert.match(text, /- A fact that was already here\./);
});

test('the shared writer creates a skill and refuses to overwrite an existing one', () => {
  const { store, dir, entryId, promoId, config } = storeWithPromotion();
  const skillPath = path.join(dir, 'skills', 'verify-exit-code', 'SKILL.md');
  const rule = 'Read the exit code before claiming anything passed.';
  const written = applyPromotion(store, store.get(promoId)!, {
    kind: 'skill',
    path: skillPath,
    snippet: `---\nname: verify-exit-code\n---\n\n${rule}\n`,
    rule,
    entryId,
    config,
    decidedBy: 'agent',
  });
  assert.equal(written.ok, true);
  assert.equal(written.created, true);
  assert.match(fs.readFileSync(skillPath, 'utf8'), /Read the exit code/);
  const again = applyPromotion(store, store.get(promoId)!, {
    kind: 'skill',
    path: skillPath,
    snippet: 'ignored\n',
    rule,
    entryId,
    config,
    decidedBy: 'agent',
  });
  assert.equal(again.created, false);

  const other = store.log({ ...lesson, pattern: 'other-skill' }).entry;
  const otherPromo = store.createPromotion(other.id);
  fs.writeFileSync(skillPath, '---\nname: other\n---\n\nUse a different rule.\n', 'utf8');
  const refused = applyPromotion(store, store.get(otherPromo!.id)!, {
    kind: 'skill',
    path: skillPath,
    snippet: 'ignored\n',
    rule: 'A different rule that is not there.',
    entryId: other.id,
    config,
    decidedBy: 'agent',
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.writeFailed, true);
  assert.match(refused.problem!, /already exists/);
});

test('maxPerRun bounds how much one sweep applies', () => {
  const { store, agents, config } = storeWithPromotion({ promotion: { autoApply: true, maxPerRun: 1 } });
  const second = store.log({ ...lesson, pattern: 'second-rule', summary: 'A second lesson that also crossed the line.' }).entry;
  rewriteField(store, 'LEARNINGS.md', 'Count', '3', true);
  rewriteField(store, 'LEARNINGS.md', 'Tasks', '3', true);
  store.createPromotion(second.id);
  run(store, config);
  assert.equal(fs.readFileSync(agents, 'utf8').match(/^- /gm)!.length, 2, 'one new rule next to the pre-existing fact');
  const promotions = store.search({ type: 'promotion', limit: 50 }).entries;
  assert.equal(promotions.filter((row) => store.get(row.id)!.state === 'applied').length, 1, 'only one of the two is applied');
});

test('backups of the agents file are capped instead of growing without bound', () => {
  const { store, dir, agents, config } = storeWithPromotion({ promotion: { autoApply: true } });
  // A directory already holding more snapshots than the cap allows.
  for (let index = 0; index < AGENTS_BACKUPS_KEPT + 5; index += 1) {
    fs.writeFileSync(`${agents}.bak-2026-01-${String(index + 1).padStart(2, '0')}T00-00-00-000Z`, 'old\n', 'utf8');
  }
  run(store, config);
  const kept = fs.readdirSync(dir).filter((name) => name.startsWith('AGENTS.md.bak-'));
  assert.equal(kept.length, AGENTS_BACKUPS_KEPT, 'the cap holds after a write');
});

test('the write leaves no temp file behind', () => {
  const { store, dir, config } = storeWithPromotion({ promotion: { autoApply: true } });
  run(store, config);
  assert.equal(fs.readdirSync(dir).filter((name) => name.includes('.tmp-')).length, 0);
});
