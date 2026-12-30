/**
 * Journal consolidation: learnings and behavior updates from a batch of journals.
 *
 * Consolidation runs after a configurable number of unconsolidated journals.
 * One model call reads the oldest batch, extracts learnings and optional rules,
 * writes the learnings through the normal store and routes rules through the
 * existing promotion writer. Behavior updates follow promotion.mode: agent mode
 * applies agents-global rules, manual mode leaves proposals for approval.
 *
 * @module dsh-self-improvement/journal/consolidate
 */
import type { ConfigShape, LoggerLike, StoreLike } from '../types.js';
import type { JudgeLlmService } from '../judge/llm.js';
import type { JournalModel } from './generate.js';
import type { ConsolidationRun } from './types.js';
import type { JournalStore } from './store.js';
/** Dependencies accepted by `createJournalConsolidator`. */
export interface JournalConsolidatorDeps {
    journalStore: JournalStore;
    store: StoreLike;
    configOf: () => ConfigShape;
    dataDir: string;
    dshHome: string;
    modelOf: () => JournalModel | undefined;
    llmOf: () => JudgeLlmService | undefined;
    scrub?: (text: string) => string;
    logger?: LoggerLike;
    now?: () => Date;
    onApplied?: () => void;
}
/** Consolidation handle exposed to the engine and tests. */
export interface JournalConsolidator {
    maybeConsolidate(): Promise<ConsolidationRun | undefined>;
    lastRun(): ConsolidationRun | undefined;
    isRunning(): boolean;
}
/** Create the journal consolidator. */
export declare function createJournalConsolidator(deps: JournalConsolidatorDeps): JournalConsolidator;
