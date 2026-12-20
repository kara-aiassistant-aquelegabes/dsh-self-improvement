import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openStore } from '../dist/store.js';
import { createJudge } from '../dist/judge/index.js';
import { defaultConfig, writeJudgeConfig } from '../dist/judge/settings.js';
import type { DefaultModelSelection } from '../dist/judge/index.js';
import type { JudgeEscalationConfig, JudgeModelConfig } from '../dist/judge/settings.js';
import type { JudgeLlmStreamRequest, LlmCallBase, ReasoningControls } from '../dist/judge/llm.js';
import type { ConfigShape } from '../dist/types.js';

interface ScreenAnswer {
  choice: string;
  confidence: number;
}
interface ScreenAnswers {
  durabilidade: ScreenAnswer;
  duplicata: ScreenAnswer;
  acionabilidade: ScreenAnswer;
  promocao: ScreenAnswer;
}
interface ScreenOptions {
  durability?: string;
  duplicate?: string;
  actionable?: string;
  promotion?: string;
  confidence?: number;
}
interface SetupOptions {
  fast?: boolean;
  models?: JudgeModelConfig[];
  markers?: string[];
  escalation?: Partial<JudgeEscalationConfig>;
  fastThrows?: boolean;
  fastAnswers?: ScreenAnswers;
  llmTexts?: string[];
  llmText?: string;
  llmFinishes?: string | string[];
  mode?: string;
  enabled?: boolean;
  minConfidenceToApply?: number;
  maxOutputTokens?: number;
  llm?: boolean;
  defaultModel?: DefaultModelSelection;
  scrub?: (text: string) => string;
}
interface FakeCalls {
  fast: number;
  llm: number;
  prepare: { maxTokens: number; configure: boolean }[];
  streams: JudgeLlmStreamRequest[];
}
interface JudgeLogLine {
  stage?: string;
  result?: string;
  finish?: string;
  attempts?: number;
  raw?: string;
  problem?: string;
  [key: string]: unknown;
}

/** A complete fast-judge answer set. */
export function screen({ durability = 'licao', duplicate = 'novo', actionable = 'especifica', promotion = 'depois', confidence = 0.9 }: ScreenOptions = {}): ScreenAnswers {
  return {
    durabilidade: { choice: durability, confidence },
    duplicata: { choice: duplicate, confidence },
    acionabilidade: { choice: actionable, confidence },
    promocao: { choice: promotion, confidence },
  };
}

export const PROMOTE_JSON = JSON.stringify({
  verdict: 'promote',
  confidence: 0.82,
  reason: 'Repeated and expensive, the rule is clear.',
  rule: 'Read the exit code before claiming a test passed.',
  target: 'agents-global',
});

/** Build a judge over a temporary store with fake fast and LLM transports, plus one seeded entry. */
export function setup(options: SetupOptions = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judge-engine-'));
  const store = openStore({ dir });
  store.ensure();

  const base = defaultConfig();
  writeJudgeConfig(dir, {
    ...base,
    fast: { ...base.fast, enabled: options.fast !== false, baseURL: 'https://fast.local/systemone' },
    models: options.models ?? [],
    privacy: { guard: true, markers: options.markers ?? [] },
    escalation: { ...base.escalation, ...(options.escalation ?? {}) },
  });

  const calls: FakeCalls = { fast: 0, llm: 0, prepare: [], streams: [] };
  // Answer fast-judge requests locally, counting calls and optionally failing.
  const fetchImpl = async () => {
    calls.fast += 1;
    if (options.fastThrows === true) throw new Error('endpoint down');
    return { ok: true, status: 200, text: async () => JSON.stringify({ answers: options.fastAnswers ?? screen() }) };
  };
  const llm = {
    listProviders: () => [{ id: 'p', name: 'Provider' }],
    listModels: async () => [{ provider: 'p', id: 'm', name: 'Model' }],
    prepareCall: async (config: LlmCallBase, _signal: AbortSignal, configure?: (controls: ReasoningControls) => ReasoningControls) => {
      calls.prepare.push({ maxTokens: config.maxTokens, configure: configure !== undefined });
      return { config: { ...config } };
    },
    async *stream(request: JudgeLlmStreamRequest) {
      calls.llm += 1;
      calls.streams.push(request);
      const text = Array.isArray(options.llmTexts) ? (options.llmTexts[calls.llm - 1] ?? options.llmTexts[0]) : (options.llmText ?? PROMOTE_JSON);
      const finishKind = Array.isArray(options.llmFinishes)
        ? (options.llmFinishes[calls.llm - 1] ?? options.llmFinishes[0])
        : (options.llmFinishes ?? 'stop');
      yield { type: 'text-delta', text };
      yield { type: 'finish', reason: { kind: finishKind } };
    },
  };

  const judge = createJudge({
    store,
    // Partial config on purpose: the judge reads only these fields.
    configOf: () => ({
      promotion: options.mode ? { mode: options.mode } : {},
      judge: {
        enabled: options.enabled !== false,
        maxEntriesPerRun: 5,
        minConfidenceToApply: options.minConfidenceToApply ?? 0.7,
        ...(options.maxOutputTokens !== undefined ? { maxOutputTokens: options.maxOutputTokens } : {}),
        timeoutMs: 5000,
        maxAgentsChars: 1000,
      },
    }) as unknown as ConfigShape,
    dshHome: dir,
    llmOf: () => (options.llm === false ? undefined : llm),
    defaultModelOf: () => options.defaultModel,
    // Fake fetch: only ok/status/text are exercised by the fast transport.
    fetchImpl: fetchImpl as unknown as typeof fetch,
    resolveCredential: async () => undefined,
    scrub: options.scrub,
    logger: { warn() {}, info() {} },
  });

  const entry = store.log({
    type: 'correction',
    summary: 'Claimed a pass while the command exited 1.',
    details: 'The runner printed FAILED and exited 1.',
    action: 'Read the exit code before claiming a pass.',
    pattern: 'verify-exit-code',
    priority: 'high',
  }).entry;

  return { dir, store, judge, calls, entry };
}
/** Read one stage's rows from the judge log file in the given directory. */
export function judgeLogLines(dir: string, stage = 'text'): JudgeLogLine[] {
  const file = path.join(dir, 'judge-log.jsonl');
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line): JudgeLogLine => JSON.parse(line) as JudgeLogLine)
    .filter((line) => line.stage === stage);
}
