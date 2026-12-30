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
import { createJournalEngine } from './index.js';
import { registerJournalEvents } from './events.js';
/** Create the journal engine, wire its events and start recovery. */
export function mountJournal(deps) {
    /** First model selected for the judge, or the DSH default, for journaling calls. */
    const modelOf = () => {
        try {
            const read = deps.judge.config();
            return deps.judge.resolveModels(read.config).models[0];
        }
        catch {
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
