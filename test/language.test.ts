import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { DEFAULT_LANGUAGE, languageDirective, languageName, languageOf } from '../dist/language.js';
import { Config } from '../dist/config.js';
import { openStore } from '../dist/store.js';
import { registerTools } from '../dist/tools.js';
import { createSkillProvider } from '../dist/provider.js';
import { plain } from '../dist/live.js';
import type { ConfigShape, PluginContext } from '../dist/types.js';

interface FakeTool {
  name: string;
  description: string;
  execute(input: Record<string, unknown>, exec: unknown): Promise<unknown>;
}

/** The unwrapped value `plain` returns for a parsed configuration. */
interface PlainLanguageConfig {
  language: string;
}

/** A store in a throwaway directory with the mounted tools. */
function setup(config: Partial<ConfigShape> = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'language-'));
  const store = openStore({ dir });
  store.ensure();
  let current: Partial<ConfigShape> = config;
  const tools = new Map<string, FakeTool>();
  // Fake host boundary: the registry only records tools by name.
  const ctx = { tools: { register: (tool: FakeTool) => tools.set(tool.name, tool) } } as unknown as PluginContext;
  const handle = registerTools(ctx, { configOf: () => current as unknown as ConfigShape, store, dshHome: dir, note: () => {} });
  return {
    dir,
    tools,
    sync: handle.sync,
    setConfig: (next: Partial<ConfigShape>) => {
      current = next;
    },
  };
}

test('English is the default, and an empty setting falls back to it', () => {
  assert.equal(plain<PlainLanguageConfig>(Config({})).language, DEFAULT_LANGUAGE);
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.equal(languageOf(undefined), 'en');
  assert.equal(languageOf('   '), 'en');
  assert.equal(languageOf('pt-BR'), 'pt-BR');
});

test('the language field is volatile, which is what puts it in the Plugins form', () => {
  assert.equal(Config.dict!.language!.meta?.volatile, true);
  assert.equal(typeof Config({}).language.get, 'function', 'a volatile field parses to a live reference');
  assert.equal(Config({}).language.get(), 'en');
});

test('a known code becomes a name, an unknown one is used as written', () => {
  assert.equal(languageName('en'), 'English');
  assert.equal(languageName('pt-BR'), 'Brazilian Portuguese');
  assert.equal(languageName('Japanese'), 'Japanese');
  assert.equal(languageName('tlh'), 'tlh');
});

test('the directive names the language and keeps the slugs in English', () => {
  const english = languageDirective('en');
  assert.match(english, /in English\./);
  assert.match(english, /summary, details, action, resolution/);
  assert.match(english, /ASCII English/);
  assert.match(languageDirective('pt-BR'), /in Brazilian Portuguese\./);
});

test('the tools that write prose carry the directive', () => {
  const { tools } = setup();
  for (const name of ['learning_log', 'learning_update', 'learning_promote']) {
    assert.match(tools.get(name)!.description, /in English\./, `${name} must carry the language instruction`);
  }
  assert.doesNotMatch(tools.get('learning_search')!.description, /in English\./, 'a read-only tool does not need it');
});

test('changing the language re-registers the tools with the new instruction', () => {
  const { tools, sync, setConfig } = setup({ language: 'en' });
  assert.match(tools.get('learning_log')!.description, /in English\./);
  setConfig({ language: 'pt-BR' });
  sync();
  assert.match(tools.get('learning_log')!.description, /in Brazilian Portuguese\./);
  assert.doesNotMatch(tools.get('learning_log')!.description, /in English\./);
});

test('sync does nothing while the language is unchanged', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'language-'));
  const store = openStore({ dir });
  const registered: string[] = [];
  // Fake host boundary: the registry only records tool names.
  const ctx = { tools: { register: (tool: FakeTool) => (registered.push(tool.name), () => {}) } } as unknown as PluginContext;
  const { sync } = registerTools(ctx, { configOf: () => ({ language: 'en' }) as unknown as ConfigShape, store, dshHome: dir, note: () => {} });
  assert.equal(registered.length, 6);
  sync();
  sync();
  assert.equal(registered.length, 6, 'an unchanged setting must not churn the registry');
});

test('dispose unregisters what this mount registered', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'language-'));
  const store = openStore({ dir });
  const live = new Set<string>();
  // Fake host boundary: the registry only tracks live tool names.
  const ctx = {
    tools: {
      register: (tool: FakeTool) => {
        live.add(tool.name);
        return () => live.delete(tool.name);
      },
    },
  } as unknown as PluginContext;
  const handle = registerTools(ctx, { configOf: () => ({ language: 'en' }) as unknown as ConfigShape, store, dshHome: dir, note: () => {} });
  assert.equal(live.size, 6);
  handle.dispose();
  assert.equal(live.size, 0, 'a patch reload must not leave the old registrations behind');
});

test('the skill body carries the configured language', async () => {
  const file = new URL('../skill/SKILL.md', import.meta.url).pathname;
  const english = createSkillProvider({ file, languageOf: () => 'en' });
  const englishBody = ((await english.get()) as { content: string }).content;
  assert.match(englishBody, /## Language/);
  assert.match(englishBody, /in English\./);
  const portuguese = createSkillProvider({ file, languageOf: () => 'pt-BR' });
  assert.match(((await portuguese.get()) as { content: string }).content, /in Brazilian Portuguese\./);
  const bare = createSkillProvider({ file });
  assert.doesNotMatch(((await bare.get()) as { content: string }).content, /in English\./, 'no setting means no appended instruction');
});
