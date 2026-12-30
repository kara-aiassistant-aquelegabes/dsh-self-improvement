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

import { createJournalEngine, type JournalEngine } from './index.js';
import { registerJournalEvents } from './events.js';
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
export function mountJournal(deps: MountJournalDeps): { engine: JournalEngine; dispose: () => void } {
  /** First model selected for the judge, or the DSH default, for journaling calls. */
  const modelOf = () => {
    try {
      const read = deps.judge.config();
      return deps.judge.resolveModels(read.config).models[0];
    } catch {
      return undefined;
    }
  };
  const engine = createJournalEngine({
    configOf: deps.configOf,
    dataDir: deps.dataDir,
    dshHome: deps.dshHome,
    store: deps.store,
    modelOf,
    llmOf: deps.llmOf,
    scrub: deps.scrub,
    logger: deps.logger,
    onApplied: deps.onApplied,
    isChildSession: deps.isChildSession,
  });
  const disposeEvents = registerJournalEvents(deps.ctx, (session, event) => engine.capture.observe(session, event));
  engine.start();
  return {
    engine,
    dispose: () => {
      disposeEvents?.();
      engine.dispose();
    },
  };
}
