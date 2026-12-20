/**
 * Automatic application and closing: the opt-in half of the promotion loop.
 *
 * Every test starts from the documented default (both switches off) unless it
 * turns one on, because "the feature is off and nothing happened" is the
 * property a person reading the design doc cares about most.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../dist/store.js';
import { AGENTS_BACKUPS_KEPT, agentsTargetOf, applyPromotion, sweep } from '../dist/sweep.js';
import { agentsSnippet, ruleLine, rulePresent, ruleProblem } from '../dist/rules.js';
import type { StoreLike } from '../dist/types.js';
import type { SweepConfigLike } from '../dist/sweep.js';

interface StoreWithPromotionOptions {
  promotion?: SweepConfigLike['promotion'];
  autoResolve?: SweepConfigLike['autoResolve'];
}
interface StoreWithEntryOptions {
  promotion?: SweepConfigLike['promotion'];
  autoResolve?: SweepConfigLike['autoResolve'];
}

/** @returns {string} */
function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'sweep-'));
}

const lesson = {
  type: 'correction',
  summary: 'I claimed the tests passed without reading the exit code.',
  details: 'The command printed FAIL and exited 1.',
  action: 'Read the exit code before claiming anything passed.',
  pattern: 'verify-exit-code',
};

/** Replace the prose of one section in a store file, then reopen it. */
function rewriteSection(store: StoreLike, file: string, heading: string, body: string) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const pattern = new RegExp(`(### ${heading}\\n)[\\s\\S]*?(?=\\n### |\\n<!-- end)`);
  fs.writeFileSync(target, text.replace(pattern, `$1${body}\n`), 'utf8');
  store.refresh();
}

/** Replace every occurrence of a `- Field: value` line in a store file. */
function rewriteField(store: StoreLike, file: string, field: string, value: string, all = false) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const flags = all ? 'gm' : 'm';
  fs.writeFileSync(target, text.replace(new RegExp(`^- ${field}: .*$`, flags), `- ${field}: ${value}`), 'utf8');
  store.refresh();
}

/**
 * Set a field on a block, adding the line when the block does not carry it.
 *
 * A field rendered with an empty value can still appear as `- target: ` with
 * nothing after the colon, so the fixture has to replace that line when it is
 * there and only insert when it is not.
 */
function setField(store: StoreLike, file: string, id: string, field: string, value: string) {
  const target = path.join(store.dir, file);
  const text = fs.readFileSync(target, 'utf8');
  const block = new RegExp(`(## \\[${id}\\] \\S+\\n)([\\s\\S]*?)(?=\\n## \\[|\\n<!-- end)`);
  const found = block.exec(text);
  assert.ok(found !== null, `block ${id} is in ${file}`);
  const line = new RegExp(`^- ${field}: .*$`, 'im');
  const body = line.test(found[2]!) ? found[2]!.replace(line, `- ${field}: ${value}`) : `\n- ${field}: ${value}\n${found[2]!}`;
  fs.writeFileSync(target, text.replace(block, `$1${body}`), 'utf8');
  store.refresh();
}

/**
 * A store holding one entry past the threshold, with the promotion the store
 * created for it.
 *
 * @param {object} [options]
 * @returns {{store: object, dir: string, agents: string, entryId: string, promoId: string, config: object}}
 */
function storeWithPromotion(options: StoreWithPromotionOptions = {}) {
  const dir = tempDir();
  const agents = path.join(dir, 'AGENTS.md');
  fs.writeFileSync(agents, '# About the user\n\n- A fact that was already here.\n', 'utf8');
  const store = openStore({ dir });
  store.ensure();
  const first = store.log(lesson).entry;
  rewriteField(store, 'LEARNINGS.md', 'Count', '3');
  rewriteField(store, 'LEARNINGS.md', 'Tasks', '3');
  rewriteField(store, 'LEARNINGS.md', 'First', '2026-11-01');
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-11-20');
  const promo = store.createPromotion(first.id);
  assert.ok(promo !== undefined, 'the fixture reached the promotion threshold');
  const config: SweepConfigLike = {
    promotion: { agentsFile: agents, ...(options.promotion ?? {}) },
    ...(options.autoResolve ? { autoResolve: options.autoResolve } : {}),
  };
  return { store, dir, agents, entryId: first.id, promoId: promo.id, config };
}

/**
 * A store with one plain entry and no promotion, for the closing rules.
 *
 * @param {object} [options]
 * @returns {{store: object, dir: string, entryId: string, config: object}}
 */
function storeWithEntry(options: StoreWithEntryOptions = {}) {
  const dir = tempDir();
  const store = openStore({ dir });
  store.ensure();
  const entry = store.log(lesson).entry;
  const config: SweepConfigLike = {
    promotion: { agentsFile: path.join(dir, 'AGENTS.md') },
    autoResolve: { enabled: true, afterDays: 7, ...(options.autoResolve ?? {}) },
    ...(options.promotion ? { promotion: options.promotion } : {}),
  };
  return { store, dir, entryId: entry.id, config };
}

const run = (store: StoreLike, config: SweepConfigLike, dshHome?: string) => sweep(store, { config, dshHome: dshHome ?? '' });

test('automatic application is off by default and writes nothing', () => {
  const { store, agents, config } = storeWithPromotion();
  const before = fs.readFileSync(agents, 'utf8');
  const report = run(store, config);
  assert.equal(report.path, '');
  assert.equal(report.applied, 0);
  assert.equal(fs.readFileSync(agents, 'utf8'), before);
});

test('an empty agentsFile resolves to the DSH home, and only when the switch is on', () => {
  assert.equal(agentsTargetOf({ promotion: {} }, '/h/.dsh'), '');
  assert.equal(agentsTargetOf({ promotion: { autoApply: false } }, '/h/.dsh'), '');
  assert.equal(agentsTargetOf({ promotion: { autoApply: true } }, '/h/.dsh'), path.join('/h/.dsh', 'AGENTS.md'));
  assert.equal(agentsTargetOf({ promotion: { autoApply: true, agentsFile: '/tmp/x/AGENTS.md' } }, '/h/.dsh'), '/tmp/x/AGENTS.md');
});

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

test('an aged single-sighting entry is closed when autoResolve is on', () => {
  const { store, entryId, config } = storeWithEntry();
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  const report = run(store, config);
  const row = store.get(entryId)!;
  assert.equal(report.resolved, 1);
  assert.equal(row.status, 'resolved');
  assert.equal(row.decidedBy, 'auto-resolve', 'a closure by time is distinguishable from one by hand');
  assert.match(row.resolution, /without a repeat/);
});

test('a fresh single-sighting entry is not closed', () => {
  const { store, entryId, config } = storeWithEntry();
  const report = run(store, config);
  assert.equal(report.resolved, 0);
  assert.equal(store.get(entryId)!.status, 'pending');
});

test('an entry an active promotion covers is never closed', () => {
  const { store, entryId, config } = storeWithPromotion({ autoResolve: { enabled: true, afterDays: 7 } });
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  const report = run(store, config);
  assert.equal(report.resolved, 0, 'the promotion keeps it alive');
  assert.equal(store.get(entryId)!.status, 'pending');
});

test('autoResolve is off unless the switch says otherwise', () => {
  const { store, entryId, config } = storeWithEntry({ autoResolve: { enabled: false } });
  rewriteField(store, 'LEARNINGS.md', 'Last', '2026-01-01');
  assert.equal(run(store, config).resolved, 0);
  assert.equal(store.get(entryId)!.status, 'pending');
});

test('ruleProblem refuses what a person would not follow', () => {
  assert.equal(ruleProblem('Read the exit code.'), undefined);
  assert.match(ruleProblem('')!, /empty/);
  assert.match(ruleProblem('x'.repeat(400))!, /above 320/);
  assert.match(ruleProblem('a\nb\nc')!, /more than two lines/);
  assert.match(ruleProblem('Consider reading the exit code.')!, /hedges/);
  assert.match(ruleProblem('- Try to read the exit code.')!, /hedges/);
});

test('ruleLine folds a rule into one line and does not strand a space before a comma', () => {
  assert.equal(ruleLine('  Read the exit code.  '), 'Read the exit code.');
  assert.equal(ruleLine('- Read the exit code.'), 'Read the exit code.');
  assert.equal(ruleLine('Read the exit code \u2014 always.'), 'Read the exit code, always.');
  assert.equal(ruleLine('Read the exit code\u2014always.'), 'Read the exit code, always.');
  assert.equal(ruleLine('First line.\nSecond line.'), 'First line.; Second line.');
});

test('rulePresent ignores provenance but not a rule that ends in parentheses', () => {
  const text = '# T\n\n- Read the exit code. (LRN-20260101-001, seen 3x since 2026-01-01)\n';
  assert.equal(rulePresent(text, 'Read the exit code.'), true);
  assert.equal(rulePresent(text, 'read the exit code'), true);
  assert.equal(rulePresent(text, 'Write the exit code.'), false);
  assert.equal(rulePresent('', 'Read the exit code.'), false);
  // A rule is allowed to end in its own parenthesis: that is instruction, not
  // provenance, so a different one must not be taken for a duplicate.
  assert.equal(rulePresent('- Ship the shipped spec (not the draft).\n', 'Ship the shipped spec (not the draft).'), true);
  assert.equal(rulePresent('- Ship the shipped spec (not the draft).\n', 'Ship the shipped spec.'), false);
});

test('agentsSnippet carries the provenance a review needs', () => {
  const snippet = agentsSnippet({ id: 'LRN-20260101-001', fields: { count: 3, first: '2026-01-01' } }, 'Read the exit code.');
  assert.equal(snippet, '- Read the exit code. (LRN-20260101-001, seen 3x since 2026-01-01)');
});
