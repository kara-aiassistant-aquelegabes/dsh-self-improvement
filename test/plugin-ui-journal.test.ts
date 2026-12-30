import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadClient, PRIMITIVE_NAMES } from './client-harness.ts';
import { en } from '../src/client/locales-en.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Read one repository file as UTF-8 text. */
const read = (file: string): string => fs.readFileSync(path.join(root, file), 'utf8');

test('the Journal panel tab is read-only, paginated and expands categories and indicators', () => {
  const panel = read('src/client/panel.ts');
  const pane = read('src/client/panel-journal.ts');
  assert.match(panel, /createJournalPane/);
  assert.match(panel, /activeTab\.value === 'journal'/);
  assert.match(panel, /h\(JournalPane, \{ t, narrow, refreshSeconds, refreshKey: journalRefresh \}\)/);
  assert.match(pane, /fetch\(`\$\{BASE\}\/journal\?/);
  assert.equal(pane.includes("method: 'POST'"), false);
  assert.match(pane, /aria-expanded/);
  assert.match(pane, /row\.categories\.flatMap/);
  assert.match(pane, /category\.paragraphs\.map/);
  assert.match(pane, /category\.indicators\.map/);
  assert.match(pane, /journalStatusConsolidated/);
  assert.match(pane, /journalStatusSkipped/);
  assert.match(pane, /pagination\(sharedDeps/);
  assert.match(pane, /clampPage/);
  assert.match(String(en.journalEmpty), /idle/);
});

test('the Journal settings tab edits scalars and the category editor', () => {
  const settings = read('src/client/settings.ts');
  const tab = read('src/client/settings-journal.ts');
  assert.match(settings, /createJournalSettings/);
  assert.match(settings, /value: 'journal'/);
  assert.match(settings, /panelId: 'self-improvement-settings-panel-journal'/);
  assert.match(settings, /h\(JournalSettingsPanel, \{ \.\.\.panelsProps, t \}\)/);
  assert.match(tab, /switchRow\(settingsDeps, t\('settingsJournalEnabled'\)/);
  assert.match(tab, /numberRow\(/);
  assert.match(tab, /t\('journalAddCategory'\)/);
  assert.match(tab, /t\('journalAddSuggestions'\)/);
  assert.match(tab, /t\('journalRemoveCategory'\)/);
  assert.match(tab, /t\('journalAddIndicator'\)/);
  assert.match(tab, /fetch\(`\$\{BASE\}\/journal\/config`, \{/);
  assert.match(tab, /body: JSON\.stringify\(body\)/);
  assert.match(tab, /saveCategories\(\{ categories \}/);
  assert.match(tab, /saveCategories\(\{ reset: true \}/);
  assert.match(tab, /categories\.length <= 1/);
  assert.match(tab, /category\.indicators\.length <= 1/);
});

test('journal settings fields map into the schema and the settings tabs', () => {
  const client = loadClient({
    primitiveNames: [
      ...PRIMITIVE_NAMES,
      'Tooltip',
      'IconRefreshOutlineRegular',
      'IconSettingsOutlineRegular',
      'IconClockOutlineRegular',
    ],
  });
  const helpers = client.module.helpers as {
    FIELDS?: { key: string; path: string[]; category?: string; tab?: string }[];
    TABS?: { value: string }[];
  };
  const fields = (helpers.FIELDS ?? []).filter((field) => field.path[0] === 'journal');
  assert.deepEqual(
    fields.map((field) => field.path.slice(1).join('.')).sort(),
    ['consolidateEvery', 'enabled', 'idleMinutes', 'maxParagraphs'],
  );
  assert.ok(fields.every((field) => field.category === 'journal' || field.tab === 'journal'));
  assert.ok((helpers.TABS ?? []).some((tab) => tab.value === 'journal'));
});

test('the built client bundle carries the Journal UI and configuration copy', () => {
  const bundle = read('dist/client.js');
  for (const marker of ['journalEmpty', 'journalCategoriesSaved', 'journalAddCategory', '/journal/config', 'tabJournal']) {
    assert.ok(bundle.includes(marker), `bundle is missing ${marker}`);
  }
  for (const marker of ['journalTruncated', 'journalConsolidatedRun', 'journalSkippedPrivate', 'journalAddSuggestions']) {
    assert.ok(bundle.includes(marker), `bundle is missing ${marker}`);
  }
  assert.doesNotMatch(bundle, /\bh\("(?:button|select|input)"/);
});
