/**
 * Investigation prompt, parsing and deadline helpers.
 *
 * Split mechanically from `investigate.ts`: the child prompt, the tolerant
 * JSON parser for its answer, the visible-text extraction and the deadline
 * race. `text`, `positiveNumber` and `errorMessage` live here because the
 * prompt helpers use them; the facade and the record module import them.
 *
 * @module dsh-self-improvement/investigate-prompt
 */
/** One recent tool call remembered for the prompt. */
export interface RecentToolCall {
    name?: unknown;
    arguments?: unknown;
}
/** Input accepted by `buildInvestigationPrompt` and threaded through a case. */
export interface InvestigationCaseInput {
    tool?: string;
    signature?: string;
    failure?: string;
    userText?: string;
    cwd?: string;
    storePath?: string;
    count?: number | string;
    calls?: RecentToolCall[];
}
/** The child's parsed finding. */
export interface InvestigationFinding {
    cause: string;
    evidence: string[];
    fix: string;
    needs_user: boolean;
    question: string;
}
/** Result of `parseInvestigation`. */
export type ParseInvestigationResult = {
    ok: true;
    value: InvestigationFinding;
} | {
    ok: false;
    problem: string;
    raw?: string;
};
/** One text block of a subagent result. Host boundary shape. */
export interface SubagentOutputBlock {
    type?: unknown;
    text?: unknown;
}
/** Result a finished investigation child returns. Host boundary shape. */
export interface SubagentResultLike {
    output?: unknown;
    stopReason?: unknown;
    diagnostic?: unknown;
}
/** Tool calls remembered per session for the prompt. */
export declare const RECENT_CALLS: number;
/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
export declare function errorMessage(error: unknown): string;
/** Return the value when it is a string, otherwise an empty string. */
export declare function text(value: unknown): string;
/** Return the numeric value when it is finite and positive, otherwise the fallback. */
export declare function positiveNumber(value: unknown, fallback: number): number;
/**
 * The prompt the child agent receives.
 *
 * Everything the child needs to work without asking: what failed, how often,
 * where, what the user last asked, and which calls led there. It also carries
 * the read-only rules and the answer contract, because those are part of the
 * task and not part of the persona.
 *
 */
export declare function buildInvestigationPrompt(input?: InvestigationCaseInput): string;
/**
 * Parse the child's answer.
 *
 * Tolerant about packaging and strict about the fields, the same way the judge
 * parser is: a cause is required, and `needs_user` has to be a boolean. A
 * report without a cause is not a finding.
 *
 */
export declare function parseInvestigation(text: unknown): ParseInvestigationResult;
/**
 * Await a promise for at most `ms`, resolving with a reason instead of throwing.
 *
 * A child that never answers must not keep a case alive for the whole process,
 * and the caller of `startActivation` cannot cancel an activation that has not
 * been published yet by any other means than its signal.
 *
 */
export declare function untilDeadline<T>(promise: Promise<T>, ms: number): Promise<{
    ok: true;
    value: T;
} | {
    ok: false;
    reason: string;
}>;
/**
 * Visible text of one subagent result.
 *
 */
export declare function outputText(result: SubagentResultLike | undefined | null): string;
