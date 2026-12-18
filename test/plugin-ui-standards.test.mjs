import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { en, pt, es, zh, dictionaries, LOCALE_IDS, NS, PACKAGE_NAME } from '../client/src/data.js';
import { openPluginSettings } from '../client/src/open-plugin-settings.js';
import { filterOptions as filterSelectOptions } from '../client/src/searchable-select.js';
import { filterOptions as filterMultiOptions } from '../client/src/searchable-multi-select.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const clientSources = [
  'client/src/index.js',
  'client/src/data.js',
  'client/src/shared.js',
  'client/src/panel.js',
  'client/src/settings.js',
  'client/src/searchable-select.js',
  'client/src/searchable-multi-select.js',
  'client/src/open-plugin-settings.js',
  'client/src/locales/en.js',
  'client/src/locales/pt.js',
  'client/src/locales/es.js',
  'client/src/locales/zh.js',
];

function placeholders(text) {
  return [...String(text).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

test('locale dictionaries use the exact host ids and keep full parity', () => {
  assert.deepEqual(LOCALE_IDS, ['en', 'pt', 'es', 'zh']);
  assert.deepEqual(Object.keys(dictionaries), ['en', 'pt', 'es', 'zh']);

  const baseKeys = Object.keys(en).sort();
  for (const [id, dictionary] of [['pt', pt], ['es', es], ['zh', zh]]) {
    assert.deepEqual(Object.keys(dictionary).sort(), baseKeys, `${id} keys differ from en`);
    for (const key of baseKeys) {
      assert.equal(typeof dictionary[key], 'string', `${id}.${key} must be a string`);
      assert.notEqual(dictionary[key].trim(), '', `${id}.${key} must not be empty`);
      assert.deepEqual(placeholders(dictionary[key]), placeholders(en[key]), `${id}.${key} placeholders differ`);
    }
  }
  for (const dictionary of [en, pt, es, zh]) {
    assert.ok('languageFallback' in dictionary, 'languageFallback must exist');
    for (const key of ['tabGeneral', 'tabMemory', 'tabReview', 'tabRules', 'contentLanguage', 'judgeUseDefault']) {
      assert.ok(key in dictionary, `missing ${key}`);
    }
  }
});

test('locale metadata files cover en, pt, es and zh', () => {
  for (const id of ['en', 'pt', 'es', 'zh']) {
    const file = `locale/${id}.json`;
    const metadata = JSON.parse(read(file));
    assert.equal(typeof metadata.meta?.title, 'string', `${file} title`);
    assert.equal(typeof metadata.meta?.description, 'string', `${file} description`);
    assert.notEqual(metadata.meta.title.trim(), '', `${file} title must not be empty`);
    assert.notEqual(metadata.meta.description.trim(), '', `${file} description must not be empty`);
  }
  assert.equal(fs.existsSync(path.join(root, 'locale/pt-BR.json')), false, 'locale/pt-BR.json must be renamed to pt.json');
});

test('dictionaries register under en, pt, es and zh only', () => {
  const index = read('client/src/index.js');
  assert.match(index, /ctx\.locale\.register\(\s*NS,\s*\{\s*en,\s*pt,\s*es,\s*zh\s*\}\s*\)/);
  assert.equal(index.includes("'pt-BR':"), false);
  assert.equal(index.includes('ptBR'), false);
  assert.equal(index.includes("'zh-CN':"), false);
});

test('every literal t() key exists in all four dictionaries', () => {
  const keys = new Set();
  for (const file of ['client/src/index.js', 'client/src/panel.js', 'client/src/settings.js', 'client/src/shared.js']) {
    const source = read(file);
    for (const match of source.matchAll(/\bt\(\s*'([^']+)'/g)) keys.add(match[1]);
  }
  assert.ok(keys.size > 100, 'expected the UI to use many localized keys');
  for (const key of keys) {
    for (const [id, dictionary] of [['en', en], ['pt', pt], ['es', es], ['zh', zh]]) {
      assert.ok(key in dictionary, `t('${key}') missing from ${id}`);
    }
  }
  const dynamic = {
    type: ['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment', 'tool-error', 'promotion'],
    status: ['pending', 'approved', 'resolved', 'promoted', 'wont-fix', 'proposed', 'applied', 'rejected', 'verified'],
    memory: ['lesson', 'directive', 'failure', 'profile'],
    target: ['agents-global', 'agents-project', 'agents-scoped', 'skill'],
    verdict: ['helped', 'neutral', 'hurt'],
    judgement: ['promote', 'keep', 'deny', 'needs-evidence'],
    priority: ['low', 'medium', 'high', 'critical'],
  };
  for (const [prefix, values] of Object.entries(dynamic)) {
    for (const value of values) {
      for (const [id, dictionary] of [['en', en], ['pt', pt], ['es', es], ['zh', zh]]) {
        assert.ok(`${prefix}.${value}` in dictionary, `${prefix}.${value} missing from ${id}`);
      }
    }
  }
});

test('UI follows the host locale and removes the panel-local language override', () => {
  const panel = read('client/src/panel.js');
  const settings = read('client/src/settings.js');
  assert.equal(panel.includes('languageControl'), false);
  assert.equal(panel.includes('modeControl'), false);
  assert.equal(panel.includes('config?.language'), false);
  assert.equal(panel.includes('ptBR'), false);
  assert.equal(panel.includes('TYPE_LABEL_PT'), false);
  assert.equal(panel.includes('portuguese ?'), false);
  assert.equal(panel.includes('(not applied)'), false);
  assert.equal(panel.includes('A auditoria demorou'), false);
  assert.match(panel, /t\('judgeNotApplied'\)/);
  assert.match(panel, /t\('judgeSkipped'\)/);
  assert.match(panel, /t\('judgeError'/);
  assert.match(settings, /t\('contentLanguage'\)/);
  assert.match(settings, /t\('languageFallback'\)/);
  assert.match(settings, /t\('mode'\)/);
});

test('settings marker and gear shortcut follow the standards helper', () => {
  const panel = read('client/src/panel.js');
  const settings = read('client/src/settings.js');
  const index = read('client/src/index.js');

  assert.match(panel, /data-plugin-settings-shortcut/);
  assert.match(panel, /IconSettingsOutlineRegular/);
  assert.match(panel, /Tooltip/);
  assert.match(panel, /t\('pluginSettings'\)/);
  assert.match(panel, /setSettingsError\(t\('settingsUnavailable'\)\)/);
  assert.equal(panel.includes('data-self-improvement-settings'), false);
  assert.equal(panel.includes('openBundleSettings'), false);
  assert.match(panel, /'aria-label': t\('pluginSettings'\)/);
  assert.ok(panel.indexOf("t('refresh')") < panel.indexOf('data-plugin-settings-shortcut'), 'gear must be the last header control');

  assert.match(settings, /'data-plugin-settings': true/);
  assert.equal(settings.includes('data-self-improvement-settings'), false);

  assert.match(index, /openPluginSettings\(ctx, PACKAGE_NAME\)/);
  assert.match(index, /openSettings:/);
  assert.equal(index.includes('openBundleSettings'), false);
  assert.equal(index.includes('data-self-improvement-settings'), false);
  assert.equal(index.includes("querySelector('[data-self-improvement-settings]')"), false);
});

test('openPluginSettings navigates, scrolls to the marker and fails closed', async () => {
  let opened;
  const scrolled = [];
  const element = { scrollIntoView: (options) => scrolled.push(options) };
  const documentRef = { querySelector: (selector) => (selector === '[data-plugin-settings]' ? element : null) };
  const ctx = {
    get: (name) => (name === 'pluginNavigation' ? { openBundle: (name2) => ((opened = name2), true) } : undefined),
  };
  assert.equal(openPluginSettings(ctx, PACKAGE_NAME, { document: documentRef }), true);
  assert.equal(opened, PACKAGE_NAME);
  await new Promise((resolve) => setTimeout(resolve, 260));
  assert.equal(scrolled.length, 1);
  assert.equal(scrolled[0].block, 'start');

  assert.equal(openPluginSettings(null, PACKAGE_NAME), false);
  assert.equal(openPluginSettings({ get: () => undefined }, PACKAGE_NAME), false);
  assert.equal(openPluginSettings({ get: () => ({ openBundle: () => false }) }, PACKAGE_NAME), false);
  assert.equal(openPluginSettings({ get: () => { throw new Error('no service'); } }, PACKAGE_NAME), false);
});

test('settings page groups the cards into four SegmentedTabs tabs with tabpanels', () => {
  const settings = read('client/src/settings.js');
  assert.match(settings, /const \{ Button, Switch, Input, SegmentedTabs \} = ui/);
  assert.match(settings, /h\(SegmentedTabs,/);
  for (const key of ['tabGeneral', 'tabMemory', 'tabReview', 'tabRules']) {
    assert.match(settings, new RegExp(`t\\('${key}'\\)`));
  }
  assert.match(settings, /value: activeTab\.value/);
  assert.match(settings, /onChange: setTab/);
  assert.match(settings, /label: t\('settingsTabs'\)/);
  assert.match(settings, /role: 'tabpanel'/);
  assert.match(settings, /id: activeTab\.panelId/);
  assert.match(settings, /'aria-labelledby': activeTab\.id/);
  assert.match(settings, /panelId: 'self-improvement-settings-panel-general'/);
  assert.match(settings, /panelId: 'self-improvement-settings-panel-memory'/);
  assert.match(settings, /panelId: 'self-improvement-settings-panel-review'/);
  assert.match(settings, /panelId: 'self-improvement-settings-panel-rules'/);
  assert.match(settings, /const \[draft, setDraft\] = React\.useState\(undefined\)/);
  assert.match(settings, /const \[tab, setTab\] = React\.useState\('general'\)/);
  // The General tab keeps content language and decision mode; the mode and
  // language quick controls are no longer in the panel header.
  assert.match(settings, /selectField\(\s*t\('contentLanguage'\)/);
  assert.match(settings, /selectField\(\s*t\('mode'\)/);
  assert.match(settings, /setTop\('language', value\)/);
  assert.match(settings, /setSection\('promotion', \{ \.\.\.promotion, mode: value \}\)/);
  assert.match(settings, /fetch\(`\$\{BASE\}\/settings`/);
  assert.match(settings, /JSON\.stringify\(\{ config: patch \}\)/);
});

test('panel uses SegmentedTabs with a dynamic awaiting tab and tabpanels', () => {
  const panel = read('client/src/panel.js');
  assert.match(panel, /h\(SegmentedTabs,/);
  assert.match(panel, /label: t\('panelTabs'\)/);
  assert.match(panel, /onChange: switchTab/);
  assert.match(panel, /role: 'tabpanel'/);
  assert.match(panel, /id: activeTab\.panelId/);
  assert.match(panel, /'aria-labelledby': activeTab\.id/);
  assert.match(panel, /value: 'entries'/);
  assert.match(panel, /value: 'promotions'/);
  assert.match(panel, /value: 'awaiting'/);
  assert.match(panel, /!agentMode && awaitingCount > 0/);
  assert.match(panel, /panelId: 'self-improvement-panel-entries'/);
  assert.match(panel, /panelId: 'self-improvement-panel-promotions'/);
  assert.match(panel, /panelId: 'self-improvement-panel-awaiting'/);
});

test('all controls use native atoms or the local searchable components', () => {
  for (const file of clientSources) {
    const source = read(file);
    assert.doesNotMatch(source, /\bh\(\s*['"]button['"]/, `${file} renders a raw button`);
    assert.doesNotMatch(source, /\bh\(\s*['"]select['"]/, `${file} renders a raw select`);
    assert.doesNotMatch(source, /\bh\(\s*['"]input['"]/, `${file} renders a raw input`);
    assert.doesNotMatch(source, /type:\s*['"]checkbox['"]/, `${file} renders a raw checkbox`);
  }

  const panel = read('client/src/panel.js');
  const settings = read('client/src/settings.js');
  const select = read('client/src/searchable-select.js');
  const multiSelect = read('client/src/searchable-multi-select.js');

  assert.match(select, /createSearchableSelect/);
  assert.match(select, /data-searchable-select/);
  assert.match(select, /h\(\s*Button,/);
  assert.match(select, /h\(Menu,/);
  assert.match(multiSelect, /createSearchableMultiSelect/);
  assert.match(multiSelect, /data-searchable-multi-select/);
  assert.match(multiSelect, /h\(\s*Button,/);
  assert.match(multiSelect, /h\(Input,/);
  assert.match(multiSelect, /h\(Checkbox,/);

  // Panel selects: filters, page size, inline edits, review, judge protocol.
  assert.match(panel, /h\(SearchableSelect,/);
  assert.match(panel, /selectField\(\s*t\('type'\)/);
  assert.match(panel, /selectField\(\s*t\('memory'\)/);
  assert.match(panel, /selectField\(\s*t\('status'\)/);
  assert.match(panel, /selectField\(\s*t\('verdict'\)/);
  assert.match(panel, /selectField\(\s*t\('perPage'\)/);
  assert.match(panel, /selectField\(\s*t\('priority'\)/);
  assert.match(panel, /selectField\(\s*t\('reviewMode'\)/);
  assert.match(panel, /selectField\(\s*t\('judgeKind'\)/);

  // Boolean controls are Switches, including due-only and judge options.
  assert.match(panel, /h\(Switch,\s*\{\s*checked: filter\.due === true/);
  assert.match(panel, /label: t\('dueOnly'\)/);
  assert.match(panel, /label: t\('judgeUseDefault'\)/);
  assert.match(panel, /label: t\('judgeAuto'\)/);
  assert.match(panel, /label: t\('judgeFast'\)/);
  assert.match(settings, /h\(Switch,/);
  assert.match(settings, /switchRow\(t\('settingsRecall'\)/);

  // The judge model list is a searchable multi-select with the default switch.
  assert.match(panel, /h\(SearchableMultiSelect,/);
  assert.match(panel, /label: t\('judgeModelList'\)/);
  assert.match(panel, /toggleDefaultModel/);
  assert.match(panel, /judgeModelsSelected/);

  // Single-line inputs use native Input and textareas stay textareas.
  assert.match(panel, /h\(Input,/);
  assert.match(settings, /h\(Input,/);
  assert.match(panel, /h\('textarea'/);
  assert.match(read('client/src/shared.js'), /h\('textarea'/);
});

test('searchable filters match diacritic-insensitive substrings', () => {
  const options = [
    { value: 'correction', label: 'Correção' },
    { value: 'knowledge-gap', label: 'Knowledge gap' },
  ];
  assert.equal(filterSelectOptions(options, 'correcao').length, 1);
  assert.equal(filterSelectOptions(options, 'GAP').length, 1);
  assert.equal(filterSelectOptions(options, '').length, 2);
  assert.equal(filterMultiOptions(options, 'correção').length, 1);
  assert.equal(filterMultiOptions(options, 'zzz').length, 0);
});

test('generated client.js is current and exposes the standards markers', () => {
  const bundle = read('client.js');
  assert.match(bundle, /Generated from client\/src by `npm run build:client`/);
  assert.match(bundle, /@deepseek-ai\/dsh-client-ui-primitives\/client/);
  assert.match(bundle, /data-plugin-settings-shortcut/);
  assert.match(bundle, /data-plugin-settings/);
  assert.match(bundle, /IconSettingsOutlineRegular/);
  assert.equal(bundle.includes('data-self-improvement-settings'), false);
  assert.equal(bundle.includes('openBundleSettings'), false);
  assert.doesNotMatch(bundle, /\bh\("(?:button|select|input)"/);
  assert.doesNotMatch(bundle, /"pt-BR"\s*:/);
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.version, '0.8.1');
});
