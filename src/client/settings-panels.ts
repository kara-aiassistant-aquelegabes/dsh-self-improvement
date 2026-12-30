import type * as React from 'react';
import { styles } from './data.js';
import type { SelectOption, SettingsPanelsDeps, SettingsPanelsProps } from './types.js';

/** Render a searchable select field wired with the shared placeholder and search strings. */
function selectField(
  deps: SettingsPanelsDeps,
  label: string,
  value: string | undefined,
  options: SelectOption[],
  onChange: (value: string) => void,
): React.ReactElement {
  const { h, t, SearchableSelect } = deps;
  return h(SearchableSelect, {
    label,
    value,
    options,
    onChange,
    placeholder: t('selectPlaceholder'),
    searchLabel: t('searchOptions'),
    emptyMessage: t('noMatches'),
    clearLabel: t('clearSearch'),
  });
}

/** Render a labeled switch row with its label text beside the switch control. */
export function switchRow(deps: SettingsPanelsDeps, label: string, checked: boolean, onChange: (value: boolean) => void): React.ReactElement {
  const { h } = deps;
  const { Switch } = deps.ui;
  return h(
    'div',
    { style: styles.switchRow },
    h('span', { style: { fontSize: 12.5 } }, label),
    h(Switch, { checked: Boolean(checked), onChange, label }),
  );
}

/** Render a labeled number input that reports edits on change and commits on blur. */
export function numberRow(
  deps: SettingsPanelsDeps,
  label: string,
  value: number | undefined,
  min: number,
  max: number,
  onChange: (value: number) => void,
  onCommit: (value: number) => void,
  step = 1,
): React.ReactElement {
  const { h } = deps;
  const { Input } = deps.ui;
  return h(
    'label',
    { style: styles.field },
    h('span', { style: styles.label }, label),
    h(
      'div',
      { style: styles.numberField },
      h(Input, {
        type: 'number',
        min,
        max,
        step,
        value: value ?? '',
        onChange: (event) => onChange(Number(event.target.value)),
        onBlur: (event) => onCommit(Number(event.target.value)),
      }),
    ),
  );
}

/** Render a titled settings card containing the given child elements. */
export function card(deps: SettingsPanelsDeps, title: string, children: React.ReactNode[]): React.ReactElement {
  const { h } = deps;
  return h(
    'div',
    { style: { ...styles.detail, marginBottom: 12 } },
    h('h3', { style: { ...styles.judgeSubtitle, margin: '0 0 6px' } }, title),
    ...children,
  );
}

/** Render the general settings panel with language, promotion mode and store info cards. */
export function generalPanel(deps: SettingsPanelsDeps, props: SettingsPanelsProps): React.ReactElement {
  const { React, h, t } = deps;
  const { language, languageOptions, languageKnown, summary, promotion, setTop, setSection } = props;
  return h(
    React.Fragment,
    null,
    card(deps, t('settingsAssistant'), [
      selectField(deps, 
        t('contentLanguage'),
        language,
        languageOptions,
        (value) => setTop('language', value),
      ),
      h('p', { style: { ...styles.note, marginTop: 4 } }, t('contentLanguageHint')),
      languageKnown ? null : h('span', { style: styles.pill }, t('languageFallback')),
      h('div', { style: { height: 10 } }),
      selectField(deps, 
        t('mode'),
        promotion.mode ?? 'manual',
        [
          { value: 'agent', label: t('modeAgent') },
          { value: 'manual', label: t('modeManual') },
        ],
        (value) => setSection('promotion', { ...promotion, mode: value }),
      ),
    ]),
    card(deps, t('settingsInfo'), [
      h('p', { style: { ...styles.note, marginTop: 0 } }, `${t('settingsStore')}: ${summary?.stats?.dir ?? summary?.config?.dataDir ?? '—'}`),
      h('p', { style: styles.note }, `${t('settingsVersion')}: ${summary?.version ?? '—'}`),
      h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsProfile')),
    ]),
  );
}

/** Render the memory settings panel with recall, capture, scoped rules and consolidation cards. */
export function memoryPanel(deps: SettingsPanelsDeps, props: SettingsPanelsProps): React.ReactElement {
  const { React, h, t } = deps;
  const { recall, capture, scoped, consolidate, toggle, number } = props;
  return h(
    React.Fragment,
    null,
    card(deps, t('settingsMemory'), [
      switchRow(deps, t('settingsRecall'), recall.enabled !== false, (value) => toggle('recall', 'enabled', value)),
      numberRow(deps, 
        t('settingsRecallItems'),
        recall.maxItems ?? 2,
        1,
        5,
        (value) => number('recall', 'maxItems', value),
        (value) => number('recall', 'maxItems', value, true),
      ),
    ]),
    card(deps, t('settingsCapture'), [
      switchRow(deps, t('settingsCaptureEnabled'), capture.enabled !== false, (value) => toggle('capture', 'enabled', value)),
      switchRow(deps, t('settingsCaptureNudge'), capture.nudge !== false, (value) => toggle('capture', 'nudge', value)),
      switchRow(deps, t('settingsSkipInstructions'), capture.skipAgentInstructions !== false, (value) =>
        toggle('capture', 'skipAgentInstructions', value),
      ),
      numberRow(deps, 
        t('settingsRepeat'),
        capture.repeatThreshold ?? 2,
        2,
        10,
        (value) => number('capture', 'repeatThreshold', value),
        (value) => number('capture', 'repeatThreshold', value, true),
      ),
    ]),
    card(deps, t('settingsScoped'), [
      switchRow(deps, t('settingsScopedEnabled'), scoped.enabled !== false, (value) => toggle('scoped', 'enabled', value)),
      numberRow(deps, 
        t('settingsScopedRules'),
        scoped.maxRules ?? 3,
        1,
        5,
        (value) => number('scoped', 'maxRules', value),
        (value) => number('scoped', 'maxRules', value, true),
      ),
      numberRow(deps, 
        t('settingsScopedChars'),
        scoped.maxChars ?? 1200,
        200,
        3000,
        (value) => number('scoped', 'maxChars', value),
        (value) => number('scoped', 'maxChars', value, true),
      ),
    ]),
    card(deps, t('settingsConsolidate'), [
      numberRow(deps, 
        t('settingsThreshold'),
        consolidate.threshold ?? 0.55,
        0.3,
        0.95,
        (value) => number('consolidate', 'threshold', value),
        (value) => number('consolidate', 'threshold', value, true),
        0.05,
      ),
      numberRow(deps, 
        t('settingsClusters'),
        consolidate.maxClusters ?? 20,
        1,
        50,
        (value) => number('consolidate', 'maxClusters', value),
        (value) => number('consolidate', 'maxClusters', value, true),
      ),
    ]),
  );
}

/** Render the review settings panel with review, promotion and judge settings cards. */
export function reviewPanelContent(deps: SettingsPanelsDeps, props: SettingsPanelsProps): React.ReactElement {
  const { React, h, t } = deps;
  const { review, promotion, autoResolve, judge, toggle, number } = props;
  return h(
    React.Fragment,
    null,
    card(deps, t('settingsReview'), [
      switchRow(deps, t('settingsReview'), review.enabled !== false, (value) => toggle('review', 'enabled', value)),
      switchRow(deps, t('settingsReviewAuto'), review.autoApply !== false, (value) => toggle('review', 'autoApply', value)),
      switchRow(deps, t('settingsReviewDue'), review.notifyDue !== false, (value) => toggle('review', 'notifyDue', value)),
      numberRow(deps, 
        t('settingsReviewBatch'),
        review.maxPerRun ?? 5,
        1,
        20,
        (value) => number('review', 'maxPerRun', value),
        (value) => number('review', 'maxPerRun', value, true),
      ),
    ]),
    card(deps, t('settingsPromotion'), [
      switchRow(deps, t('settingsAutoApply'), promotion.autoApply === true, (value) => toggle('promotion', 'autoApply', value)),
      switchRow(deps, t('settingsAutoResolve'), autoResolve.enabled === true, (value) => toggle('autoResolve', 'enabled', value)),
    ]),
    card(deps, t('settingsJudge'), [
      switchRow(deps, t('settingsJudgeEnabled'), judge.enabled !== false, (value) => toggle('judge', 'enabled', value)),
      numberRow(deps, 
        t('settingsJudgeBatch'),
        judge.maxEntriesPerRun ?? 5,
        1,
        20,
        (value) => number('judge', 'maxEntriesPerRun', value),
        (value) => number('judge', 'maxEntriesPerRun', value, true),
      ),
    ]),
  );
}

/** Render the ruleset settings panel with its enable, auto-export and reminder switches. */
export function rulesPanel(deps: SettingsPanelsDeps, props: SettingsPanelsProps): React.ReactElement {
  const { t } = deps;
  const { ruleset, toggle } = props;
  return card(deps, t('settingsRuleset'), [
    switchRow(deps, t('settingsRulesetEnabled'), ruleset.enabled !== false, (value) => toggle('ruleset', 'enabled', value)),
    switchRow(deps, t('settingsRulesetAutoExport'), ruleset.autoExport !== false, (value) => toggle('ruleset', 'autoExport', value)),
    switchRow(deps, t('settingsRulesetOnlyChecked'), ruleset.exportOnlyChecked !== false, (value) =>
      toggle('ruleset', 'exportOnlyChecked', value),
    ),
    switchRow(deps, t('settingsRulesetRemind'), ruleset.remindAfterChange !== false, (value) =>
      toggle('ruleset', 'remindAfterChange', value),
    ),
  ]);
}
