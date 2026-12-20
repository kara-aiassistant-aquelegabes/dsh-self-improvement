import type * as React from 'react';
import { BASE, styles } from './data.js';
import { errorMessage } from './shared.js';
import type {
  SelectOption,
  SettingsConfig,
  SettingsDeps,
  SettingsProps,
  SettingsSavePayload,
  SettingsSectionName,
  SettingsSummary,
} from './types.js';

/**
 * The plugin settings page in the Plugins panel.
 *
 * It reads the resolved configuration from `/summary` and writes a partial
 * patch to `/settings`; the host merges it into the profile patch and the
 * schema validates it. The markdown store is never touched here.
 *
 * The page has four tabs (General, Memory, Review, Rules) built with the
 * native SegmentedTabs atom. Draft state lives in this parent component, so
 * changing tabs never discards an unsaved edit.
 */
export function createSettings({ React, h, ui, SearchableSelect }: SettingsDeps): (
  props: SettingsProps,
) => React.ReactElement {
  const { Button, Switch, Input, SegmentedTabs } = ui;

  function PluginSettings({ t }: SettingsProps): React.ReactElement {
    const [summary, setSummary] = React.useState<SettingsSummary | undefined>(undefined);
    const [draft, setDraft] = React.useState<SettingsConfig | undefined>(undefined);
    const [loading, setLoading] = React.useState(true);
    const [saved, setSaved] = React.useState(false);
    const [error, setError] = React.useState<string | undefined>(undefined);
    const [tab, setTab] = React.useState('general');

    const language = draft?.language ?? summary?.config?.language ?? 'en';

    const load = React.useCallback(async () => {
      setError(undefined);
      setLoading(true);
      try {
        const response = await fetch(`${BASE}/summary`, { headers: { accept: 'application/json' } });
        if (!response.ok) throw new Error(t('httpError', { status: String(response.status) }));
        const data = (await response.json()) as SettingsSummary;
        setSummary(data);
        setDraft(data.config);
      } catch (failure) {
        setError(errorMessage(failure));
      } finally {
        setLoading(false);
      }
    }, []);

    React.useEffect(() => {
      load();
    }, [load]);

    async function persist(patch: Record<string, unknown>): Promise<void> {
      setSaved(false);
      setError(undefined);
      try {
        const response = await fetch(`${BASE}/settings`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ config: patch }),
        });
        const payload = (await response.json().catch(() => null)) as SettingsSavePayload | null;
        if (!response.ok) throw new Error(payload?.error?.message ?? t('httpError', { status: String(response.status) }));
        if (payload?.config) setDraft((current) => ({ ...current, ...payload.config }));
        setSaved(true);
      } catch (failure) {
        setError(errorMessage(failure));
      }
    }

    function setTop(key: string, value: unknown): void {
      setDraft((current) => ({ ...current, [key]: value }));
      persist({ [key]: value });
    }

    function setSection(key: string, value: unknown): void {
      setDraft((current) => ({ ...current, [key]: value }));
      persist({ [key]: value });
    }

    function section<Key extends SettingsSectionName>(key: Key): NonNullable<SettingsConfig[Key]> {
      const value: unknown = draft?.[key];
      if (value !== null && typeof value === 'object') {
        return value as NonNullable<SettingsConfig[Key]>;
      }
      return {} as NonNullable<SettingsConfig[Key]>;
    }

    function toggle(key: SettingsSectionName, field: string, value: boolean): void {
      setSection(key, { ...section(key), [field]: value });
    }

    function number(key: SettingsSectionName, field: string, value: number, commit = false): void {
      const next = { ...section(key), [field]: value };
      setDraft((current) => ({ ...current, [key]: next }));
      if (commit) persist({ [key]: next });
    }

    function selectField(
      label: string,
      value: string | undefined,
      options: SelectOption[],
      onChange: (value: string) => void,
    ): React.ReactElement {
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

    const switchRow = (label: string, checked: boolean, onChange: (value: boolean) => void): React.ReactElement =>
      h(
        'div',
        { style: styles.switchRow },
        h('span', { style: { fontSize: 12.5 } }, label),
        h(Switch, { checked: Boolean(checked), onChange, label }),
      );

    const numberRow = (
      label: string,
      value: number | undefined,
      min: number,
      max: number,
      onChange: (value: number) => void,
      onCommit: (value: number) => void,
      step = 1,
    ): React.ReactElement =>
      h(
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

    const card = (title: string, children: React.ReactNode[]): React.ReactElement =>
      h(
        'div',
        { style: { ...styles.detail, marginBottom: 12 } },
        h('h3', { style: { ...styles.judgeSubtitle, margin: '0 0 6px' } }, title),
        ...children,
      );

    const rootProps = { style: styles.settingsRoot, 'data-plugin-settings': true };

    if (loading || draft === undefined) {
      return h(
        'div',
        rootProps,
        h('h2', { style: { ...styles.sectionTitle, margin: '0 0 4px' } }, t('settingsTitle')),
        error
          ? h('div', { style: { ...styles.error, marginBottom: 10 } }, error)
          : h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsLoading')),
        error ? h(Button, { variant: 'outline', onClick: load, style: { marginTop: 8 } }, t('retry')) : null,
      );
    }

    const languages = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0
      ? summary.config.languages
      : ['en', 'pt-BR', 'es', 'fr', 'de', 'it', 'ja', 'zh-CN'];
    const languageOptions = [...new Set([...languages, language])].map((code) => ({ value: code, label: code }));
    const languageKnown = languages.includes(language);
    const recall = section('recall');
    const review = section('review');
    const capture = section('capture');
    const promotion = section('promotion');
    const autoResolve = section('autoResolve');
    const judge = section('judge');
    const consolidate = section('consolidate');
    const scoped = section('scoped');
    const ruleset = section('ruleset');

    const tabs = [
      {
        value: 'general',
        label: t('tabGeneral'),
        id: 'self-improvement-settings-tab-general',
        panelId: 'self-improvement-settings-panel-general',
      },
      {
        value: 'memory',
        label: t('tabMemory'),
        id: 'self-improvement-settings-tab-memory',
        panelId: 'self-improvement-settings-panel-memory',
      },
      {
        value: 'review',
        label: t('tabReview'),
        id: 'self-improvement-settings-tab-review',
        panelId: 'self-improvement-settings-panel-review',
      },
      {
        value: 'rules',
        label: t('tabRules'),
        id: 'self-improvement-settings-tab-rules',
        panelId: 'self-improvement-settings-panel-rules',
      },
    ];
    const activeTab = tabs.find((item) => item.value === tab) ?? tabs[0]!;

    function generalPanel() {
      return h(
        React.Fragment,
        null,
        card(t('settingsAssistant'), [
          selectField(
            t('contentLanguage'),
            language,
            languageOptions,
            (value) => setTop('language', value),
          ),
          h('p', { style: { ...styles.note, marginTop: 4 } }, t('contentLanguageHint')),
          languageKnown ? null : h('span', { style: styles.pill }, t('languageFallback')),
          h('div', { style: { height: 10 } }),
          selectField(
            t('mode'),
            promotion.mode ?? 'manual',
            [
              { value: 'agent', label: t('modeAgent') },
              { value: 'manual', label: t('modeManual') },
            ],
            (value) => setSection('promotion', { ...promotion, mode: value }),
          ),
        ]),
        card(t('settingsInfo'), [
          h('p', { style: { ...styles.note, marginTop: 0 } }, `${t('settingsStore')}: ${summary?.stats?.dir ?? summary?.config?.dataDir ?? '—'}`),
          h('p', { style: styles.note }, `${t('settingsVersion')}: ${summary?.version ?? '—'}`),
          h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsProfile')),
        ]),
      );
    }

    function memoryPanel() {
      return h(
        React.Fragment,
        null,
        card(t('settingsMemory'), [
          switchRow(t('settingsRecall'), recall.enabled !== false, (value) => toggle('recall', 'enabled', value)),
          numberRow(
            t('settingsRecallItems'),
            recall.maxItems ?? 2,
            1,
            5,
            (value) => number('recall', 'maxItems', value),
            (value) => number('recall', 'maxItems', value, true),
          ),
        ]),
        card(t('settingsCapture'), [
          switchRow(t('settingsCaptureEnabled'), capture.enabled !== false, (value) => toggle('capture', 'enabled', value)),
          switchRow(t('settingsCaptureNudge'), capture.nudge !== false, (value) => toggle('capture', 'nudge', value)),
          switchRow(t('settingsSkipInstructions'), capture.skipAgentInstructions !== false, (value) =>
            toggle('capture', 'skipAgentInstructions', value),
          ),
          numberRow(
            t('settingsRepeat'),
            capture.repeatThreshold ?? 2,
            2,
            10,
            (value) => number('capture', 'repeatThreshold', value),
            (value) => number('capture', 'repeatThreshold', value, true),
          ),
        ]),
        card(t('settingsScoped'), [
          switchRow(t('settingsScopedEnabled'), scoped.enabled !== false, (value) => toggle('scoped', 'enabled', value)),
          numberRow(
            t('settingsScopedRules'),
            scoped.maxRules ?? 3,
            1,
            5,
            (value) => number('scoped', 'maxRules', value),
            (value) => number('scoped', 'maxRules', value, true),
          ),
          numberRow(
            t('settingsScopedChars'),
            scoped.maxChars ?? 1200,
            200,
            3000,
            (value) => number('scoped', 'maxChars', value),
            (value) => number('scoped', 'maxChars', value, true),
          ),
        ]),
        card(t('settingsConsolidate'), [
          numberRow(
            t('settingsThreshold'),
            consolidate.threshold ?? 0.55,
            0.3,
            0.95,
            (value) => number('consolidate', 'threshold', value),
            (value) => number('consolidate', 'threshold', value, true),
            0.05,
          ),
          numberRow(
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

    function reviewPanelContent() {
      return h(
        React.Fragment,
        null,
        card(t('settingsReview'), [
          switchRow(t('settingsReview'), review.enabled !== false, (value) => toggle('review', 'enabled', value)),
          switchRow(t('settingsReviewAuto'), review.autoApply !== false, (value) => toggle('review', 'autoApply', value)),
          switchRow(t('settingsReviewDue'), review.notifyDue !== false, (value) => toggle('review', 'notifyDue', value)),
          numberRow(
            t('settingsReviewBatch'),
            review.maxPerRun ?? 5,
            1,
            20,
            (value) => number('review', 'maxPerRun', value),
            (value) => number('review', 'maxPerRun', value, true),
          ),
        ]),
        card(t('settingsPromotion'), [
          switchRow(t('settingsAutoApply'), promotion.autoApply === true, (value) => toggle('promotion', 'autoApply', value)),
          switchRow(t('settingsAutoResolve'), autoResolve.enabled === true, (value) => toggle('autoResolve', 'enabled', value)),
        ]),
        card(t('settingsJudge'), [
          switchRow(t('settingsJudgeEnabled'), judge.enabled !== false, (value) => toggle('judge', 'enabled', value)),
          numberRow(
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

    function rulesPanel() {
      return card(t('settingsRuleset'), [
        switchRow(t('settingsRulesetEnabled'), ruleset.enabled !== false, (value) => toggle('ruleset', 'enabled', value)),
        switchRow(t('settingsRulesetAutoExport'), ruleset.autoExport !== false, (value) => toggle('ruleset', 'autoExport', value)),
        switchRow(t('settingsRulesetOnlyChecked'), ruleset.exportOnlyChecked !== false, (value) =>
          toggle('ruleset', 'exportOnlyChecked', value),
        ),
        switchRow(t('settingsRulesetRemind'), ruleset.remindAfterChange !== false, (value) =>
          toggle('ruleset', 'remindAfterChange', value),
        ),
      ]);
    }

    function activePanel() {
      if (activeTab.value === 'memory') return memoryPanel();
      if (activeTab.value === 'review') return reviewPanelContent();
      if (activeTab.value === 'rules') return rulesPanel();
      return generalPanel();
    }

    return h(
      'div',
      rootProps,
      h('h2', { style: { ...styles.sectionTitle, margin: '0 0 4px' } }, t('settingsTitle')),
      h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsIntro')),
      error ? h('div', { style: { ...styles.error, marginBottom: 10 } }, error) : null,
      saved ? h('div', { style: { ...styles.banner, marginBottom: 10 } }, t('settingsSaved')) : null,
      h(
        'div',
        { style: styles.segmented },
        h(SegmentedTabs, {
          items: tabs,
          value: activeTab.value,
          onChange: setTab,
          label: t('settingsTabs'),
        }),
      ),
      h(
        'div',
        { role: 'tabpanel', id: activeTab.panelId, 'aria-labelledby': activeTab.id },
        activePanel(),
      ),
    );
  }

  return PluginSettings;
}
