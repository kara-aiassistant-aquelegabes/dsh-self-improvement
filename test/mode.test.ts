import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setConfig, setPromotionMode } from '../dist/index.js';
import type { PluginContext } from '../dist/types.js';

interface SettingsCall {
  ns: string;
  value: unknown;
  revision: number;
}

interface FakeSettings {
  describe(): { ns: string; value: Record<string, unknown>; revision: number }[];
  update(ns: string, value: unknown, revision: number): Promise<unknown>;
}

/** A plugin context whose settings service is the given fake, if any. */
function contextWith(settings: FakeSettings | undefined): PluginContext {
  return { get: (key: string) => (key === 'settings' ? settings : undefined) };
}

test('setPromotionMode writes the mode and keeps the rest of promotion', async () => {
  const calls: SettingsCall[] = [];
  const settings = {
    describe: () => [
      {
        ns: 'self-improvement',
        value: { promotion: { autoApply: true, agentsFile: '/x/AGENTS.md' } },
        revision: 7,
      },
    ],
    update: async (ns: string, value: unknown, revision: number) => calls.push({ ns, value, revision }),
  };
  const mode = await setPromotionMode(contextWith(settings), 'agent');
  assert.equal(mode, 'agent');
  assert.deepEqual(calls, [
    {
      ns: 'self-improvement',
      value: { promotion: { autoApply: true, agentsFile: '/x/AGENTS.md', mode: 'agent' } },
      revision: 7,
    },
  ]);
});

test('setPromotionMode validates the value and reports missing settings', async () => {
  await assert.rejects(() => setPromotionMode(contextWith(undefined), 'whatever'), /agent or manual/);
  await assert.rejects(() => setPromotionMode(contextWith(undefined), 'agent'), /settings service/);
});


test('setConfig merges a nested patch and preserves the other fields', async () => {
  const calls: SettingsCall[] = [];
  const settings = {
    describe: () => [
      {
        ns: 'self-improvement',
        value: {
          language: 'pt-BR',
          promotion: { mode: 'agent', autoApply: true },
          recall: { enabled: true, maxItems: 2 },
          review: { enabled: true, maxPerRun: 5 },
        },
        revision: 3,
      },
    ],
    update: async (ns: string, value: unknown, revision: number) => calls.push({ ns, value, revision }),
  };
  await setConfig(contextWith(settings), { recall: { enabled: false }, promotion: { autoApply: false } });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], {
    ns: 'self-improvement',
    value: {
      language: 'pt-BR',
      promotion: { mode: 'agent', autoApply: false },
      recall: { enabled: false, maxItems: 2 },
      review: { enabled: true, maxPerRun: 5 },
    },
    revision: 3,
  });
});
