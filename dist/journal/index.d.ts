/**
 * Journal engine: one object that owns the store, capture, generation and
 * consolidation for the Host half.
 *
 * The engine serializes journal and consolidation calls so a busy host never
 * launches several model calls from this feature at once. Capture owns timers
 * and aborts; generation and consolidation own their prompts and writes.
 *
 * @module dsh-self-improvement/journal
 */
import type { ConfigShape, LoggerLike, StoreLike } from '../types.js';
import type { JournalCapture } from './capture.js';
import type { JournalModel } from './generate.js';
import type { JudgeLlmService } from '../judge/llm.js';
import type { JournalConfigFile, JournalConfigRead, JournalList, JournalStats, JournalTimerState } from './types.js';
import type { ConsolidationRun } from './types.js';
import type { JournalStore } from './store.js';
/** Summary block returned to the panel route. */
export interface JournalSummary extends JournalStats {
    enabled: boolean;
    consolidateEvery: number;
    lastConsolidationAt: string | null;
    lastError: string | null;
}
/** Dependencies accepted by `createJournalEngine`. */
export interface JournalEngineDeps {
    configOf: () => ConfigShape;
    dataDir: string;
    dshHome: string;
    store: StoreLike;
    modelOf: () => JournalModel | undefined;
    llmOf: () => JudgeLlmService | undefined;
    scrub?: (text: string) => string;
    logger?: LoggerLike;
    onApplied?: () => void;
    isChildSession?: (id: string) => boolean;
    now?: () => Date;
    setTimer?: (callback: () => void, delayMs: number) => unknown;
    clearTimer?: (handle: unknown) => void;
}
/** Handle used by the plugin root, routes and tests. */
export interface JournalEngine {
    readonly store: JournalStore;
    readonly capture: JournalCapture;
    start(): void;
    dispose(): void;
    list(options?: {
        limit?: number;
        offset?: number;
    }): JournalList;
    config(): JournalConfigRead;
    writeConfig(input: unknown): JournalConfigFile;
    summary(): JournalSummary;
    timerState(sessionId: string): JournalTimerState;
    postpone(sessionId: string): JournalTimerState;
    runNow(sessionId: string): JournalTimerState;
    cancel(sessionId: string): JournalTimerState;
    maybeConsolidate(): Promise<ConsolidationRun | undefined>;
}
/** Create the journal engine for one mount. */
export declare function createJournalEngine(deps: JournalEngineDeps): JournalEngine;
