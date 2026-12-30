/**
 * Audit log for journal consolidation runs.
 *
 * Each run is one JSON line in `journal-consolidations.ndjson`. The file is
 * bounded and rewritten atomically under its own lock; reading is tolerant so
 * one bad line cannot stop consolidation.
 *
 * @module dsh-self-improvement/journal/runs
 */

import fs from 'node:fs';
import path from 'node:path';
import { dayStamp, nextId } from '../ids.js';
import { LockError, withLock } from '../lock.js';
import { LIMITS } from '../config-loader.js';
import { StoreError } from '../store-constants.js';
import { errorMessage, isRecord, writeAtomic } from './files.js';
import type { ConsolidationRun } from './types.js';

/** File name inside the plugin data directory. */
export const CONSOLIDATION_FILE = 'journal-consolidations.ndjson';

/** Read every valid run record, oldest first. */
export function readConsolidationRuns(dir: string): ConsolidationRun[] {
  let text = '';
  try {
    text = fs.readFileSync(path.join(dir, CONSOLIDATION_FILE), 'utf8');
  } catch {
    return [];
  }
  const runs: ConsolidationRun[] = [];
  for (const line of text.split('\n')) {
    if (line.trim().length === 0) continue;
    try {
      const parsed = JSON.parse(line) as unknown;
      if (!isRecord(parsed) || typeof parsed.id !== 'string' || !Array.isArray(parsed.journalIds)) continue;
      runs.push(parsed as unknown as ConsolidationRun);
    } catch {
      /* a malformed audit line is not worth failing the next run */
    }
  }
  return runs;
}

/** Allocate the next consolidation run id for the local day. */
export function nextConsolidationId(dir: string, now: Date = new Date()): string {
  return nextId('CNS', dayStamp(now), readConsolidationRuns(dir).map((run) => run.id));
}

/** Append one run, pruning to the newest records. */
export function appendConsolidationRun(dir: string, run: ConsolidationRun): void {
  try {
    withLock(path.join(dir, '.journal-runs.lock'), () => {
      const runs = readConsolidationRuns(dir);
      runs.push(run);
      const kept = runs.slice(-LIMITS.journal.maxConsolidationRecords);
      const text = `${kept.map((item) => JSON.stringify(item)).join('\n')}\n`;
      fs.mkdirSync(dir, { recursive: true });
      writeAtomic(path.join(dir, CONSOLIDATION_FILE), text);
    });
  } catch (error) {
    if (error instanceof LockError) throw new StoreError('busy', error.message);
    throw error instanceof StoreError ? error : new StoreError('invalid', errorMessage(error));
  }
}
