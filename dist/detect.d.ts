/**
 * Signal detection.
 *
 * The plugin watches the durable session log for three things a person would
 * call a lesson: the user correcting the agent, a tool failing, and the user
 * asking for a capability that does not exist. Detection is local and lexical:
 * no model call, no network, no cost. It is deliberately blunt, because the
 * nudge it triggers is cheap to ignore and expensive to get wrong.
 *
 * @module dsh-self-improvement/detect
 */
/** Compiled signal patterns, one list per signal kind. */
export interface CompiledPatterns {
    correction: RegExp[];
    capability: RegExp[];
}
/** Pattern lists as configured, before compilation. */
export interface PatternLists {
    correction?: string[];
    capability?: string[];
}
/** The message object `agent.steer` accepts. */
export interface SteerMessage {
    id: string;
    role: 'user';
    content: {
        type: 'text';
        text: string;
    }[];
    source: {
        kind: string;
        form: 'notice';
        summary: string;
    };
}
/**
 * Compile the configured regular expressions once per mount.
 *
 * @param patterns - `{correction: string[], capability: string[]}`.
 * @returns compiled patterns per signal kind.
 */
export declare function compilePatterns(patterns: PatternLists | undefined | null): CompiledPatterns;
/**
 * Classify one piece of user text.
 *
 * @param text - the user text to classify.
 * @param compiled - compiled patterns per signal kind.
 * @returns the matched signal and text, or undefined when nothing matches.
 */
export declare function classify(text: unknown, compiled: CompiledPatterns): {
    signal: string;
    matched: string;
} | undefined;
/**
 * Plain text of a `user/message` payload.
 *
 * The event data is the message itself: `{role, content: [{type: 'text', text}]}`.
 * Images and attachments are ignored.
 *
 * @param data - the event payload.
 * @returns the concatenated text parts.
 */
export declare function userText(data: unknown): string;
/**
 * Whether a `tool/result` payload is a failure.
 *
 * @param data - the event payload.
 * @returns true when the payload carries an error or an error message.
 */
export declare function isFailure(data: unknown): boolean;
/**
 * Short text of a tool result, for the error entry draft.
 *
 * @param data - the event payload.
 * @param limit - maximum characters kept.
 * @returns the failure text, trimmed and capped.
 */
export declare function failureText(data: unknown, limit?: number): string;
/**
 * The message the agent sees when a signal went unlogged.
 *
 * Kept short on purpose: it lands as a steering message inside a live turn, and
 * a paragraph of policy there costs attention the actual task needs.
 *
 * @param signal - the detected signal kind.
 * @param matched - the matched text or failure signature.
 * @returns the nudge text.
 */
export declare function nudgeText(signal: string, matched: string): string;
/**
 * Build one message the plugin can hand to `agent.steer`.
 *
 * `agent.steer` takes a message, not text: it writes the value straight into the
 * durable inbox log, and the log reader refuses anything in `inserted` that is
 * not a message object. A bare string is not a cosmetic mistake, it makes the
 * whole session unreadable on its next load, so every steer goes through here.
 *
 * @param text - the message body.
 * @param summary - one-line summary recorded in the message source.
 * @returns the steer message object.
 */
export declare function noticeMessage(text: string, summary: string): SteerMessage;
/**
 * The steering message the agent sees when a signal went unlogged.
 *
 * @param signal - the detected signal kind.
 * @param matched - the matched text or failure signature.
 * @returns the steer message object.
 */
export declare function nudgeMessage(signal: string, matched: string): SteerMessage;
/**
 * Whether this session's agent preset is on the list that must stay quiet.
 *
 * A chat channel is the case this exists for: the preset is durable on the
 * session header, so a resumed session keeps answering the same way.
 *
 * @param list - configured preset ids.
 * @param preset - the session's agent preset, as read from the header.
 * @returns true when the preset is listed.
 */
export declare function presetSkipped(list: readonly string[] | undefined, preset: unknown): boolean;
