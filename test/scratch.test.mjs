import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { openStore } from '../lib/store.js';

test('scratch', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scratch-'));
  const store = openStore({ dir });
  store.ensure();
  const base = {
    type: 'correction',
    summary: 'One.',
    details: 'd1',
    action: 'a1',
    pattern: 'verify-exit-code',
  };
  const a = store.log(base).entry;
  const b = store.log({ ...base, pattern: 'other-pattern', summary: 'Second lesson.' }).entry;
  fs.appendFileSync(path.join(dir, 'LEARNINGS.md'), '\n<!-- keep me -->\n');
  console.log('--- after append\n' + JSON.stringify(store.raw('learning')));
  console.log('--- disk\n' + JSON.stringify(fs.readFileSync(path.join(dir, 'LEARNINGS.md'), 'utf8')));
  store.update(a.id, { priority: 'high' });
  console.log('--- after update memory\n' + JSON.stringify(store.raw('learning')));
  console.log('--- after update disk\n' + JSON.stringify(fs.readFileSync(path.join(dir, 'LEARNINGS.md'), 'utf8')));
  console.log('b id', b.id);
});
