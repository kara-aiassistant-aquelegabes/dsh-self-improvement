import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setPromotionMode } from '../lib/index.js';

function contextWith(settings) {
  return { get: (key) => (key === 'settings' ? settings : undefined) };
}

test('setPromotionMode writes the mode and keeps the rest of promotion', async () => {
  const calls = [];
  const settings = {
    describe: () => [
      {
        ns: 'self-improvement',
        value: { promotion: { autoApply: true, agentsFile: '/x/AGENTS.md' } },
        revision: 7,
      },
    ],
    update: async (ns, value, revision) => calls.push({ ns, value, revision }),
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
