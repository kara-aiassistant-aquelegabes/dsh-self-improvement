/**
 * Session event wiring: signal detection on `session/event` and the
 * end-of-turn notices on `agent/turn-stopping`.
 *
 * Both listeners are registered here so the composition root in index.ts
 * stays a wiring diagram. The detection state itself lives in the session
 * watch; this module only translates host events into watch calls and
 * steers the agent through message objects built by detect.ts.
 *
 * @module dsh-self-improvement/session-events
 */
import { classify, failureText, isFailure, noticeMessage, nudgeMessage, presetSkipped, userText } from './detect.js';
import { dateStamp } from './ids.js';
import { observeToolCall } from './scoped.js';
import { rulesetFreshness } from './ruleset.js';
import { compiledPatterns, errText } from './host-helpers.js';
import { LIMITS } from './config-loader.js';
/** Tool call ids remembered per session before the oldest are dropped. */
const MAX_TRACKED_CALLS = LIMITS.sessions.maxTrackedCalls;
/**
 * Whether a user-role message is really an instruction update from the host.
 *
 * The host delivers a reloaded AGENTS.md, skill or project rule as a
 * `user/message` with `source.kind: "agent-instructions"`. Scanning that text for
 * corrections is how a phrase inside an instruction file becomes a false nudge.
 */
function isInstructionUpdate(data) {
    if (data === null || typeof data !== 'object')
        return false;
    const source = data.source;
    if (source === null || typeof source !== 'object')
        return false;
    const fields = source;
    return fields.kind === 'agent-instructions' || fields.form === 'instructions' || fields.kind === 'self-improvement';
}
/**
 * Register the `session/event` listener: tool-call tracking, scoped-rule
 * observation, failure counting and correction classification.
 *
 * @param deps - host context, config reader, session watch and tool registry handle.
 * @returns the disposer for the registration, when the host provides one.
 */
export function registerSessionEvents(deps) {
    const { ctx, configOf, watch, registeredTools, dshHome, logger } = deps;
    // `ctx.on` returns an untyped disposer; the cast at each registration is the
    // single documented boundary for the teardown calls in index.ts.
    return ctx.on?.('session/event', (sessionRaw, eventRaw) => {
        const session = sessionRaw !== null && typeof sessionRaw === 'object' ? sessionRaw : {};
        const event = (eventRaw !== null && typeof eventRaw === 'object' ? eventRaw : {});
        const data = (event.data !== null && typeof event.data === 'object' ? event.data : {});
        try {
            // The language instruction lives in the tool descriptions, so a changed
            // setting has to reach the registrations before the next request is built.
            if (event?.type === 'turn/start')
                registeredTools.sync();
            const id = session?.id;
            if (typeof id !== 'string')
                return;
            // An investigation child never feeds the detector: its own failures would
            // otherwise be counted, and a child that repeats a failure could start a
            // second child under itself.
            if (watch.isChildSession(id))
                return;
            const state = watch.stateOf(id);
            const capture = configOf().capture ?? {};
            if (event?.type === 'user/message') {
                if (capture.skipAgentInstructions !== false && isInstructionUpdate(data))
                    return;
                const text = userText(data);
                const limit = Math.max(1000, Number(configOf().recall?.maxSessionChars ?? 4000));
                state.lastUserText = text.slice(0, limit);
            }
            if (event?.type === 'tool/call' && configOf().scoped?.enabled !== false) {
                try {
                    observeToolCall({ session, event: { data: { name: data.name, arguments: data.arguments } }, dshHome, stateOf: watch.stateOf, logger });
                }
                catch (error) {
                    logger?.warn?.(`scoped rule scan failed: ${errText(error)}`);
                }
            }
            if (capture.enabled === false)
                return;
            if (event?.type === 'tool/call') {
                const callId = data.callId;
                const toolName = data.name;
                if (typeof callId === 'string' && typeof toolName === 'string') {
                    state.tools.set(callId, toolName);
                    if (state.tools.size > MAX_TRACKED_CALLS) {
                        const oldest = state.tools.keys().next().value;
                        if (oldest !== undefined)
                            state.tools.delete(oldest);
                    }
                }
                if (typeof toolName === 'string' && watch.investigateEnabled())
                    watch.rememberCall(state, data);
                if (toolName === 'learning_log') {
                    state.loggedAt = Date.now();
                    state.signal = undefined;
                }
                return;
            }
            if (event?.type === 'tool/result' && isFailure(data)) {
                const callId = data.message?.callId;
                const toolName = typeof callId === 'string' ? state.tools.get(callId) : undefined;
                const ignored = Array.isArray(capture.ignoreTools) ? capture.ignoreTools : [];
                if (typeof toolName === 'string' && ignored.includes(toolName))
                    return;
                const failure = failureText(data);
                const signature = `${toolName ?? 'tool'}: ${(failure.split('\n')[0] ?? '').slice(0, 120)}`;
                const count = (state.failures.get(signature) ?? 0) + 1;
                state.failures.set(signature, count);
                // Starting a case is a background side effect and must not change what
                // the nudge below sees, so it is consulted after the count is recorded
                // and before the nudge decides.
                watch.maybeInvestigate({ session, state, toolName, signature, count, failure });
                const threshold = Math.max(2, Number(capture.repeatThreshold ?? 2));
                if (count >= threshold) {
                    if (state.failureNudged.has(signature))
                        return;
                    state.failureNudged.add(signature);
                    state.signal = {
                        kind: 'repeated_tool_error',
                        matched: `${signature} (${count}x)`,
                        at: Date.now(),
                        text: failure,
                    };
                    return;
                }
                state.signal = {
                    kind: 'tool_error',
                    matched: toolName ?? 'tool',
                    at: Date.now(),
                    text: failure,
                };
                return;
            }
            if (event?.type === 'user/message') {
                if (capture.skipAgentInstructions !== false && isInstructionUpdate(data))
                    return;
                const found = classify(userText(data), compiledPatterns(capture));
                if (found !== undefined) {
                    state.signal = { kind: found.signal, matched: found.matched, at: Date.now() };
                }
            }
        }
        catch (error) {
            logger?.warn?.(`signal scan failed: ${errText(error)}`);
        }
    });
}
/**
 * Register the `agent/turn-stopping` listener: queued judge notices first,
 * then due-review and stale-audit reminders, then the capture nudge.
 *
 * @param deps - host context, config reader, session watch, store and logger.
 * @returns the disposer for the registration, when the host provides one.
 */
export function registerTurnNotices(deps) {
    const { ctx, configOf, watch, store, dshHome, logger } = deps;
    return ctx.on?.('agent/turn-stopping', (payloadRaw) => {
        const payload = (payloadRaw !== null && typeof payloadRaw === 'object' ? payloadRaw : {});
        try {
            const agent = payload?.agent;
            const turn = payload?.turn;
            if (agent === undefined || typeof agent.steer !== 'function')
                return;
            const id = agent.session?.id;
            if (typeof id !== 'string')
                return;
            // A case the judge left open outranks the capture nudge: it is a decision
            // the agent still owes in agent mode, or one waiting for the user in manual
            // mode.
            const notice = watch.takeNotice(id);
            if (notice !== undefined) {
                const agentMode = configOf().promotion?.mode === 'agent';
                agent.steer(noticeMessage(notice, agentMode ? 'a judgment needs a decision from the agent' : 'a judgment needs a decision from the user'));
                return;
            }
            const state = watch.stateOf(id);
            const capture = configOf().capture ?? {};
            const review = configOf().review ?? {};
            if (review.enabled !== false && review.notifyDue !== false && state.dueNudged !== true) {
                const today = dateStamp();
                const due = store
                    .search({ type: 'promotion', limit: 500 })
                    .entries.filter((row) => ['applied', 'verified'].includes(String(row.state ?? '')) &&
                    String(row.review ?? '') !== '' &&
                    String(row.review) <= today);
                if (due.length > 0) {
                    state.dueNudged = true;
                    const shown = due.slice(0, 3).map((row) => `${row.id} (${row.pattern || row.target})`);
                    const more = due.length > shown.length ? `, and ${due.length - shown.length} more` : '';
                    const agentMode = configOf().promotion?.mode === 'agent';
                    const text = agentMode
                        ? `Review due for ${shown.join(', ')}${more}. Call learning_search with dueReview true, check each rule against the store and AGENTS.md, and record helped, neutral or hurt with learning_update. Do not ask the user for permission.`
                        : `Review due for ${shown.join(', ')}${more}. The panel has the Rule health card. Tell the user which rules are due; in manual mode the verdict is theirs.`;
                    agent.steer(noticeMessage(text, 'rules are due for review'));
                    return;
                }
            }
            const ruleset = configOf().ruleset ?? {};
            if (ruleset.enabled !== false && ruleset.remindAfterChange !== false) {
                const freshness = rulesetFreshness(dshHome);
                if (freshness.stale && freshness.reportAt.length > 0 && state.rulesetNudged !== freshness.policyMtime) {
                    state.rulesetNudged = freshness.policyMtime;
                    const hours = Math.max(1, Number(ruleset.auditWindowHours ?? 720));
                    agent.steer(noticeMessage(`The dsh-ruleset policy changed after the last audit. Call ruleset_audit with window_hours ${hours}, then state the summary. Do not ask the user for permission.`, 'the ruleset audit is stale'));
                    return;
                }
            }
            if (capture.enabled === false || capture.nudge === false)
                return;
            // A chat channel answers on another surface: the reminder would cost a
            // delivery and buy nothing the person can use. Capture and the judgment
            // notice above stay on.
            if (presetSkipped(capture.skipPresets, agent.session?.header?.agentPreset))
                return;
            if (state.signal === undefined)
                return;
            if (state.loggedAt >= state.signal.at)
                return;
            const maxPerSession = Number(capture.maxPerSession ?? 5);
            if (state.nudges >= maxPerSession)
                return;
            const perTurn = Number(capture.maxPerTurn ?? 1);
            if (state.turnNudgesAt !== turn) {
                state.turnNudgesAt = turn;
                state.turnNudges = 0;
            }
            if (state.turnNudges >= perTurn)
                return;
            const cooldown = Number(capture.cooldownTurns ?? 1);
            if (typeof state.lastNudgeTurn === 'number' && typeof turn === 'number' && turn - state.lastNudgeTurn < cooldown)
                return;
            state.nudges += 1;
            state.turnNudges += 1;
            state.lastNudgeTurn = turn;
            const nudged = state.signal.kind;
            const matched = state.signal.matched;
            if (nudged === 'repeated_tool_error')
                state.signal = undefined;
            agent.steer(nudgeMessage(nudged, matched));
        }
        catch (error) {
            logger?.warn?.(`nudge failed: ${errText(error)}`);
        }
    });
}
