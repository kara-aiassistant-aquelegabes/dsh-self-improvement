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
import type { LoggerLike, StoreLimits } from '../types.js';
import type { AppendJournalInput, JournalConsolidationRef, JournalEntry, JournalList, JournalStats } from './types.js';
/** Directory name under the plugin data dir. */
export declare const JOURNAL_DIR = "journal";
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
    list(options?: {
        limit?: number;
        offset?: number;
    }): JournalList;
    all(): JournalEntry[];
    get(id: string): JournalEntry | undefined;
    append(input: AppendJournalInput, now?: Date): JournalEntry;
    markConsolidated(ids: string[], ref: JournalConsolidationRef): number;
    stats(): JournalStats;
}
/** Open the journal entry store. */
export declare function openJournalStore(options: OpenJournalStoreOptions): JournalStore;
