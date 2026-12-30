/**
 * One journal generation attempt.
 *
 * The generator turns a pending session buffer into one validated journal
 * entry with a single one-shot model call. It never touches timers or pending
 * state; the capture owns retries and the engine owns serialization.
 *
 * @module dsh-self-improvement/journal/generate
 */
import type { ConfigShape, LoggerLike } from '../types.js';
import type { JudgeLlmService } from '../judge/llm.js';
import type { JournalEntry, PendingJournal } from './types.js';
import type { JournalStore } from './store.js';
/** One resolved model route for journaling. */
export interface JournalModel {
    provider: string;
    id: string;
    reasoningEffort?: string;
}
/** Result of one journal generation attempt. */
export interface JournalRunResult {
    ok: boolean;
    aborted?: boolean;
    error?: string;
    entry?: JournalEntry;
}
/** Dependencies accepted by `createJournalGenerator`. */
export interface JournalGeneratorDeps {
    journalStore: JournalStore;
    configOf: () => ConfigShape;
    dataDir: string;
    modelOf: () => JournalModel | undefined;
    llmOf: () => JudgeLlmService | undefined;
    scrub?: (text: string) => string;
    logger?: LoggerLike;
}
/** Reader for one journal generation attempt. */
export interface JournalGenerator {
    generate(pending: PendingJournal, signal: AbortSignal): Promise<JournalRunResult>;
}
/** Readable transcript of a pending buffer for the model prompt. */
export declare function formatTranscript(pending: PendingJournal): string;
/** Create the journal generator. */
export declare function createJournalGenerator(deps: JournalGeneratorDeps): JournalGenerator;
