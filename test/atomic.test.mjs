import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../lib/store.js';
import { applyPromotion } from '../lib/sweep.js';

test('a store write failure restores the target file and leaves the ledger alone', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atomic-'));
  const store = openStore({ dir: path.join(dir, 'store') });
  store.ensure();
  const entry = store.log({
    type: 'correction',
    pattern: 'atomic-rule',
    summary: 'A rule for the atomic test.',
    details: 'The detail.',
    action: 'Do the thing.',
  }).entry;
  const record = store.proposePromotion(entry.id, { target: 'agents-global', rule: 'Do the thing.', snippet: '- Do the thing.' });
  const target = path.join(dir, 'AGENTS.md');
  const failing = {
    get: (id) => store.get(id),
    update: (id, patch) => store.update(id, patch),
    updateMany: () => {
      throw new Error('simulated ledger failure');
    },
  };
  const result = applyPromotion(failing, store.get(record.id), {
    kind: 'agents',
    path: target,
    snippet: `- Do the thing. (${entry.id})`,
    rule: 'Do the thing.',
    entryId: entry.id,
    config: {},
  });
  assert.equal(result.ok, false);
  assert.equal(result.writeFailed, true);
  assert.equal(fs.existsSync(target), false);
  assert.equal(store.get(record.id).state, 'proposed');
  assert.equal(store.get(entry.id).status, 'pending');
});
