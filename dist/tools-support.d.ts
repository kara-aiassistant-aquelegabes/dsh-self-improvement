/**
 * Shared helpers for the model-callable tools: JSON-safe output, the shared
 * output schema, and the execution-context accessors every tool module reads.
 *
 * @module dsh-self-improvement/tools-support
 */
/** JSON value accepted by the tool output schema. */
export type JsonValue = null | boolean | number | string | JsonValue[] | {
    [key: string]: JsonValue;
};
/**
 * Recursively drop undefined fields so the result satisfies the JSON schema.
 *
 * @param value - freshly built tool result.
 * @returns JSON-safe value.
 */
export declare function jsonSafe(value: unknown): JsonValue;
/** Structural view of a tool execution context: only the session fields read here. */
export interface ToolExecLike {
    agent?: unknown;
    session?: unknown;
    cwd?: unknown;
}
/** What the judge-queue note returns for one logged entry. */
export interface NoteResult {
    queued?: boolean;
    reason?: string;
}
/** Render one JSON value as a single text block for the model. */
export declare function renderJson(_args: unknown, value: JsonValue): {
    type: 'text';
    text: string;
}[];
/** The output schema shared by every tool here: one JSON value. */
export declare const OUTPUT: {
    readonly schema: {
        readonly type: "json";
    };
    readonly render: typeof renderJson;
};
/** Read a nested string field from an untyped execution object. */
export declare function strAt(value: unknown, keys: string[]): string;
/**
 * The session working directory, when the caller has one.
 *
 * @param {object} exec
 * @returns {string}
 */
export declare function cwdOf(exec: ToolExecLike): string;
/** The session id, when the host exposes one. */
export declare function sessionOf(exec: ToolExecLike): string;
