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

import { randomUUID } from 'node:crypto';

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
  content: { type: string; text: string }[];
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
  failure?: { message?: unknown } | undefined;
  [key: string]: unknown;
}

/**
 * The harness `llm` service surface this module calls. Host boundary: the
 * service is mounted by the composition root and read through `llmOf`.
 */
export interface JudgeLlmService {
  prepareCall(
    base: LlmCallBase,
    signal: AbortSignal,
    configure?: (controls: ReasoningControls) => ReasoningControls,
  ): Promise<PreparedCall>;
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
export class JudgeCallError extends Error {
  readonly kind: string | undefined;
  /** Create a judge-call error carrying an optional failure kind. */
  constructor(message: string, kind?: string) {
    super(message);
    this.name = 'JudgeCallError';
    this.kind = kind;
  }
}

/** The message of an unknown thrown value, as the original `error?.message ?? error` read it. */
function failureMessage(failure: unknown): string {
  if (failure !== null && typeof failure === 'object' && 'message' in failure) {
    const message = (failure as { message?: unknown }).message;
    if (message !== null && message !== undefined) return String(message);
  }
  return 'model call failed';
}

/**
 * Accumulate the visible text of one stream.
 */
export async function collectText(stream: AsyncIterable<LlmStreamChunk>): Promise<{ text: string; finish: string }> {
  let text = '';
  let finish: unknown;
  for await (const chunk of stream) {
    if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text;
    else if (chunk?.type === 'finish') finish = chunk.reason ?? chunk;
  }
  const finishRecord = finish !== null && typeof finish === 'object' ? (finish as Record<string, unknown>) : undefined;
  const kind = typeof finishRecord?.kind === 'string' ? finishRecord.kind : typeof finish === 'string' ? finish : 'unknown';
  if (kind === 'error') {
    throw new JudgeCallError(failureMessage(finishRecord?.failure), 'error');
  }
  if (kind === 'aborted') throw new JudgeCallError('model call aborted', 'aborted');
  return { text: text.trim(), finish: kind };
}

/**
 * Ask one model for one answer.
 */
export async function askJudgeModel(options: AskJudgeModelOptions): Promise<{ text: string; finish: string; model: string }> {
  const timeout = AbortSignal.timeout(Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 30_000);
  const signal = options.signal === undefined ? timeout : AbortSignal.any([timeout, options.signal]);
  const requestedSession = typeof options.sessionId === 'string' ? options.sessionId.trim() : '';
  const sessionId = requestedSession.length > 0 ? requestedSession : randomUUID();
  const messages: JudgeStreamMessage[] = [{ role: 'user', content: [{ type: 'text', text: options.user }] }];
  const base: LlmCallBase = { provider: options.provider, model: options.model, maxTokens: options.maxTokens };

  const effort = options.reasoningEffort;
  const configure =
    typeof effort === 'string' && effort.length > 0
      ? (controls: ReasoningControls): ReasoningControls => ({ ...controls, reasoningEffort: effort })
      : undefined;

  let call: PreparedCall;
  try {
    call = await options.llm.prepareCall(base, signal, configure);
  } catch (error) {
    if (configure === undefined) throw error;
    // The default selection's effort may not exist on this model; the call is
    // still worth making without it.
    call = await options.llm.prepareCall(base, signal);
  }

  const stream = options.llm.stream({
    ...call.config,
    sessionId,
    messages,
    system: options.system,
    purpose: options.purpose ?? 'self-improvement-judge',
    signal,
  });
  const collected = await collectText(stream);
  return { ...collected, model: `${options.provider}/${options.model}` };
}
