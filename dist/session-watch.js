/**
 * Per-session watch state for the Host half: signal detection state, the
 * end-of-turn notice queue, investigation child tracking and the failure
 * investigation starter. Extracted mechanically from index.ts; behaviour
 * is unchanged.
 *
 * @module dsh-self-improvement/session-watch
 */
import { LIMITS } from './config-loader.js';
import { nudgeText } from './detect.js';
import { errText } from './host-helpers.js';
import { nowIso } from './ids.js';
import { appendInvestigation, investigationId, investigationNotice, runInvestigation, RECENT_CALLS } from './investigate.js';
/** Sessions tracked for signal detection before the oldest are dropped. */
const MAX_SESSIONS = LIMITS.sessions.maxTracked;
/** Distinct signatures one session may start an investigation for. */
const MAX_INVESTIGATED = LIMITS.sessions.maxInvestigatedPerSession;
/** Child session ids remembered so an investigation never investigates itself. */
const MAX_CHILD_SESSIONS = LIMITS.sessions.maxChildSessions;
/**
 * Create the per-session watch state for one mount.
 *
 * @param {object} deps
 * @returns {object}
 */
export function createSessionWatch(deps) {
    const { configOf, judge, logger, scrub } = deps;
    /** Signals seen per session, and the nudge budget for each. */
    const sessions = new Map();
    /** Get or create the detection state for one session. */
    function stateOf(id) {
        let state = sessions.get(id);
        if (state === undefined) {
            state = {
                signal: undefined,
                tools: new Map(),
                calls: [],
                lastUserText: '',
                failures: new Map(),
                failureNudged: new Set(),
                investigated: new Set(),
                investigations: 0,
                scoped: new Set(),
                rulesetNudged: '',
                dueNudged: false,
                loggedAt: -1,
                nudges: 0,
                lastNudgeTurn: undefined,
                turnNudges: 0,
                turnNudgesAt: undefined,
            };
            sessions.set(id, state);
            if (sessions.size > MAX_SESSIONS) {
                const oldest = sessions.keys().next().value;
                if (oldest !== undefined)
                    sessions.delete(oldest);
            }
        }
        return state;
    }
    /**
     * Cases the judge left open, waiting to be announced in the session that
     * produced them. The automatic judge runs after the tool call, so the notice
     * reaches the model at the end of the turn, not inside the tool result. In
     * manual mode it is addressed to the user; in agent mode it asks the agent to
     * settle the case itself.
     */
    const notices = new Map();
    /** Queue one notice for the end of the session turn. */
    function notify(sessionId, text) {
        if (typeof sessionId !== 'string' || text.length === 0)
            return;
        const list = notices.get(sessionId) ?? [];
        list.push(text);
        notices.set(sessionId, list.slice(-5));
    }
    /** Take every queued notice for one session, joined into one text. */
    function takeNotice(sessionId) {
        const list = notices.get(sessionId);
        if (list === undefined || list.length === 0)
            return undefined;
        notices.delete(sessionId);
        return list.join(' ');
    }
    /**
     * Child sessions started by an investigation.
     *
     * Their events keep arriving on the same listener as every other session, and
     * a child that fed its own failures back into detection would investigate
     * itself in a loop. A map and not a set, because the oldest ids have to go
     * once they stop being useful. Bounded on purpose.
     */
    const childSessions = new Map();
    /** Remember one investigation child so its events never feed detection. */
    function markChildSession(id) {
        if (typeof id !== 'string' || id.length === 0)
            return;
        childSessions.set(id, Date.now());
        while (childSessions.size > MAX_CHILD_SESSIONS) {
            const oldest = childSessions.keys().next().value;
            if (oldest === undefined)
                break;
            childSessions.delete(oldest);
        }
    }
    /** Whether one session id is a remembered investigation child. */
    function isChildSession(id) {
        return childSessions.has(id);
    }
    /**
     * Remember one tool call for the investigation prompt.
     *
     * Only the name and the arguments go in: the result of a call is either in the
     * failure text or evidence of nothing.
     *
     * @param {object} state @param {object|undefined} data - the `tool/call` payload.
     */
    function rememberCall(state, data) {
        const payload = (data !== null && typeof data === 'object' ? data : {});
        const raw = payload.arguments;
        let args = '';
        if (typeof raw === 'string')
            args = raw;
        else if (raw !== undefined && raw !== null) {
            try {
                args = JSON.stringify(raw);
            }
            catch {
                args = '';
            }
        }
        state.calls.push({ name: String(payload.name ?? ''), arguments: args.slice(0, 800) });
        if (state.calls.length > RECENT_CALLS)
            state.calls.splice(0, state.calls.length - RECENT_CALLS);
    }
    /**
     * Start a case when a failure signature crosses the investigate threshold.
     *
     * Called from inside the session event handler: it never awaits and never
     * throws, because the child agent and the judge call take minutes and the turn
     * that produced the failure has to keep going without them.
     *
     * @param {{session: object, state: object, toolName?: string, signature: string, count: number, failure: string}} input
     */
    /** Whether failure investigation is switched on in the current configuration. */
    function investigateEnabled() {
        return configOf().investigate?.enabled === true;
    }
    /** Start one failure investigation when the signature count crosses the configured threshold within the per-session budget, otherwise do nothing. */
    function maybeInvestigate(input) {
        const { session, state, toolName, signature, count, failure } = input;
        const investigate = configOf().investigate ?? {};
        if (investigate.enabled !== true)
            return;
        // The classification is the judge's, so a deployment that turned the judge
        // off would pay for a child and get a fallback for it.
        if (configOf().judge?.enabled === false)
            return;
        const configuredThreshold = Number(investigate.threshold);
        const threshold = Number.isFinite(configuredThreshold) ? Math.max(2, configuredThreshold) : 3;
        if (!Number.isFinite(count) || count < threshold)
            return;
        // One case per signature per session, whatever happens to it afterwards.
        if (state.investigated.has(signature))
            return;
        if (state.investigated.size >= MAX_INVESTIGATED)
            return;
        const configuredBudget = Number(investigate.maxPerSession);
        const budget = Number.isFinite(configuredBudget) ? Math.max(0, configuredBudget) : 2;
        if (state.investigations >= budget)
            return;
        state.investigated.add(signature);
        state.investigations += 1;
        const sessionId = typeof session.id === 'string' ? session.id : undefined;
        const caseInfo = {
            tool: toolName ?? 'tool',
            signature,
            failure,
            count,
            userText: state.lastUserText,
            cwd: String(session?.header?.cwd ?? session?.cwd ?? ''),
            calls: state.calls.slice(),
            storePath: deps.storeDir,
        };
        void runCase({ sessionId, investigate, caseInfo }).catch((error) => {
            logger?.warn?.(`failure investigation failed: ${errText(error)}`);
        });
    }
    /**
     * Run one case to its verdict, record it, and deliver it.
     *
     * A record is written for every case that started, the timed-out one included,
     * because a silent timeout is indistinguishable from a feature that never ran.
     * A case that could not start at all, for lack of the subagents service or of
     * a live parent, is skipped without a record: there is nothing to report.
     *
     * @param {{sessionId: string, investigate: object, caseInfo: object}} input
     * @returns {Promise<void>}
     */
    async function runCase(input) {
        const { sessionId, investigate, caseInfo } = input;
        const services = deps.servicesOf();
        const outcome = await runInvestigation({
            investigate,
            subagents: services.subagents,
            agents: services.agents,
            // The options type calls the session id a string; a case without one
            // keeps the runtime undefined the original code passed through.
            sessionId: sessionId,
            judge,
            case: caseInfo,
            logger,
            onChild: markChildSession,
        });
        if (outcome.skipped !== undefined) {
            logger?.info?.(`failure investigation skipped: ${outcome.skipped}`);
            return;
        }
        appendInvestigation(deps.storeDir, {
            id: investigationId(),
            at: nowIso(),
            // A case without a session id records the absence as-is; the record
            // type calls it a string, so the cast preserves the runtime value.
            session: sessionId,
            tool: caseInfo.tool,
            signature: caseInfo.signature,
            count: caseInfo.count,
            investigation: outcome.investigation ?? null,
            verdict: outcome.verdict ?? null,
            confidence: typeof outcome.confidence === 'number' ? outcome.confidence : null,
            reason: String(outcome.reason ?? outcome.problem ?? 'no verdict').slice(0, 600),
        }, { redact: scrub, logger });
        if (outcome.ok !== true) {
            // The nudge the plugin already had is the honest fallback: the agent is
            // still looking at a repeated failure with no cause in hand.
            notify(sessionId, nudgeText('repeated_tool_error', `${caseInfo.signature} (${caseInfo.count}x)`));
            return;
        }
        const notice = investigationNotice(outcome, caseInfo);
        if (notice.length > 0)
            notify(sessionId, notice);
    }
    return { sessions, stateOf, notify, takeNotice, isChildSession, markChildSession, rememberCall, maybeInvestigate, investigateEnabled };
}
