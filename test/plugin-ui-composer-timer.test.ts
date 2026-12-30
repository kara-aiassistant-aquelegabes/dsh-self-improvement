import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Read one repository file as UTF-8 text. */
const read = (file: string): string => fs.readFileSync(path.join(root, file), 'utf8');

test('the composer timer root never shrinks under its button on a narrow dock', () => {
  const source = read('src/client/journal-timer.ts');
  assert.match(source, /const rootStyle: React\.CSSProperties = \{[^}]*flex: 'none'[^}]*\};/);
  assert.match(source, /'data-journal-timer': snapshot\.phase, style: rootStyle/);
});
