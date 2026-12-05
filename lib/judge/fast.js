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

/** Defaults per kind. Empty configuration fields fall back to these. */
export const FAST_DEFAULTS = {
  systemone: {
    baseURL: 'https://api.commandcode.ai/provider/v1/systemone',
    path: '',
    model: 'typesafe/jev',
  },
  openai: {
    baseURL: 'https://api.openai.com/v1',
    path: '/chat/completions',
    model: 'gpt-4o-mini',
  },
};

/** Failures the caller has to show rather than swallow. */
export class FastJudgeError extends Error {
  /** @param {string} message @param {number} [status] @param {string} [body] */
  constructor(message, status, body) {
    super(message);
    this.name = 'FastJudgeError';
    this.status = status;
    this.body = body;
  }
}

/**
 * The endpoint URL for a configuration.
 *
 * @param {object} config
 * @returns {string}
 */
export function endpointOf(config) {
  const kind = config?.kind === 'openai' ? 'openai' : 'systemone';
  const defaults = FAST_DEFAULTS[kind];
  const base = String(config?.baseURL ?? '').trim() || defaults.baseURL;
  const suffix = String(config?.path ?? '').trim() || defaults.path;
  if (suffix.length === 0) return base;
  return `${base.replace(/\/+$/, '')}${suffix.startsWith('/') ? '' : '/'}${suffix}`;
}

/**
 * Model id for a configuration.
 *
 * @param {object} config
 * @returns {string}
 */
export function modelOf(config) {
  const kind = config?.kind === 'openai' ? 'openai' : 'systemone';
  return String(config?.model ?? '').trim() || FAST_DEFAULTS[kind].model;
}

/**
 * The shared answer shape a chat model is asked for.
 *
 * @param {object} questions
 * @returns {string}
 */
export function describeQuestions(questions) {
  const lines = ['QUESTIONS:'];
  for (const [name, spec] of Object.entries(questions)) {
    lines.push(`- ${name} (${spec.type}): ${spec.instructions}`);
    for (const [criterion, meaning] of Object.entries(spec.criteria ?? {})) {
      lines.push(`  - ${criterion}: ${meaning}`);
    }
  }
  return lines.join('\n');
}

/** Instruction used only for the OpenAI-compatible transport. */
export const OPENAI_SYSTEM = [
  'You are a decision scorer inside an agent harness. You receive a STATE and typed QUESTIONS about it.',
  '',
  'Rules:',
  '- Answer with one JSON object. No prose, no code fences, no explanation.',
  '- Every probability is between 0 and 1. Choice probabilities sum to 1 across the named criteria.',
  '- confidence is your own certainty about that answer, 0 to 1.',
  '- Judge only what the state shows. If the state lacks what a question asks about, answer indefinido with low confidence instead of inventing evidence.',
  '',
  'Answer shape:',
  '{"answers": {"<question name>": {"type":"choice","choice":"<criterion>","confidence":<number>}}}',
].join('\n');

/**
 * Strip the wrapper models add even when told not to.
 *
 * @param {string} text @returns {string}
 */
export function unfence(text) {
  const trimmed = String(text ?? '').trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match === null ? trimmed : match[1].trim();
}

/**
 * Normalize one answer into `{type, choice, confidence, probabilities}`.
 *
 * @param {unknown} raw
 * @returns {object|undefined}
 */
export function normalizeAnswer(raw) {
  if (raw === null || typeof raw !== 'object') return undefined;
  const confidenceRaw = Number(raw.confidence);
  let confidence = Number.isFinite(confidenceRaw) ? Math.min(1, Math.max(0, confidenceRaw)) : undefined;
  const probabilities = {};
  if (raw.probabilities !== null && typeof raw.probabilities === 'object' && !Array.isArray(raw.probabilities)) {
    let total = 0;
    for (const [criterion, value] of Object.entries(raw.probabilities)) {
      const probability = Number(value);
      if (!Number.isFinite(probability) || probability < 0) continue;
      probabilities[criterion] = probability;
      total += probability;
    }
    if (total > 0 && total !== 1) {
      for (const key of Object.keys(probabilities)) probabilities[key] = probabilities[key] / total;
    }
  }
  let choice = typeof raw.choice === 'string' && raw.choice.length > 0 ? raw.choice : undefined;
  let best = 0;
  if (choice === undefined) {
    for (const [criterion, probability] of Object.entries(probabilities)) {
      if (probability > best || choice === undefined) {
        choice = criterion;
        best = probability;
      }
    }
  } else if (probabilities[choice] !== undefined) {
    best = probabilities[choice];
  }
  if (choice === undefined) return undefined;
  if (confidence === undefined) confidence = best > 0 ? best : 0.5;
  return { type: 'choice', choice, confidence, probabilities };
}

/**
 * Normalize a whole answers object against the questions asked.
 *
 * @param {unknown} raw @param {object} questions
 * @returns {Record<string, object>}
 */
export function normalizeAnswers(raw, questions) {
  const out = {};
  if (raw === null || typeof raw !== 'object') return out;
  for (const name of Object.keys(questions)) {
    const answer = normalizeAnswer(raw[name]);
    if (answer !== undefined) out[name] = answer;
  }
  return out;
}

/**
 * Resolve the shared secret for this configuration.
 *
 * The harness credential store is asked first for both names, because it
 * resolves a reference through its own layers and then the ambient environment:
 * that is what makes a key saved once in `.credentials.yaml` work here without
 * exporting anything. `apiKeyEnv` is a reference name, not only an environment
 * variable, and the direct `process.env` read stays as the last resort for a
 * process whose environment the store does not see.
 *
 * @param {object} config
 * @param {(name: string) => Promise<string|undefined>} [resolveCredential]
 * @returns {Promise<{value: string, source: string}|undefined>}
 */
export async function resolveSecret(config, resolveCredential) {
  const names = [String(config?.credential ?? '').trim(), String(config?.apiKeyEnv ?? '').trim()].filter(
    (name) => name.length > 0,
  );
  if (typeof resolveCredential === 'function') {
    for (const name of names) {
      try {
        const value = await resolveCredential(name);
        if (typeof value === 'string' && value.length > 0) return { value, source: `credential:${name}` };
      } catch {
        /* fall through to the next source */
      }
    }
  }
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === 'string' && value.length > 0) return { value, source: `env:${name}` };
  }
  return undefined;
}

/**
 * Headers for one call. No secret means no auth header at all, which is what a
 * local endpoint expects.
 *
 * @param {object} config
 * @param {(name: string) => Promise<string|undefined>} [resolveCredential]
 * @returns {Promise<{headers: Record<string, string>, auth: {source: string, header: string}|undefined}>}
 */
export async function authHeaders(config, resolveCredential) {
  const headers = { 'content-type': 'application/json' };
  const secret = await resolveSecret(config, resolveCredential);
  let auth;
  if (secret !== undefined) {
    const header = String(config?.authHeader ?? 'Authorization').trim() || 'Authorization';
    const scheme = String(config?.authScheme ?? 'Bearer').trim();
    headers[header] = scheme.length > 0 ? `${scheme} ${secret.value}` : secret.value;
    auth = { source: secret.source, header };
  }
  for (const [name, value] of Object.entries(config?.headers ?? {})) {
    if (typeof name === 'string' && name.length > 0) headers[name] = String(value);
  }
  return { headers, auth };
}

/**
 * Ask the fast judge.
 *
 * @param {object} options
 * @param {object} options.config - `judge.fast` section.
 * @param {string} options.state
 * @param {object} options.questions
 * @param {AbortSignal} [options.signal]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {(name: string) => Promise<string|undefined>} [options.resolveCredential]
 * @returns {Promise<{answers: object, model: string, latencyMs: number, status: number}>}
 */
export async function askFast(options) {
  const config = options.config ?? {};
  const kind = config.kind === 'openai' ? 'openai' : 'systemone';
  const fetchImpl = options.fetchImpl ?? fetch;
  const model = modelOf(config);
  const url = endpointOf(config);
  const { headers, auth } = await authHeaders(config, options.resolveCredential);

  const body =
    kind === 'systemone'
      ? { model, state: options.state, questions: options.questions }
      : {
          model,
          temperature: 0,
          messages: [
            { role: 'system', content: OPENAI_SYSTEM },
            { role: 'user', content: `${options.state}\n\n${describeQuestions(options.questions)}` },
          ],
          response_format: { type: 'json_object' },
        };

  const timeout = AbortSignal.timeout(Number(config.timeoutMs) > 0 ? Number(config.timeoutMs) : 8000);
  const composed = options.signal === undefined ? timeout : AbortSignal.any([timeout, options.signal]);
  const started = Date.now();
  const response = await fetchImpl(url, { method: 'POST', headers, body: JSON.stringify(body), signal: composed });
  const text = await response.text();
  const latencyMs = Date.now() - started;

  if (!response.ok) {
    throw new FastJudgeError(`fast judge answered ${response.status}`, response.status, text.slice(0, 500));
  }

  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new FastJudgeError('fast judge answered non-JSON', response.status, text.slice(0, 300));
  }

  const rawAnswers = kind === 'systemone' ? payload?.answers : extractChatAnswers(payload);
  if (rawAnswers === null || typeof rawAnswers !== 'object') {
    throw new FastJudgeError('fast judge answered without an answers object', response.status, text.slice(0, 300));
  }
  return { answers: normalizeAnswers(rawAnswers, options.questions), model, latencyMs, status: response.status, auth };
}

/**
 * Pull the answers object out of an OpenAI-compatible response.
 *
 * @param {object} payload
 * @returns {unknown}
 */
export function extractChatAnswers(payload) {
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string') return undefined;
  const text = unfence(content);
  try {
    const parsed = JSON.parse(text);
    return parsed?.answers;
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return undefined;
    try {
      return JSON.parse(text.slice(start, end + 1))?.answers;
    } catch {
      return undefined;
    }
  }
}
