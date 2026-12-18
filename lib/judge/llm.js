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

/** A finished stream with an error terminal. */
export class JudgeCallError extends Error {
  /** @param {string} message @param {string} [kind] */
  constructor(message, kind) {
    super(message);
    this.name = 'JudgeCallError';
    this.kind = kind;
  }
}

/**
 * Accumulate the visible text of one stream.
 *
 * @param {AsyncIterable<object>} stream
 * @returns {Promise<{text: string, finish: string}>}
 */
export async function collectText(stream) {
  let text = '';
  let finish;
  for await (const chunk of stream) {
    if (chunk?.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text;
    else if (chunk?.type === 'finish') finish = chunk.reason ?? chunk;
  }
  const kind = typeof finish?.kind === 'string' ? finish.kind : typeof finish === 'string' ? finish : 'unknown';
  if (kind === 'error') {
    const failure = finish?.failure;
    throw new JudgeCallError(failure?.message ?? 'model call failed', 'error');
  }
  if (kind === 'aborted') throw new JudgeCallError('model call aborted', 'aborted');
  return { text: text.trim(), finish: kind };
}

/**
 * Ask one model for one answer.
 *
 * @param {object} options
 * @param {object} options.llm - the harness `llm` service.
 * @param {string} options.provider @param {string} options.model
 * @param {string} [options.reasoningEffort]
 * @param {string} options.system @param {string} options.user
 * @param {number} options.maxTokens @param {number} options.timeoutMs
 * @param {string} [options.sessionId] - originating DSH session id; a new UUID is used when absent or blank.
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{text: string, finish: string, model: string}>}
 */
export async function askJudgeModel(options) {
  const timeout = AbortSignal.timeout(Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : 30_000);
  const signal = options.signal === undefined ? timeout : AbortSignal.any([timeout, options.signal]);
  const requestedSession = typeof options.sessionId === 'string' ? options.sessionId.trim() : '';
  const sessionId = requestedSession.length > 0 ? requestedSession : randomUUID();
  const messages = [{ role: 'user', content: [{ type: 'text', text: options.user }] }];
  const base = { provider: options.provider, model: options.model, maxTokens: options.maxTokens };

  const effort = options.reasoningEffort;
  const configure =
    typeof effort === 'string' && effort.length > 0
      ? (controls) => ({ ...controls, reasoningEffort: effort })
      : undefined;

  let call;
  try {
    call = await options.llm.prepareCall(base, signal, configure);
  } catch (error) {
    if (configure === undefined) throw error;
    // The default selection's effort may not exist on this model; the call is
    // still worth making without it.
    call = await options.llm.prepareCall(base, signal);
  }

  const stream = options.llm.stream({ ...call.config, sessionId, messages, system: options.system, purpose: 'self-improvement-judge', signal });
  const collected = await collectText(stream);
  return { ...collected, model: `${options.provider}/${options.model}` };
}
