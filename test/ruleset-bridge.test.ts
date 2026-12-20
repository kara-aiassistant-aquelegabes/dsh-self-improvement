import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { buildRulesetPolicy, exportRulesetPolicy, rulesetPaths } from '../dist/ruleset.js';
import type { LoggerLike, StoreLike } from '../dist/types.js';

/** One applied promotion row, narrowed to the fields the bridge reads. */
interface StubPromotion {
  id: string;
  pattern: string;
  summary: string;
  state: string;
  check: string;
}

const CHECK = JSON.stringify({ type: 'regex', sources: 'commands', pattern: '^git push', target: 'cmd' });

/** A store stub honoring the real search contract: one page capped at 200 entries. */
function stubStore(promotions: StubPromotion[]): StoreLike {
  // Fake store boundary: only search/get, with promotions as narrowed above.
  return {
    search({ limit = 20, offset = 0 }: { limit?: number | string; offset?: number | string } = {}) {
      const effective = Math.max(1, Math.min(200, Number.parseInt(String(limit), 10) || 20));
      const start = Math.max(0, Number.parseInt(String(offset), 10) || 0);
      return { total: promotions.length, entries: promotions.slice(start, start + effective) };
    },
    get: () => undefined,
  } as unknown as StoreLike;
}

/** A fresh DSH home in a temp directory, with the workspace folder ready. */
function tempHome() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ruleset-bridge-'));
  const dshHome = path.join(root, 'dsh');
  fs.mkdirSync(path.join(dshHome, 'workspace'), { recursive: true });
  return { root, dshHome };
}

test('a user si-* rule without managed metadata survives an export from an empty store', () => {
  const { dshHome } = tempHome();
  const { policy: policyPath } = rulesetPaths(dshHome);
  const userRule = { id: 'si-mine-from-user', kind: 'protocol', title: 'Mine', text: 'user written', observe: { metric: 'x', expect: 0 } };
  fs.writeFileSync(policyPath, `${JSON.stringify({ version: 1, rules: [userRule] }, null, 2)}\n`);
  const result = exportRulesetPolicy(dshHome, stubStore([]), null as unknown as LoggerLike, { onlyChecked: true });
  assert.equal(result.removed.includes('si-mine-from-user'), false);
  const after = JSON.parse(fs.readFileSync(policyPath, 'utf8')) as { rules: { id: string }[] };
  assert.ok(after.rules.some((rule) => rule.id === 'si-mine-from-user'));
});

test('a second export with an unchanged store writes nothing and adds no backup', () => {
  const { dshHome } = tempHome();
  const { policy: policyPath } = rulesetPaths(dshHome);
  const promotion = { id: 'PMO-1', pattern: 'alpha-beta', summary: 'Do alpha.', state: 'applied', check: CHECK };
  const store = stubStore([promotion]);
  const first = exportRulesetPolicy(dshHome, store, null as unknown as LoggerLike, { onlyChecked: true });
  assert.equal(first.written, true);
  const knownTime = new Date('2026-01-01T00:00:00Z');
  fs.utimesSync(policyPath, knownTime, knownTime);
  const second = exportRulesetPolicy(dshHome, store, null as unknown as LoggerLike, { onlyChecked: true });
  assert.equal(second.written, false);
  assert.equal(fs.statSync(policyPath).mtimeMs, knownTime.getTime());
  const backups = fs.readdirSync(path.dirname(policyPath)).filter((name) => name.includes('.bak-'));
  assert.equal(backups.length, 0);
});

test('export pages past the 200-entry store cap', () => {
  const promotions = Array.from({ length: 205 }, (_, index) => ({
    id: `PMO-${index + 1}`,
    pattern: `rule-pattern-${index + 1}`,
    summary: `Rule number ${index + 1}.`,
    state: 'applied',
    check: CHECK,
  }));
  const policy = buildRulesetPolicy(stubStore(promotions), { onlyChecked: true });
  assert.equal(policy.rules.length, 205);
});
