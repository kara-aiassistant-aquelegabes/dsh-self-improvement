import type * as React from 'react';
import { BASE, styles } from './data.js';
import { errorMessage } from './shared.js';
import { generalPanel, memoryPanel, reviewPanelContent, rulesPanel } from './settings-panels.js';
import { createJournalSettings } from './settings-journal.js';
import type {
  SettingsConfig,
  SettingsDeps,
  SettingsPanelsDeps,
  SettingsPanelsProps,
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
 * The page has five tabs (General, Memory, Journal, Review, Rules) built with the
 * native SegmentedTabs atom. Draft state lives in this parent component, so
 * changing tabs never discards an unsaved edit. The four tab panels live in
 * `settings-panels.ts` and receive this draft state through one props object.
 */
export function createSettings({ React, h, ui, SearchableSelect }: SettingsDeps): (
  props: SettingsProps,
) => React.ReactElement {
  const { Button, SegmentedTabs } = ui;
  const JournalSettingsPanel = createJournalSettings({ React, h, ui, SearchableSelect });

  /** Render the plugin settings page with its draft state, section tabs and save handling. */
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

    /** Persist a partial config patch to the settings endpoint and merge the saved config into the draft. */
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

    /** Set one top-level draft field and persist it immediately. */
    function setTop(key: string, value: unknown): void {
      setDraft((current) => ({ ...current, [key]: value }));
      persist({ [key]: value });
    }

    /** Replace one whole draft section and persist it immediately. */
    function setSection(key: string, value: unknown): void {
      setDraft((current) => ({ ...current, [key]: value }));
      persist({ [key]: value });
    }

    /** Read one draft section object, or an empty object when the section is not set. */
    function section<Key extends SettingsSectionName>(key: Key): NonNullable<SettingsConfig[Key]> {
      const value: unknown = draft?.[key];
      if (value !== null && typeof value === 'object') {
        return value as NonNullable<SettingsConfig[Key]>;
      }
      return {} as NonNullable<SettingsConfig[Key]>;
    }

    /** Set one boolean field inside a draft section and persist the section. */
    function toggle(key: SettingsSectionName, field: string, value: boolean): void {
      setSection(key, { ...section(key), [field]: value });
    }

    /** Set one numeric field inside a draft section, persisting it only on commit. */
    function number(key: SettingsSectionName, field: string, value: number, commit = false): void {
      const next = { ...section(key), [field]: value };
      setDraft((current) => ({ ...current, [key]: next }));
      if (commit) persist({ [key]: next });
    }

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
    const journal = section('journal');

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
        value: 'journal',
        label: t('tabJournal'),
        id: 'self-improvement-settings-tab-journal',
        panelId: 'self-improvement-settings-panel-journal',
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

    const settingsDeps: SettingsPanelsDeps = { React, h, ui, SearchableSelect, t };
    const panelsProps: SettingsPanelsProps = {
      language, languageOptions, languageKnown, summary, promotion, recall, capture, scoped,
      consolidate, review, autoResolve, judge, ruleset, journal, toggle, number, setTop, setSection,
    };

    /** Return the settings panel element for the currently active tab. */
    function activePanel() {
      if (activeTab.value === 'memory') return memoryPanel(settingsDeps, panelsProps);
      if (activeTab.value === 'journal') return h(JournalSettingsPanel, { ...panelsProps, t });
      if (activeTab.value === 'review') return reviewPanelContent(settingsDeps, panelsProps);
      if (activeTab.value === 'rules') return rulesPanel(settingsDeps, panelsProps);
      return generalPanel(settingsDeps, panelsProps);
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
