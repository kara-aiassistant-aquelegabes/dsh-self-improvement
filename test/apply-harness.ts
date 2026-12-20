import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import type { PluginContext } from '../dist/types.js';
import type { IncomingMessage, ServerResponse } from 'node:http';

export interface SteeredMessage {
  id?: string;
  role?: string;
  content: { type?: string; text: string }[];
  source: { kind: string; form?: string; summary?: string };
  [key: string]: unknown;
}

interface FakeTool {
  name: string;
  description: string;
  [key: string]: unknown;
}

interface RouteOptions {
  kind: 'exact' | 'prefix';
  path: string;
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>;
}

interface FakeSkill {
  name: string;
  [key: string]: unknown;
}

interface FakeSkillProvider {
  list(): Promise<FakeSkill[]>;
  get(): Promise<{ content: string }>;
}

interface SettingsEntry {
  ns: string;
  schema?: unknown;
  revision?: number;
  autoGenerate?: boolean;
  value?: Record<string, unknown>;
}

interface FakeSettings {
  describe(): SettingsEntry[];
  update?(ns: string, patch: Record<string, unknown>, revision: number): Promise<void>;
}

type Handler = (...args: unknown[]) => unknown;

interface FakeContext {
  logger: () => { info(): void; warn(): void; error(): void };
  get(key: string): unknown;
  settings: FakeSettings | undefined;
  on(name: string, fn: Handler): () => void;
  effect(fn: () => unknown): void;
  webServer: { register(options: RouteOptions): () => void };
  tools: { register(tool: FakeTool): () => void };
  skills: {
    registerProvider(
      create: (options: { signal: AbortSignal; invalidate(): void }) => FakeSkillProvider,
    ): () => void;
  };
}

interface FakeHarness {
  ctx: FakeContext;
  tools: Map<string, FakeTool>;
  effects: (() => unknown)[];
  route: () => RouteOptions;
  provider: () => FakeSkillProvider;
  emit: (name: string, ...args: unknown[]) => void;
}

/** A fake plugin context capturing handlers, tools, effects, route and skill provider. */
export function fakeContext(): FakeHarness {
  const handlers = new Map<string, Handler[]>();
  const tools = new Map<string, FakeTool>();
  const effects: (() => unknown)[] = [];
  let route: RouteOptions | undefined;
  let provider: FakeSkillProvider | undefined;
  const ctx: FakeContext = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    get: (key: string): unknown => {
      if (key === 'skills') return ctx.skills;
      if (key === 'settings') return ctx.settings;
      return undefined;
    },
    settings: undefined,
    on: (name: string, fn: Handler) => {
      const list = handlers.get(name) ?? [];
      list.push(fn);
      handlers.set(name, list);
      return () => {};
    },
    effect: (fn: () => unknown) => {
      effects.push(fn);
    },
    webServer: {
      register: (options: RouteOptions) => {
        route = options;
        return () => {};
      },
    },
    tools: {
      register: (tool: FakeTool) => {
        tools.set(tool.name, tool);
        return () => {};
      },
    },
    skills: {
      registerProvider: (
        create: (options: { signal: AbortSignal; invalidate(): void }) => FakeSkillProvider,
      ) => {
        provider = create({ signal: new AbortController().signal, invalidate() {} });
        return () => {};
      },
    },
  };
  // Dispatch one named event to every handler registered for it.
  const emit = (name: string, ...args: unknown[]): void => {
    for (const fn of handlers.get(name) ?? []) fn(...args);
  };
  return { ctx, tools, effects, route: () => route!, provider: () => provider!, emit };
}

/** Mount the plugin in a temporary data directory with a fake context. */
export function mount(overrides: Record<string, unknown> = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-'));
  const fake = fakeContext();
  resetLiveConfig();
  // The fake implements only the host surface apply reads here, so it cannot structurally satisfy PluginContext.
  apply(fake.ctx as unknown as PluginContext, {
    dataDir: dir,
    exposeSkill: true,
    capture: { enabled: true, nudge: true, maxPerTurn: 1, maxPerSession: 1, cooldownTurns: 1 },
    ruleset: { enabled: false },
    ...overrides,
  });
  return { dir, ...fake };
}
