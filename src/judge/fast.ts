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
  auth: { source: string; header: string } | undefined;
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
  auth: { source: string; header: string } | undefined;
}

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
  readonly status: number | undefined;
  readonly body: string | undefined;
  /** Create a fast-judge error carrying an optional HTTP status and response body. */
  constructor(message: string, status?: number, body?: string) {
    super(message);
    this.name = 'FastJudgeError';
    this.status = status;
    this.body = body;
  }
}

/**
 * The endpoint URL for a configuration.
 */
export function endpointOf(config: FastTransportConfig | undefined | null): string {
  const kind = config?.kind === 'openai' ? 'openai' : 'systemone';
  const defaults = FAST_DEFAULTS[kind];
  const base = String(config?.baseURL ?? '').trim() || defaults.baseURL;
  const suffix = String(config?.path ?? '').trim() || defaults.path;
  if (suffix.length === 0) return base;
  return `${base.replace(/\/+$/, '')}${suffix.startsWith('/') ? '' : '/'}${suffix}`;
}

/**
 * Model id for a configuration.
 */
export function modelOf(config: FastTransportConfig | undefined | null): string {
  const kind = config?.kind === 'openai' ? 'openai' : 'systemone';
  return String(config?.model ?? '').trim() || FAST_DEFAULTS[kind].model;
}

/**
 * The shared answer shape a chat model is asked for.
 */
export function describeQuestions(questions: Record<string, FastQuestionSpecLike>): string {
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
 */
export function unfence(text: unknown): string {
  const trimmed = String(text ?? '').trim();
  const match = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return match === null ? trimmed : (match[1] as string).trim();
}

/**
 * Normalize one answer into `{type, choice, confidence, probabilities}`.
 */
export function normalizeAnswer(raw: unknown): NormalizedAnswer | undefined {
  if (raw === null || typeof raw !== 'object') return undefined;
  const record = raw as Record<string, unknown>;
  const confidenceRaw = Number(record.confidence);
  let confidence = Number.isFinite(confidenceRaw) ? Math.min(1, Math.max(0, confidenceRaw)) : undefined;
  const probabilities: Record<string, number> = {};
  if (record.probabilities !== null && typeof record.probabilities === 'object' && !Array.isArray(record.probabilities)) {
    let total = 0;
    for (const [criterion, value] of Object.entries(record.probabilities as Record<string, unknown>)) {
      const probability = Number(value);
      if (!Number.isFinite(probability) || probability < 0) continue;
      probabilities[criterion] = probability;
      total += probability;
    }
    if (total > 0 && total !== 1) {
      for (const key of Object.keys(probabilities)) probabilities[key] = (probabilities[key] as number) / total;
    }
  }
  let choice = typeof record.choice === 'string' && record.choice.length > 0 ? record.choice : undefined;
  let best = 0;
  if (choice === undefined) {
    for (const [criterion, probability] of Object.entries(probabilities)) {
      if (probability > best || choice === undefined) {
        choice = criterion;
        best = probability;
      }
    }
  } else if (probabilities[choice] !== undefined) {
    best = probabilities[choice] as number;
  }
  if (choice === undefined) return undefined;
  if (confidence === undefined) confidence = best > 0 ? best : 0.5;
  return { type: 'choice', choice, confidence, probabilities };
}

/**
 * Normalize a whole answers object against the questions asked.
 */
export function normalizeAnswers(raw: unknown, questions: Record<string, FastQuestionSpecLike>): Record<string, NormalizedAnswer> {
  const out: Record<string, NormalizedAnswer> = {};
  if (raw === null || typeof raw !== 'object') return out;
  const record = raw as Record<string, unknown>;
  for (const name of Object.keys(questions)) {
    const answer = normalizeAnswer(record[name]);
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
 */
export async function resolveSecret(
  config: FastTransportConfig | undefined | null,
  resolveCredential?: CredentialResolver,
): Promise<ResolvedSecret | undefined> {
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
 */
export async function authHeaders(
  config: FastTransportConfig | undefined | null,
  resolveCredential?: CredentialResolver,
): Promise<AuthHeadersResult> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  const secret = await resolveSecret(config, resolveCredential);
  let auth: AuthHeadersResult['auth'];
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
 */
export async function askFast(options: AskFastOptions): Promise<AskFastResult> {
  const config: FastTransportConfig = options.config ?? {};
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

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new FastJudgeError('fast judge answered non-JSON', response.status, text.slice(0, 300));
  }

  const rawAnswers = kind === 'systemone' ? (payload as { answers?: unknown } | null)?.answers : extractChatAnswers(payload);
  if (rawAnswers === null || typeof rawAnswers !== 'object') {
    throw new FastJudgeError('fast judge answered without an answers object', response.status, text.slice(0, 300));
  }
  return { answers: normalizeAnswers(rawAnswers, options.questions), model, latencyMs, status: response.status, auth };
}

/**
 * Pull the answers object out of an OpenAI-compatible response.
 */
export function extractChatAnswers(payload: unknown): unknown {
  const choices = (payload as { choices?: { message?: { content?: unknown } }[] } | null)?.choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content !== 'string') return undefined;
  const text = unfence(content);
  try {
    const parsed: unknown = JSON.parse(text);
    return (parsed as { answers?: unknown } | null)?.answers;
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return undefined;
    try {
      const parsed: unknown = JSON.parse(text.slice(start, end + 1));
      return (parsed as { answers?: unknown } | null)?.answers;
    } catch {
      return undefined;
    }
  }
}
