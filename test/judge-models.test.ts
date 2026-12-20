import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listJudgeModels } from '../dist/judge/models.js';
import type { JudgeCatalogService, JudgeModelInfo, JudgeProviderInfo } from '../dist/judge/models.js';

/** Host-shaped catalogue whose methods read instance state through `this`. */
class ClassCatalogue implements JudgeCatalogService {
  private readonly registrations = new Map<string, JudgeModelInfo[]>([
    ['deepseek', [{ id: 'deepseek-chat', name: 'DeepSeek Chat' }]],
  ]);

  /** Return the models registered for one provider route, failing when absent. */
  private registration(provider: string): JudgeModelInfo[] {
    const models = this.registrations.get(provider);
    if (models === undefined) throw new Error(`no adapter registered for provider "${provider}"`);
    return models;
  }

  /** Report the one provider this fake catalogue serves. */
  listProviders(): JudgeProviderInfo[] {
    return [{ id: 'deepseek', name: 'DeepSeek API' }];
  }

  /** Answer the provider catalogue through the instance registry. */
  async listModels(provider: string): Promise<JudgeModelInfo[]> {
    return this.registration(provider).map((model) => ({ ...model }));
  }
}

test('listJudgeModels keeps the receiver when calling a class-based catalogue', async () => {
  const providers = await listJudgeModels(new ClassCatalogue());
  assert.deepEqual(providers, [
    {
      id: 'deepseek',
      name: 'DeepSeek API',
      models: [{ id: 'deepseek-chat', name: 'DeepSeek Chat' }],
    },
  ]);
  assert.equal(providers[0]!.problem, undefined);
});

test('listJudgeModels reports a provider catalogue failure as that provider problem', async () => {
  const providers = await listJudgeModels({
    listProviders: () => [{ id: 'p', name: 'Provider' }],
    listModels: async () => {
      throw new Error('catalogue unavailable');
    },
  });
  assert.deepEqual(providers, [{ id: 'p', name: 'Provider', models: [], problem: 'catalogue unavailable' }]);
});

test('listJudgeModels reports the missing listModels method per provider', async () => {
  const providers = await listJudgeModels({
    listProviders: () => [{ id: 'p', name: 'Provider' }],
  });
  assert.equal(providers.length, 1);
  assert.deepEqual(providers[0]!.models, []);
  assert.equal(providers[0]!.problem, 'llm.listModels is not available');
});
