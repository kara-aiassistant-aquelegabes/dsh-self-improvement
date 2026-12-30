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

import { openJournalStore } from './store.js';
import { createJournalCapture } from './capture.js';
import { createJournalGenerator } from './generate.js';
import { createJournalConsolidator } from './consolidate.js';
import { readJournalConfig, writeJournalConfig } from './config.js';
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
  list(options?: { limit?: number; offset?: number }): JournalList;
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
export function createJournalEngine(deps: JournalEngineDeps): JournalEngine {
  const { configOf, dataDir, dshHome, store, logger } = deps;
  const journalStore = openJournalStore({
    dir: dataDir,
    limits: configOf().limits ?? { maxEntryChars: 8000, maxFileBytes: 2_000_000 },
    redact: deps.scrub ?? ((text: string) => text),
    logger,
  });
  const generator = createJournalGenerator({
    journalStore,
    configOf,
    dataDir,
    modelOf: deps.modelOf,
    llmOf: deps.llmOf,
    scrub: deps.scrub,
    logger,
  });
  const consolidator = createJournalConsolidator({
    journalStore,
    store,
    configOf,
    dataDir,
    dshHome,
    modelOf: deps.modelOf,
    llmOf: deps.llmOf,
    scrub: deps.scrub,
    logger,
    now: deps.now,
    onApplied: deps.onApplied,
  });

  let queue: Promise<unknown> = Promise.resolve();
  /** Run one journal-related model job after every job already queued. */
  function serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = queue.then(fn, fn);
    queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /** Queue a consolidation pass after a successful journal write. */
  function scheduleConsolidation(): void {
    void serial(() => consolidator.maybeConsolidate()).catch((error) => {
      logger?.warn?.(`journal consolidation failed: ${error instanceof Error ? error.message : String(error)}`);
    });
  }

  const capture = createJournalCapture({
    configOf,
    dataDir,
    scrub: deps.scrub,
    now: deps.now === undefined ? undefined : () => deps.now!().getTime(),
    setTimer: deps.setTimer,
    clearTimer: deps.clearTimer,
    isChildSession: deps.isChildSession,
    logger,
    onIdle: (pending, signal) =>
      serial(async () => {
        const result = await generator.generate(pending, signal);
        if (result.ok) scheduleConsolidation();
        return { ok: result.ok, aborted: result.aborted, error: result.error };
      }),
  });

  /** Summary from the store and the last consolidation run. */
  function summary(): JournalSummary {
    const stats = journalStore.stats();
    const last = consolidator.lastRun();
    const config = configOf();
    return {
      enabled: config.journal?.enabled !== false,
      total: stats.total,
      unconsolidated: stats.unconsolidated,
      consolidateEvery: Math.max(0, Number(config.journal?.consolidateEvery ?? 10) || 0),
      lastConsolidationAt: last?.finishedAt ?? null,
      lastError: last?.error ?? capture.latestError() ?? null,
    };
  }

  return {
    store: journalStore,
    capture,
    start: () => {
      capture.start();
      scheduleConsolidation();
    },
    dispose: () => {
      capture.dispose();
    },
    list: (options) => journalStore.list(options),
    config: () => readJournalConfig(dataDir),
    writeConfig: (input) => writeJournalConfig(dataDir, input),
    summary,
    timerState: (sessionId) => capture.timerState(sessionId),
    postpone: (sessionId) => capture.postpone(sessionId),
    runNow: (sessionId) => capture.runNow(sessionId),
    cancel: (sessionId) => capture.cancel(sessionId),
    maybeConsolidate: () => serial(() => consolidator.maybeConsolidate()),
  };
}
