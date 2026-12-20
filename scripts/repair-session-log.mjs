#!/usr/bin/env node
/**
 * Repair a session log corrupted by the 0.1.2 nudge.
 *
 * Version 0.1.2 called `agent.steer(text)` with a plain string. The inbox stores
 * messages, so the durable log got an `agent/inbox/spliced` row whose `inserted`
 * array held a string. The log reader refuses that row when the session is next
 * loaded, which makes the whole session unreadable (the GUI says "Failed to load
 * history ... stored log is corrupt").
 *
 * This script rewrites those rows in place, replacing each string with the
 * message object the plugin should have sent. Nothing else changes: same events,
 * same `seq`, same order, same header.
 *
 * Usage:
 *   node scripts/repair-session-log.mjs <file-or-dir> [--write] [--dsh-root <dir>]
 *
 * Without `--write` it only reports. With `--write` it copies the original to
 * `<file>.bak-<timestamp>` first, then replaces the file atomically.
 *
 * @module dsh-self-improvement/scripts/repair-session-log
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib';

/** Rows per re-encoded frame; the reader accepts any framing after the header frame. */
const ROWS_PER_FRAME = 64;

/**
 * Build the message object the plugin should have steered with.
 *
 * @param {string} text
 * @returns {object}
 */
export function nudgeMessage(text) {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: {
      kind: 'self-improvement',
      form: 'notice',
      summary: 'a lesson went unlogged, so the plugin asked the agent for one',
    },
  };
}

/**
 * Whether one spliced row carries something that is not a message.
 *
 * @param {unknown} row
 * @returns {boolean}
 */
function isBrokenSplice(row) {
  if (row?.type !== 'agent/inbox/spliced') return false;
  const inserted = row?.data?.inserted;
  if (!Array.isArray(inserted)) return false;
  return inserted.some((entry) => entry === null || typeof entry !== 'object');
}

/**
 * Rewrite one row, replacing every non-object in `inserted` with a message.
 *
 * A string entry was always the nudge text, so it becomes the text of the
 * message the plugin meant to send.
 *
 * @param {object} row
 * @returns {{row: object, repaired: number}}
 */
function repairRow(row) {
  let repaired = 0;
  const inserted = row.data.inserted.map((entry) => {
    if (entry !== null && typeof entry === 'object') return entry;
    repaired += 1;
    return nudgeMessage(typeof entry === 'string' ? entry : String(entry));
  });
  return { row: { ...row, data: { ...row.data, inserted } }, repaired };
}

/**
 * Split one decoded log into its header line and its rows.
 *
 * @param {Buffer} plain
 * @returns {{header: string, rows: string[]}}
 */
function split(plain) {
  const lines = plain.toString('utf8').split('\n');
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  const [header, ...rows] = lines;
  if (header === undefined) throw new Error('empty decoded log');
  const parsed = JSON.parse(header);
  if (parsed.type !== 'session' || typeof parsed.version !== 'number') {
    throw new Error('the first line is not a session header');
  }
  return { header, rows };
}

/**
 * Re-encode a header plus rows as a header frame and body frames.
 *
 * Frame boundaries carry no meaning to the reader, so a repair re-frames the
 * whole file instead of trying to preserve the original byte layout.
 *
 * @param {string} header @param {string[]} rows
 * @returns {Buffer}
 */
function encode(header, rows) {
  const frames = [zstdCompressSync(Buffer.from(`${header}\n`, 'utf8'))];
  for (let at = 0; at < rows.length; at += ROWS_PER_FRAME) {
    const chunk = rows.slice(at, at + ROWS_PER_FRAME);
    frames.push(zstdCompressSync(Buffer.from(`${chunk.join('\n')}\n`, 'utf8')));
  }
  return Buffer.concat(frames);
}

/**
 * Validate a repaired buffer with the harness's own reader when it is reachable.
 *
 * Structural repair is provable on its own, but the reader is the authority on
 * whether the file loads, so it is worth asking when the install is present.
 *
 * @param {Buffer} buffer @param {string|undefined} dshRoot
 * @returns {Promise<string>} one line describing how far validation went
 */
async function validate(buffer, dshRoot) {
  if (dshRoot === undefined) return 'structure only (no --dsh-root)';
  const base = pathToFileURL(dshRoot.endsWith('/') ? dshRoot : `${dshRoot}/`).href;
  try {
    const [{ assertReleasedV4Relationships }, { KNOWN_SESSION_EVENT_TYPES }] = await Promise.all([
      import(`${base}dsh-session-format-v3-to-v4/lib/index.js`),
      import(`${base}dsh-session/lib/index.js`),
    ]);
    const { header, rows } = split(zstdDecompressSync(buffer));
    const events = rows.map((line) => JSON.parse(line));
    assertReleasedV4Relationships({ header: JSON.parse(header), events, inheritedEventCount: 0 }, KNOWN_SESSION_EVENT_TYPES);
    return 'documented by the harness reader';
  } catch (error) {
    throw new Error(`the harness reader still refuses the repaired log: ${error?.message ?? error}`);
  }
}

/**
 * Repair one file; returns what happened without writing unless asked.
 *
 * @param {string} file @param {{write: boolean, dshRoot?: string}} options
 * @returns {Promise<object>}
 */
export async function repairFile(file, options) {
  const original = fs.readFileSync(file);
  const { header, rows } = split(zstdDecompressSync(original));
  const out = [];
  let repaired = 0;
  let rowsHit = 0;
  for (const line of rows) {
    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      out.push(line);
      continue;
    }
    if (!isBrokenSplice(parsed)) {
      out.push(line);
      continue;
    }
    const result = repairRow(parsed);
    repaired += result.repaired;
    rowsHit += 1;
    out.push(JSON.stringify(result.row));
  }
  const summary = { file, rows: rows.length, rowsRepaired: rowsHit, entriesRepaired: repaired, written: false };
  if (rowsHit === 0) return summary;
  const next = encode(header, out);
  summary.check = await validate(next, options.dshRoot);
  if (!options.write) return summary;
  const stamp = new Date().toISOString().replace(/[-:]/gu, '').replace(/\..*$/u, 'Z');
  fs.copyFileSync(file, `${file}.bak-${stamp}`);
  const temp = `${file}.repair-${process.pid}`;
  fs.writeFileSync(temp, next, { mode: 0o600 });
  fs.renameSync(temp, file);
  summary.written = true;
  summary.backup = `${file}.bak-${stamp}`;
  return summary;
}

/**
 * Every session log under one path.
 *
 * @param {string} target
 * @returns {string[]}
 */
function expand(target) {
  if (!fs.statSync(target).isDirectory()) return [target];
  const found = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const child = path.join(target, entry.name);
    if (entry.isDirectory()) found.push(...expand(child));
    else if (/^session\.v\d+\.jsonl\.zstd$/u.test(entry.name)) found.push(child);
  }
  return found;
}

/** Default location of the harness packages inside this container. */
const DEFAULT_DSH_ROOT = '/usr/local/lib/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai';

/** Repair every session log named on the command line, writing only with --write. */
async function main(argv) {
  const write = argv.includes('--write') && !argv.includes('--dry-run');
  const rootAt = argv.indexOf('--dsh-root');
  const dshRoot = rootAt >= 0 ? argv[rootAt + 1] : defaultRoot();
  const targets = argv.filter((arg, index) => !arg.startsWith('--') && (rootAt < 0 || index !== rootAt + 1));
  if (targets.length === 0) {
    console.error('usage: node scripts/repair-session-log.mjs <file-or-dir> [--dry-run|--write] [--dsh-root <dir>]');
    process.exitCode = 2;
    return;
  }
  let files = [];
  for (const target of targets) files.push(...expand(target));
  let total = 0;
  for (const file of files) {
    const summary = await repairFile(file, { write, dshRoot });
    if (summary.rowsRepaired === 0) continue;
    total += summary.entriesRepaired;
    console.log(
      `${file}: ${summary.rowsRepaired} row(s), ${summary.entriesRepaired} entr(ies), ${summary.check}` +
        `${summary.written ? `, written (backup ${summary.backup})` : ' (dry run)'}`,
    );
  }
  if (total === 0) console.log(`no corrupt row in ${files.length} log(s)`);
}

/**
 * Use the known install path only when it is really there.
 *
 * @returns {string|undefined}
 */
function defaultRoot() {
  const configured = process.env.DSH_INSTALL_ROOT;
  if (typeof configured === 'string' && configured.length > 0) return configured;
  return fs.existsSync(DEFAULT_DSH_ROOT) ? DEFAULT_DSH_ROOT : undefined;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
