import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import * as zlib from 'node:zlib';

const HEADER = { type: 'session', version: 4, id: 'session-test', createdAt: 1, cwd: '/tmp', isSeeded: false, delegationDepth: 0 };

/**
 * Whether this runtime decodes the harness's multi-frame log.
 *
 * A session log is a header frame plus body frames. Node 20 has no zstd at all,
 * and Node 22's synchronous decoder stops after the first frame, so on those
 * runtimes the tests below would compare against the header alone. The probe
 * skips them instead of failing on a runtime the repair script cannot read.
 */
const decodesFrames = (() => {
  try {
    const probe = Buffer.concat([
      zlib.zstdCompressSync(Buffer.from('a\n', 'utf8')),
      zlib.zstdCompressSync(Buffer.from('b\n', 'utf8')),
    ]);
    return zlib.zstdDecompressSync(probe).toString('utf8') === 'a\nb\n';
  } catch {
    return false;
  }
})();

const skip = !decodesFrames;

/**
 * Build a log the way the harness frames one: a header frame, then body frames.
 *
 * @param {object[]} rows
 * @returns {Buffer}
 */
function encode(rows) {
  return Buffer.concat([
    zlib.zstdCompressSync(Buffer.from(`${JSON.stringify(HEADER)}\n`, 'utf8')),
    zlib.zstdCompressSync(Buffer.from(rows.map((row) => JSON.stringify(row)).join('\n') + '\n', 'utf8')),
  ]);
}

/**
 * Decode a log back into its rows.
 *
 * @param {Buffer} buffer
 * @returns {object[]}
 */
function decode(buffer) {
  return zlib.zstdDecompressSync(buffer)
    .toString('utf8')
    .split('\n')
    .filter(Boolean)
    .slice(1)
    .map((line) => JSON.parse(line));
}

/**
 * A log with one nudge stored as a bare string, which is the 0.1.2 defect.
 *
 * @returns {object[]}
 */
function corruptRows() {
  return [
    { type: 'user/message', seq: 0, time: 1, data: { id: 'm0', role: 'user', content: [{ type: 'text', text: 'oi' }], source: { kind: 'user' } } },
    {
      type: 'agent/inbox/spliced',
      seq: 1,
      time: 2,
      data: { target: 'next-step', start: 0, inserted: [{ id: 'm1', role: 'user', content: [{ type: 'text', text: 'real' }], source: { kind: 'user' } }] },
    },
    {
      type: 'agent/inbox/spliced',
      seq: 2,
      time: 3,
      data: { target: 'next-step', start: 1, inserted: ['Learning signal: a tool call failed.'] },
    },
    { type: 'agent/inbox/spliced', seq: 3, time: 4, data: { target: 'next-step', start: 0, removedCount: 2, inserted: [] } },
  ];
}

function scratch(rows) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'repair-'));
  const file = path.join(dir, 'session.v4.jsonl.zstd');
  fs.writeFileSync(file, encode(rows));
  return { dir, file };
}

test('a dry run reports the corrupt row and writes nothing', { skip }, async () => {
  const { repairFile } = await import('../scripts/repair-session-log.mjs');
  const { file } = scratch(corruptRows());
  const before = fs.readFileSync(file);
  const summary = await repairFile(file, { write: false });
  assert.equal(summary.rowsRepaired, 1);
  assert.equal(summary.entriesRepaired, 1);
  assert.equal(summary.written, false);
  assert.deepEqual(fs.readFileSync(file), before, 'a dry run must not touch the file');
});

test('the repair replaces the string with a message and keeps seq and header', { skip }, async () => {
  const { repairFile } = await import('../scripts/repair-session-log.mjs');
  const { file } = scratch(corruptRows());
  const summary = await repairFile(file, { write: true });
  assert.equal(summary.written, true);
  assert.equal(typeof summary.backup, 'string');
  assert.ok(fs.existsSync(summary.backup), 'the original must be kept');
  assert.deepEqual(decode(fs.readFileSync(summary.backup)).length, corruptRows().length, 'the backup holds the broken log');
  const rows = decode(fs.readFileSync(file));
  assert.deepEqual(
    rows.map((row) => row.seq),
    [0, 1, 2, 3],
    'seq must stay contiguous: the writer appends against the stored count',
  );
  const repaired = rows[2].data.inserted;
  assert.equal(repaired.length, 1);
  const [message] = repaired;
  assert.equal(typeof message, 'object');
  assert.equal(message.role, 'user');
  assert.equal(message.content[0].text, 'Learning signal: a tool call failed.');
  assert.equal(message.source.kind, 'self-improvement');
  assert.equal(rows[0].type, 'user/message', 'untouched rows keep their place');
  assert.equal(rows[3].data.removedCount, 2);
});

test('a healthy log is left alone', { skip }, async () => {
  const { repairFile } = await import('../scripts/repair-session-log.mjs');
  const rows = corruptRows().filter((row) => row.seq !== 2);
  const { file } = scratch(rows);
  const before = fs.readFileSync(file);
  const summary = await repairFile(file, { write: true });
  assert.equal(summary.rowsRepaired, 0);
  assert.equal(summary.written, false);
  assert.deepEqual(fs.readFileSync(file), before);
});
