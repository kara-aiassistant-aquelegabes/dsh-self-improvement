/**
 * Host mounting helper for the journal engine.
 *
 * Keeps the composition root short: resolves the journal model from the judge
 * selection, creates the engine, registers the session listener and starts
 * pending recovery. The returned disposer unregisters the listener and stops
 * timers and in-flight work.
 *
 * @module dsh-self-improvement/journal/mount
 */
import { type JournalEngine } from './index.js';
import type { ConfigShape, LoggerLike, PluginContext, StoreLike } from '../types.js';
import type { JudgeEngine } from '../judge/index.js';
import type { JudgeLlmService } from '../judge/llm.js';
/** Dependencies accepted by `mountJournal`. */
export interface MountJournalDeps {
    ctx: PluginContext;
    configOf: () => ConfigShape;
    dataDir: string;
    dshHome: string;
    store: StoreLike;
    judge: JudgeEngine;
    llmOf: () => JudgeLlmService | undefined;
    scrub: (text: string) => string;
    logger?: LoggerLike;
    onApplied?: () => void;
    isChildSession: (id: string) => boolean;
}
/** Create the journal engine, wire its events and start recovery. */
export declare function mountJournal(deps: MountJournalDeps): {
    engine: JournalEngine;
    dispose: () => void;
};
