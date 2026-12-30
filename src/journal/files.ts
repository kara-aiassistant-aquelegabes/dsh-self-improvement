/**
 * Filesystem helpers shared by the journal configuration and entry stores.
 *
 * Journal files are small JSON documents. Writes go through a temp file and a
 * rename, and every rewrite keeps a bounded backup beside the learning store's
 * backups, so a bad edit or a crash cannot leave a half-written journal.
 *
 * @module dsh-self-improvement/journal/files
 */

import fs from 'node:fs';
import path from 'node:path';
import { nowIso } from '../ids.js';
import { LIMITS } from '../config-loader.js';

/** Message of an unknown thrown value. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Write text through a temp file in the same directory, then rename. */
export function writeAtomic(file: string, text: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

/**
 * Keep a copy of a file before rewriting it, pruning to the newest `keep`.
 *
 * The backup name keeps the original basename, so config and journal backups
 * never share a prefix and cannot prune each other.
 */
export function backupFile(file: string, backupsDir: string, keep: number = LIMITS.backups.journalKept): void {
  if (!fs.existsSync(file)) return;
  fs.mkdirSync(backupsDir, { recursive: true });
  const base = path.basename(file);
  const stamp = nowIso().replace(/[:.]/g, '-');
  const backup = path.join(backupsDir, `${base}.${stamp}.bak`);
  fs.copyFileSync(file, backup);
  const prefix = `${base}.`;
  const kept = fs
    .readdirSync(backupsDir)
    .filter((name) => name.startsWith(prefix))
    .sort();
  for (const name of kept.slice(0, Math.max(0, kept.length - keep))) {
    try {
      fs.unlinkSync(path.join(backupsDir, name));
    } catch {
      /* a backup that cannot be pruned must not fail the write */
    }
  }
}

/**
 * Scrub every string in a JSON-shaped value, keeping the shape.
 *
 * Journals are written from model output and transcripts; redacting the value
 * before JSON.stringify is safer than running the scrubber over serialized
 * JSON, where a pattern could cross a quote boundary.
 */
export function scrubValue<T>(value: T, scrub: (text: string) => string): T {
  if (typeof value === 'string') return scrub(value) as T;
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, scrub)) as T;
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = scrubValue(item, scrub);
    }
    return out as T;
  }
  return value;
}

/** Whether an unknown value is a plain record. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Read and parse a JSON file; return undefined when missing or unreadable. */
export function readJson(file: string): { value?: unknown; problem?: string } {
  try {
    const text = fs.readFileSync(file, 'utf8');
    return { value: JSON.parse(text) as unknown };
  } catch (error) {
    if ((error as { code?: string }).code === 'ENOENT') return {};
    return { problem: errorMessage(error) };
  }
}
