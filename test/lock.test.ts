import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { LockError, withLock } from '../dist/lock.js';

/** Return a fresh file path inside a new temporary directory. */
function tempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-'));
  return path.join(dir, 'file.txt');
}

test('withLock runs the callback, creates the parent and removes the lock', () => {
  const file = tempFile();
  const result = withLock(file, () => {
    assert.ok(fs.existsSync(`${file}.lock`));
    fs.writeFileSync(file, 'ok');
    return 42;
  });
  assert.equal(result, 42);
  assert.equal(fs.readFileSync(file, 'utf8'), 'ok');
  assert.equal(fs.existsSync(`${file}.lock`), false);
});

test('a live lock makes the caller time out with a clear error', () => {
  const file = tempFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.lock`, 'other');
  assert.throws(() => withLock(file, () => 1, { timeoutMs: 40 }), (error) => error instanceof LockError && /locked by another process/.test(error.message));
  fs.unlinkSync(`${file}.lock`);
});

test('a stale lock is removed and the callback runs', () => {
  const file = tempFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const lock = `${file}.lock`;
  fs.writeFileSync(lock, 'stale');
  const old = new Date(Date.now() - 120_000);
  fs.utimesSync(lock, old, old);
  const result = withLock(file, () => 'ran', { staleMs: 1000 });
  assert.equal(result, 'ran');
  assert.equal(fs.existsSync(lock), false);
});
