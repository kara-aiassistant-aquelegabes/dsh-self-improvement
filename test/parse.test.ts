import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeFieldName, parseBlock, parseDocument, removeBlock, renderEntry, replaceBlock } from '../dist/parse.js';
import { slug } from '../dist/store.js';
import type { ParsedBlock } from '../dist/types.js';

const DOC = `# Learnings

Purpose line.

## [LRN-20261204-001] correction

- Logged: 2026-12-04T10:00:00-03:00
- Type: correction
- Status: pending
- Pattern: verify-exit-code
- Count: 1

### Summary
I claimed the tests passed without reading the exit code.

### Details
The command printed FAIL and exited 1.

## [LRN-20261204-002] best-practice

- Logged: 2026-12-04T11:00:00-03:00
- Status: pending

### Summary
Second entry.

<!-- a note a person left at the end of the file -->
`;

test('parseDocument splits the preamble from the blocks', () => {
  const doc = parseDocument(DOC);
  assert.equal(doc.blocks.length, 2);
  assert.match(doc.preamble, /^# Learnings/);
  assert.equal(doc.blocks[0]!.id, 'LRN-20261204-001');
  assert.equal(doc.blocks[0]!.type, 'correction');
});

test('parseBlock reads fields case-insensitively and keeps unknown lines', () => {
  const block = parseBlock(`## [LRN-20261204-009] correction

- See  Also: LRN-20261204-001
- Reviewed By: human
- Count: 4

### Summary
Something.

### Extra section
Kept as its own section.
`);
  assert.equal(block.fields['see-also'], 'LRN-20261204-001');
  assert.equal(block.fields['reviewed-by'], 'human');
  assert.equal(block.fields.count, '4');
  assert.equal(block.sections.summary, 'Something.');
  assert.match(block.sections['extra-section']!, /Kept as its own section/);
});

test('a block without an id line is flagged instead of throwing', () => {
  const block = parseBlock('## not an entry\n\n- Count: 1\n');
  assert.equal(block.malformed, true);
});

test('renderEntry round-trips through parseBlock', () => {
  const entry: ParsedBlock = {
    id: 'LRN-20261204-003',
    type: 'knowledge-gap',
    fields: {
      logged: '2026-12-04T12:00:00-03:00',
      type: 'knowledge-gap',
      status: 'pending',
      priority: 'high',
      area: 'cli',
      pattern: 'pnpm-workspace-install',
      count: '2',
      tasks: '2',
      'see-also': 'LRN-20261204-001',
    },
    sections: { summary: 'One line.', details: 'Two\nlines.', action: 'Do the thing.' },
    extra: [],
    raw: '',
  };
  const parsed = parseBlock(renderEntry(entry));
  assert.equal(parsed.id, entry.id);
  assert.equal(parsed.fields.priority, 'high');
  assert.equal(parsed.fields['see-also'], 'LRN-20261204-001');
  assert.equal(parsed.sections.details, 'Two\nlines.');
  assert.equal(parsed.extra.length, 0);
});

test('renderEntry puts a multi-line field value back on one line', () => {
  const text = renderEntry({
    id: 'LRN-20261204-004',
    type: 'correction',
    fields: { pattern: 'a\nb' },
    sections: { summary: 'x' },
    extra: [],
    raw: '',
  });
  assert.match(text, /- Pattern: a b/);
});

test('replaceBlock leaves every other byte of the document alone', () => {
  const doc = parseDocument(DOC);
  const rendered = renderEntry({ ...doc.blocks[0]!, sections: { ...doc.blocks[0]!.sections, summary: 'Rewritten.' } });
  const next = replaceBlock(DOC, 'LRN-20261204-001', rendered);
  assert.ok(next !== null);
  const before = DOC.slice(DOC.indexOf('## [LRN-20261204-002]'));
  const after = next.slice(next.indexOf('## [LRN-20261204-002]'));
  assert.equal(after, before);
  assert.match(next, /Rewritten\./);
});

test('replaceBlock returns null for an unknown id', () => {
  assert.equal(replaceBlock(DOC, 'LRN-19990101-001', 'x'), null);
});

test('removeBlock collapses only the seam', () => {
  const next = removeBlock(DOC, 'LRN-20261204-001');
  assert.ok(next !== null);
  assert.doesNotMatch(next, /verify-exit-code/);
  assert.match(next, /## \[LRN-20261204-002\]/);
  assert.match(next, /a note a person left/);
});

test('slug normalizes and caps', () => {
  assert.equal(slug('  Verify EXIT code  '), 'verify-exit-code');
  assert.equal(slug('a'.repeat(80)).length, 64);
  assert.equal(slug('verify-dsh-client-plugin-change-in-live-gui', 40), 'verify-dsh-client-plugin-change-in-live');
  assert.equal(normalizeFieldName('See  Also'), 'see-also');
});
