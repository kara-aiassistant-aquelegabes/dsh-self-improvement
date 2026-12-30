/**
 * The journal entry store: one pretty-printed JSON file per journal.
 *
 * Files live under `<dataDir>/journal/JRN-YYYYMMDD-NNN.json`. One file per
 * entry keeps pagination cheap, avoids rewriting a growing document and lets a
 * person inspect a single journal without loading the rest. The id ordering is
 * chronological, so listing the directory gives the store's order.
 *
 * @module dsh-self-improvement/journal/store
 */

import fs from 'node:fs';
import path from 'node:path';
import { dayStamp, nextId, nowIso } from '../ids.js';
import { LockError, withLock } from '../lock.js';
import { LIMITS } from '../config-loader.js';
import { StoreError } from '../store-constants.js';
import { backupFile, errorMessage, isRecord, scrubValue, writeAtomic } from './files.js';
import type { LoggerLike, StoreLimits } from '../types.js';
import type {
  AppendJournalInput,
  JournalCategoryEntry,
  JournalConsolidationRef,
  JournalEntry,
  JournalList,
  JournalStats,
  JournalStatus,
} from './types.js';

/** Directory name under the plugin data dir. */
export const JOURNAL_DIR = 'journal';

/** Journal file name pattern. */
const JOURNAL_FILE = /^(JRN-\d{8}-[A-Z0-9]{3})\.json$/;

/** Options accepted by `openJournalStore`. */
export interface OpenJournalStoreOptions {
  dir: string;
  limits: StoreLimits;
  redact: (text: string) => string;
  logger?: LoggerLike;
}

/** Store handle returned by `openJournalStore`. */
export interface JournalStore {
  readonly dir: string;
  readonly journalDir: string;
  ensure(): void;
  list(options?: { limit?: number; offset?: number }): JournalList;
  all(): JournalEntry[];
  get(id: string): JournalEntry | undefined;
  append(input: AppendJournalInput, now?: Date): JournalEntry;
  markConsolidated(ids: string[], ref: JournalConsolidationRef): number;
  stats(): JournalStats;
}

/** Narrow unknown JSON into a journal entry, or undefined when malformed. */
function asEntry(value: unknown): JournalEntry | undefined {
  if (!isRecord(value)) return undefined;
  if (typeof value.id !== 'string' || !JOURNAL_FILE.test(`${value.id}.json`)) return undefined;
  if (typeof value.title !== 'string' || typeof value.slug !== 'string' || typeof value.createdAt !== 'string') return undefined;
  if (typeof value.session !== 'string') return undefined;
  if (!['journaled', 'consolidated', 'skipped-private'].includes(String(value.status))) return undefined;
  if (!Array.isArray(value.categories)) return undefined;
  return value as unknown as JournalEntry;
}

/** A valid category snapshot? */
function asCategoryEntry(value: unknown): value is JournalCategoryEntry {
  if (!isRecord(value)) return false;
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return false;
  if (!Array.isArray(value.paragraphs) || !value.paragraphs.every((item) => typeof item === 'string')) return false;
  if (!Array.isArray(value.indicators)) return false;
  return value.indicators.every((item) => isRecord(item) && typeof item.id === 'string' && typeof item.answer === 'string');
}

/** Open the journal entry store. */
export function openJournalStore(options: OpenJournalStoreOptions): JournalStore {
  const dir = path.resolve(options.dir);
  const journalDir = path.join(dir, JOURNAL_DIR);
  const backupsDir = path.join(dir, 'backups');
  const lockFile = path.join(dir, '.journal.lock');
  const { limits, redact, logger } = options;

  /** Create the journal directory when missing. */
  function ensure(): void {
    fs.mkdirSync(journalDir, { recursive: true });
  }

  /** Journal file names currently on disk. */
  function names(): string[] {
    try {
      return fs
        .readdirSync(journalDir)
        .filter((name) => JOURNAL_FILE.test(name))
        .sort();
    } catch {
      return [];
    }
  }

  /** Parse one file; a malformed entry is logged and left out. */
  function readFile(name: string): JournalEntry | undefined {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(journalDir, name), 'utf8')) as unknown;
      const entry = asEntry(parsed);
      if (entry === undefined || !entry.categories.every(asCategoryEntry)) {
        logger?.warn?.(`journal ${name} is malformed and was ignored`);
        return undefined;
      }
      return entry;
    } catch (error) {
      logger?.warn?.(`journal ${name} could not be read: ${errorMessage(error)}`);
      return undefined;
    }
  }

  /** Every valid journal, newest first. */
  function all(): JournalEntry[] {
    const entries: JournalEntry[] = [];
    for (const name of names()) {
      const entry = readFile(name);
      if (entry !== undefined) entries.push(entry);
    }
    entries.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || b.id.localeCompare(a.id));
    return entries;
  }

  /** Allocate the next id for the day, from the ids already on disk. */
  function nextJournalId(now: Date): string {
    const taken = names().map((name) => name.slice(0, -'.json'.length));
    return nextId('JRN', dayStamp(now), taken);
  }

  /** Paginate the journal list, newest first. */
  function list(listOptions: { limit?: number; offset?: number } = {}): JournalList {
    const allEntries = all();
    const limit = Math.max(1, Math.min(100, Number.parseInt(String(listOptions.limit ?? 25), 10) || 25));
    const offset = Math.max(0, Number.parseInt(String(listOptions.offset ?? 0), 10) || 0);
    return { total: allEntries.length, entries: allEntries.slice(offset, offset + limit) };
  }

  /** Read one entry by id. */
  function get(id: string): JournalEntry | undefined {
    if (!JOURNAL_FILE.test(`${id}.json`)) return undefined;
    return readFile(`${id}.json`);
  }

  /** Append one journal entry, scrubbed and bounded, under the journal lock. */
  function append(input: AppendJournalInput, now: Date = new Date()): JournalEntry {
    ensure();
    try {
      return withLock(lockFile, () => {
        const clean = scrubValue(input, redact);
        const status: JournalStatus = clean.status ?? 'journaled';
        const entry: JournalEntry = {
          id: nextJournalId(now),
          title: String(clean.title ?? '').trim(),
          slug: String(clean.slug ?? '').trim(),
          createdAt: nowIso(now),
          session: String(clean.session ?? ''),
          ...(typeof clean.cwd === 'string' && clean.cwd.length > 0 ? { cwd: clean.cwd } : {}),
          turns: clean.turns ?? {},
          status,
          ...(clean.transcriptTruncated === true ? { transcriptTruncated: true } : {}),
          categories: Array.isArray(clean.categories) ? clean.categories : [],
          consolidation: null,
          ...(typeof clean.model === 'string' && clean.model.length > 0 ? { model: clean.model } : {}),
          ...(typeof clean.skipReason === 'string' && clean.skipReason.length > 0 ? { skipReason: clean.skipReason } : {}),
        };
        const text = `${JSON.stringify(entry, null, 2)}\n`;
        if (text.length > limits.maxEntryChars) {
          throw new StoreError(
            'limit',
            `journal entry is ${text.length} characters, above the ${limits.maxEntryChars} character limit`,
          );
        }
        writeAtomic(path.join(journalDir, `${entry.id}.json`), text);
        return entry;
      });
    } catch (error) {
      if (error instanceof LockError) throw new StoreError('busy', error.message);
      throw error;
    }
  }

  /** Mark entries consolidated, keeping a backup of each rewritten file. */
  function markConsolidated(ids: string[], ref: JournalConsolidationRef): number {
    if (!Array.isArray(ids) || ids.length === 0) return 0;
    try {
      return withLock(lockFile, () => {
        let changed = 0;
        for (const id of ids) {
          if (!JOURNAL_FILE.test(`${id}.json`)) continue;
          const entry = get(id);
          if (entry === undefined || entry.status === 'consolidated' || entry.status === 'skipped-private') continue;
          const file = path.join(journalDir, `${id}.json`);
          backupFile(file, backupsDir, LIMITS.backups.journalKept);
          const next: JournalEntry = { ...entry, status: 'consolidated', consolidation: ref };
          writeAtomic(file, `${JSON.stringify(next, null, 2)}\n`);
          changed += 1;
        }
        return changed;
      });
    } catch (error) {
      if (error instanceof LockError) throw new StoreError('busy', error.message);
      throw error;
    }
  }

  /** Counters used by consolidation and the panel summary. */
  function stats(): JournalStats {
    const entries = all();
    return {
      total: entries.length,
      unconsolidated: entries.filter((entry) => entry.status === 'journaled').length,
    };
  }

  return { dir, journalDir, ensure, list, all, get, append, markConsolidated, stats };
}
