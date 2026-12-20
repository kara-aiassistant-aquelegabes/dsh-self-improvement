/**
 * Shared helpers for the model-callable tools: JSON-safe output, the shared
 * output schema, and the execution-context accessors every tool module reads.
 *
 * @module dsh-self-improvement/tools-support
 */

/** JSON value accepted by the tool output schema. */
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

/**
 * Recursively drop undefined fields so the result satisfies the JSON schema.
 *
 * @param value - freshly built tool result.
 * @returns JSON-safe value.
 */
export function jsonSafe(value: unknown): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (typeof value === 'object') {
    const result: { [key: string]: JsonValue } = {};
    for (const [key, child] of Object.entries(value)) {
      if (child !== undefined) result[key] = jsonSafe(child);
    }
    return result;
  }
  return null;
}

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
export function renderJson(_args: unknown, value: JsonValue): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}

/** The output schema shared by every tool here: one JSON value. */
export const OUTPUT = { schema: { type: 'json' }, render: renderJson } as const;

/** Read a nested string field from an untyped execution object. */
export function strAt(value: unknown, keys: string[]): string {
  let current: unknown = value;
  for (const key of keys) {
    if (current === null || typeof current !== 'object') return '';
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === 'string' ? current : '';
}

/**
 * The session working directory, when the caller has one.
 *
 * @param {object} exec
 * @returns {string}
 */
export function cwdOf(exec: ToolExecLike): string {
  const candidates = [strAt(exec, ['agent', 'session', 'cwd']), strAt(exec, ['session', 'cwd']), strAt(exec, ['cwd'])];
  for (const value of candidates) {
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return process.cwd();
}

/** The session id, when the host exposes one. */
export function sessionOf(exec: ToolExecLike): string {
  const candidates = [strAt(exec, ['agent', 'session', 'id']), strAt(exec, ['session', 'id'])];
  for (const value of candidates) {
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return '';
}
