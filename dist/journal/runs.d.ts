/**
 * Audit log for journal consolidation runs.
 *
 * Each run is one JSON line in `journal-consolidations.ndjson`. The file is
 * bounded and rewritten atomically under its own lock; reading is tolerant so
 * one bad line cannot stop consolidation.
 *
 * @module dsh-self-improvement/journal/runs
 */
import type { ConsolidationRun } from './types.js';
/** File name inside the plugin data directory. */
export declare const CONSOLIDATION_FILE = "journal-consolidations.ndjson";
/** Read every valid run record, oldest first. */
export declare function readConsolidationRuns(dir: string): ConsolidationRun[];
/** Allocate the next consolidation run id for the local day. */
export declare function nextConsolidationId(dir: string, now?: Date): string;
/** Append one run, pruning to the newest records. */
export declare function appendConsolidationRun(dir: string, run: ConsolidationRun): void;
