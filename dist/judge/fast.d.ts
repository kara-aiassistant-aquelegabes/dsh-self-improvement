/**
 * The fast judge's transport.
 *
 * Two protocols behind one function, and neither is tied to a vendor:
 *
 * - `systemone`: a decision endpoint that answers `{model, state, questions}`
 *   with calibrated probabilities. Any server or proxy speaking that contract
 *   works; `baseURL` and `path` decide which.
 * - `openai`: any OpenAI-compatible chat completion API. The same four
 *   questions are asked and the answer is normalized into the same shape.
 *
 * The honest limitation of the second is written in the README and in the
 * panel: a chat model's numbers are prompted, not calibrated. They are useful
 * for a threshold, not for a measurement.
 *
 * @module dsh-self-improvement/judge/fast
 */
/** One typed question, in the shape both transports accept. */
export interface FastQuestionSpecLike {
    type: string;
    instructions: string;
    criteria?: Record<string, string>;
}
/** The `fast` transport configuration. Every field is optional at this boundary. */
export interface FastTransportConfig {
    enabled?: boolean;
    kind?: string;
    baseURL?: string;
    path?: string;
    model?: string;
    apiKeyEnv?: string;
    credential?: string;
    authHeader?: string;
    authScheme?: string;
    headers?: Record<string, unknown>;
    timeoutMs?: number | string;
}
/** Resolve a credential reference through the harness credential store. */
export type CredentialResolver = (name: string) => Promise<string | undefined>;
/** One normalized fast-judge answer. */
export interface NormalizedAnswer {
    type: 'choice';
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
}
/** A resolved shared secret and where it came from. */
export interface ResolvedSecret {
    value: string;
    source: string;
}
/** Headers and auth provenance for one fast-judge call. */
export interface AuthHeadersResult {
    headers: Record<string, string>;
    auth: {
        source: string;
        header: string;
    } | undefined;
}
/** Options accepted by `askFast`. */
export interface AskFastOptions {
    config?: FastTransportConfig;
    state: string;
    questions: Record<string, FastQuestionSpecLike>;
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
    resolveCredential?: CredentialResolver;
}
/** Result of `askFast`. */
export interface AskFastResult {
    answers: Record<string, NormalizedAnswer>;
    model: string;
    latencyMs: number;
    status: number;
    auth: {
        source: string;
        header: string;
    } | undefined;
}
/** Defaults per kind. Empty configuration fields fall back to these. */
export declare const FAST_DEFAULTS: {
    systemone: {
        baseURL: string;
        path: string;
        model: string;
    };
    openai: {
        baseURL: string;
        path: string;
        model: string;
    };
};
/** Failures the caller has to show rather than swallow. */
export declare class FastJudgeError extends Error {
    readonly status: number | undefined;
    readonly body: string | undefined;
    /** Create a fast-judge error carrying an optional HTTP status and response body. */
    constructor(message: string, status?: number, body?: string);
}
/**
 * The endpoint URL for a configuration.
 */
export declare function endpointOf(config: FastTransportConfig | undefined | null): string;
/**
 * Model id for a configuration.
 */
export declare function modelOf(config: FastTransportConfig | undefined | null): string;
/**
 * The shared answer shape a chat model is asked for.
 */
export declare function describeQuestions(questions: Record<string, FastQuestionSpecLike>): string;
/** Instruction used only for the OpenAI-compatible transport. */
export declare const OPENAI_SYSTEM: string;
/**
 * Strip the wrapper models add even when told not to.
 */
export declare function unfence(text: unknown): string;
/**
 * Normalize one answer into `{type, choice, confidence, probabilities}`.
 */
export declare function normalizeAnswer(raw: unknown): NormalizedAnswer | undefined;
/**
 * Normalize a whole answers object against the questions asked.
 */
export declare function normalizeAnswers(raw: unknown, questions: Record<string, FastQuestionSpecLike>): Record<string, NormalizedAnswer>;
/**
 * Resolve the shared secret for this configuration.
 *
 * The harness credential store is asked first for both names, because it
 * resolves a reference through its own layers and then the ambient environment:
 * that is what makes a key saved once in `.credentials.yaml` work here without
 * exporting anything. `apiKeyEnv` is a reference name, not only an environment
 * variable, and the direct `process.env` read stays as the last resort for a
 * process whose environment the store does not see.
 */
export declare function resolveSecret(config: FastTransportConfig | undefined | null, resolveCredential?: CredentialResolver): Promise<ResolvedSecret | undefined>;
/**
 * Headers for one call. No secret means no auth header at all, which is what a
 * local endpoint expects.
 */
export declare function authHeaders(config: FastTransportConfig | undefined | null, resolveCredential?: CredentialResolver): Promise<AuthHeadersResult>;
/**
 * Ask the fast judge.
 */
export declare function askFast(options: AskFastOptions): Promise<AskFastResult>;
/**
 * Pull the answers object out of an OpenAI-compatible response.
 */
export declare function extractChatAnswers(payload: unknown): unknown;
