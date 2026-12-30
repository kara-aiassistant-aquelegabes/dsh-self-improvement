/**
 * The text judge: one model call, one JSON answer.
 *
 * The harness's own model service is the only supported path into a provider,
 * and a request may carry an identity-free user message, so this stays a
 * one-shot call with no history. The session id is routing metadata for
 * providers that require one; it changes no message. Text is accumulated from
 * the stream's deltas; the terminal chunk decides whether the call actually
 * finished well.
 *
 * @module dsh-self-improvement/judge/llm
 */
/** Base selection handed to `llm.prepareCall`. */
export interface LlmCallBase {
    provider: string;
    model: string;
    maxTokens: number;
}
/** Controls object the host passes to a reasoning-effort configurator. */
export type ReasoningControls = Record<string, unknown>;
/** One prepared call: the resolved configuration the stream request spreads. */
export interface PreparedCall {
    config: Record<string, unknown>;
}
/** One user message in a judge stream request. */
export interface JudgeStreamMessage {
    role: string;
    content: {
        type: string;
        text: string;
    }[];
}
/** Request handed to `llm.stream`. Host boundary shape. */
export interface JudgeLlmStreamRequest {
    sessionId: string;
    messages: JudgeStreamMessage[];
    system: string;
    purpose: string;
    signal: AbortSignal;
    [key: string]: unknown;
}
/** One chunk of a judge stream. Host boundary shape; fields narrow at the call site. */
export interface LlmStreamChunk {
    type?: string;
    text?: unknown;
    reason?: unknown;
    kind?: unknown;
    failure?: {
        message?: unknown;
    } | undefined;
    [key: string]: unknown;
}
/**
 * The harness `llm` service surface this module calls. Host boundary: the
 * service is mounted by the composition root and read through `llmOf`.
 */
export interface JudgeLlmService {
    prepareCall(base: LlmCallBase, signal: AbortSignal, configure?: (controls: ReasoningControls) => ReasoningControls): Promise<PreparedCall>;
    stream(request: JudgeLlmStreamRequest): AsyncIterable<LlmStreamChunk>;
}
/** Options accepted by `askJudgeModel`. */
export interface AskJudgeModelOptions {
    llm: JudgeLlmService;
    provider: string;
    model: string;
    reasoningEffort?: string;
    system: string;
    user: string;
    maxTokens: number;
    timeoutMs: number;
    /** Originating DSH session id; a new UUID is used when absent or blank. */
    sessionId?: string;
    signal?: AbortSignal;
    /** Stream purpose metadata; defaults to the judge purpose. */
    purpose?: string;
}
/** A finished stream with an error terminal. */
export declare class JudgeCallError extends Error {
    readonly kind: string | undefined;
    /** Create a judge-call error carrying an optional failure kind. */
    constructor(message: string, kind?: string);
}
/**
 * Accumulate the visible text of one stream.
 */
export declare function collectText(stream: AsyncIterable<LlmStreamChunk>): Promise<{
    text: string;
    finish: string;
}>;
/**
 * Ask one model for one answer.
 */
export declare function askJudgeModel(options: AskJudgeModelOptions): Promise<{
    text: string;
    finish: string;
    model: string;
}>;
