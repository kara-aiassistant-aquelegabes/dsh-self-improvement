import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { openStore } from '../dist/store.js';
import type { PluginContext } from '../dist/types.js';
import type { StartActivationRequest, SubagentActivationLike, SubagentResultLike } from '../dist/investigate.js';

export const CWD = '/app/data/demo';

export interface SteeredMessage {
  content: { type?: string; text: string }[];
  [key: string]: unknown;
}

interface FakeTool {
  name: string;
  [key: string]: unknown;
}

type Handler = (...args: unknown[]) => unknown;
export type EmitFn = (name: string, ...args: unknown[]) => void;

interface JudgeVerdictLike {
  verdict?: string;
  confidence?: number;
  reason?: string;
  question?: string;
  [key: string]: unknown;
}

interface FakeLlm {
  listProviders(): { id: string; name: string }[];
  listModels(): Promise<{ provider: string; id: string; name: string }[]>;
  prepareCall(config: Record<string, unknown>): Promise<{ config: Record<string, unknown> }>;
  stream(): AsyncGenerator<unknown>;
}

export interface FakeSubagents {
  specs: StartActivationRequest[];
  disposed: string[];
  startActivation(spec: StartActivationRequest): Promise<SubagentActivationLike>;
}

interface FakeServices {
  subagents: FakeSubagents | undefined;
  agents: { get(id: string): unknown } | undefined;
  llm: FakeLlm | undefined;
}

interface FakeContext {
  logger: () => { info(): void; warn(): void; error(): void };
  get(key: string): unknown;
  on(name: string, fn: Handler): () => void;
  effect(): void;
  webServer: { register(): () => void };
  tools: { register(tool: FakeTool): () => void };
}

interface FakeHarness {
  ctx: FakeContext;
  tools: Map<string, FakeTool>;
  services: FakeServices;
  emit: EmitFn;
}

/** A context with the services `apply` reads, including the optional ones. */
function fakeContext(): FakeHarness {
  const handlers = new Map<string, Handler[]>();
  const tools = new Map<string, FakeTool>();
  const services: FakeServices = { subagents: undefined, agents: undefined, llm: undefined };
  const ctx: FakeContext = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: (key: string): unknown => {
      if (key === 'subagents' || key === 'agents' || key === 'llm') return services[key];
      if (key === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'p', model: 'm' }) };
      if (key === 'credentials') return { resolve: async () => undefined };
      return undefined;
    },
    on: (name: string, fn: Handler) => {
      const list = handlers.get(name) ?? [];
      list.push(fn);
      handlers.set(name, list);
      return () => {};
    },
    effect: () => {},
    webServer: { register: () => () => {} },
    tools: {
      register: (tool: FakeTool) => {
        tools.set(tool.name, tool);
        return () => {};
      },
    },
  };
  // Dispatch one named session event to every handler registered for it.
  const emit: EmitFn = (name: string, ...args: unknown[]): void => {
    for (const fn of handlers.get(name) ?? []) fn(...args);
  };
  return { ctx, tools, services, emit };
}

/** The judge's model service, answering one investigation verdict. */
function fakeLlm(verdict: JudgeVerdictLike): FakeLlm {
  return {
    listProviders: () => [{ id: 'p', name: 'Provider' }],
    listModels: async () => [{ provider: 'p', id: 'm', name: 'Model' }],
    prepareCall: async (config: Record<string, unknown>) => ({ config: { ...config } }),
    async *stream() {
      yield { type: 'text-delta', text: JSON.stringify(verdict) };
      yield { type: 'finish', reason: { kind: 'stop' } };
    },
  };
}

export const finding = {
  cause: 'The workspace package is not built, so the binary is missing.',
  evidence: ['package.json declares a build script', 'dist/ does not exist'],
  fix: 'Run npm run build before the test command.',
  needs_user: false,
  question: '',
};

interface FakeSubagentsOptions {
  result?: Promise<SubagentResultLike>;
  childId?: string;
}

/**
 * A delegation service that records every activation and answers one finding.
 */
export function fakeSubagents(options: FakeSubagentsOptions = {}): FakeSubagents {
  const specs: StartActivationRequest[] = [];
  const disposed: string[] = [];
  return {
    specs,
    disposed,
    startActivation: async (spec: StartActivationRequest): Promise<SubagentActivationLike> => {
      const activation: SubagentActivationLike & { name: string } = {
        childId: options.childId ?? `child-${specs.length + 1}`,
        name: `agent-${specs.length + 1}`,
        result: options.result ?? Promise.resolve({ output: [{ type: 'text', text: JSON.stringify(finding) }], stopReason: 'completed' }),
        dispose: async () => {
          disposed.push(activation.childId!);
        },
      };
      specs.push(spec);
      return activation;
    },
  };
}

interface MountOptions {
  sessionId?: string;
  verdict?: JudgeVerdictLike;
  subagents?: FakeSubagents;
  captureEnabled?: boolean;
  repeatThreshold?: number;
  ignoreTools?: string[];
  threshold?: number;
  maxPerSession?: number;
  timeoutMs?: number;
  judgeEnabled?: boolean;
}

/** Mount the plugin against a fake context in a temporary home, with investigation services wired. */
export function mount(options: MountOptions = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'investigate-mount-'));
  const fake = fakeContext();
  const sessionId = options.sessionId ?? 's1';
  const parent = { session: { id: sessionId }, steer() {} };
  fake.services.llm = fakeLlm(options.verdict ?? { verdict: 'fix_now', confidence: 0.9, reason: 'the evidence names the cause' });
  fake.services.subagents = options.subagents;
  fake.services.agents = { get: (id: string) => (id === sessionId ? parent : undefined) };
  resetLiveConfig();
  // `apply` resolves the DSH home at mount. Point it at the temporary directory
  // so this suite can never read or write the developer's real one.
  process.env.DSH_HOME = dir;
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(fake.ctx as unknown as PluginContext, {
    dataDir: dir,
    exposeSkill: false,
    ruleset: { enabled: false },
    review: { notifyDue: false },
    capture: {
      enabled: options.captureEnabled !== false,
      nudge: true,
      maxPerTurn: 1,
      maxPerSession: 5,
      cooldownTurns: 0,
      repeatThreshold: options.repeatThreshold ?? 2,
      ignoreTools: options.ignoreTools ?? [],
    },
    investigate: {
      enabled: true,
      threshold: options.threshold ?? 3,
      maxPerSession: options.maxPerSession ?? 2,
      timeoutMs: options.timeoutMs ?? 60_000,
      provider: '',
      model: '',
    },
    judge: {
      enabled: options.judgeEnabled !== false,
      maxEntriesPerRun: 5,
      minConfidenceToApply: 0.7,
      maxOutputTokens: 400,
      timeoutMs: 5000,
      maxAgentsChars: 200,
    },
  });
  return { dir, parent, sessionId, store: openStore({ dir }), ...fake };
}

/** One failed tool call, the way the session log carries it. */
export function fail(
  emit: EmitFn,
  sessionId: string,
  { callId, name = 'bash', text = 'command not found: pnpm' }: { callId: string; name?: string; text?: string },
): void {
  const session = { id: sessionId, header: { cwd: CWD } };
  emit('session/event', session, { type: 'tool/call', data: { callId, name, arguments: '{"command":"pnpm test"}' } });
  emit('session/event', session, {
    type: 'tool/result',
    data: { message: { callId, isError: true, content: [{ type: 'text', text }] } },
  });
}

/** Poll a predicate until it holds or the timeout passes, reporting which happened. */
export async function waitFor(predicate: () => boolean, timeoutMs = 3000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return false;
}
