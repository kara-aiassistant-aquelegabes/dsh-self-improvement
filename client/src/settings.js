import { BASE, en, ptBR, styles, translate } from './data.js';
import { createShared } from './shared.js';

export function createSettings({ React, h }) {
  const { select, languageControl, modeControl } = createShared(h);
  function PluginSettings() {
    const [summary, setSummary] = React.useState(undefined);
    const [draft, setDraft] = React.useState(undefined);
    const [loading, setLoading] = React.useState(true);
    const [saved, setSaved] = React.useState(false);
    const [error, setError] = React.useState(undefined);

    const language = draft?.language ?? summary?.config?.language ?? 'en';
    const portuguese = /^pt(-|$)/i.test(String(language));
    const t = (key, vars) => translate(portuguese ? ptBR : en, key, vars);

    const load = React.useCallback(async () => {
      setError(undefined);
      try {
        const response = await fetch(`${BASE}/summary`, { headers: { accept: 'application/json' } });
        if (!response.ok) throw new Error(`http ${response.status}`);
        const data = await response.json();
        setSummary(data);
        setDraft(data.config);
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      } finally {
        setLoading(false);
      }
    }, []);

    React.useEffect(() => {
      load();
    }, [load]);

    async function persist(patch) {
      setSaved(false);
      setError(undefined);
      try {
        const response = await fetch(`${BASE}/settings`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ config: patch }),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error?.message ?? `http ${response.status}`);
        if (payload?.config) setDraft((current) => ({ ...current, ...payload.config }));
        setSaved(true);
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    function setTop(key, value) {
      setDraft((current) => ({ ...current, [key]: value }));
      persist({ [key]: value });
    }

    function setSection(key, value) {
      setDraft((current) => ({ ...current, [key]: value }));
      persist({ [key]: value });
    }

    function section(key) {
      return draft?.[key] !== null && typeof draft?.[key] === 'object' ? draft[key] : {};
    }

    function toggle(key, field, value) {
      setSection(key, { ...section(key), [field]: value });
    }

    function number(key, field, value, commit = false) {
      const next = { ...section(key), [field]: value };
      setDraft((current) => ({ ...current, [key]: next }));
      if (commit) persist({ [key]: next });
    }

    if (loading || draft === undefined) {
      return h('p', { style: styles.note }, t('settingsLoading'));
    }

    const languages = Array.isArray(summary?.config?.languages) && summary.config.languages.length > 0
      ? summary.config.languages
      : ['en', 'pt-BR', 'es', 'fr', 'de', 'it', 'ja', 'zh-CN'];
    const recall = section('recall');
    const review = section('review');
    const capture = section('capture');
    const promotion = section('promotion');
    const autoResolve = section('autoResolve');
    const judge = section('judge');
    const consolidate = section('consolidate');
    const scoped = section('scoped');
    const ruleset = section('ruleset');

    const card = (title, children) =>
      h(
        'div',
        { style: { ...styles.detail, marginBottom: 12 } },
        h('h3', { style: { ...styles.judgeSubtitle, margin: '0 0 6px' } }, title),
        ...children,
      );

    const toggleRow = (label, checked, onChange) =>
      h(
        'label',
        { style: { display: 'flex', alignItems: 'center', gap: 8, margin: '7px 0', fontSize: 12.5 } },
        h('input', { type: 'checkbox', checked, onChange: (event) => onChange(event.target.checked) }),
        h('span', null, label),
      );

    const numberRow = (label, value, min, max, onChange, onCommit) =>
      h(
        'label',
        { style: styles.field },
        h('span', { style: styles.label }, label),
        h('input', {
          type: 'number',
          min,
          max,
          style: { ...styles.input, minWidth: 120, width: 150 },
          value: value ?? '',
          onChange: (event) => onChange(Number(event.target.value)),
          onBlur: (event) => onCommit(Number(event.target.value)),
        }),
      );

    return h(
      'div',
      { style: { padding: '4px 0 24px', maxWidth: 760 }, 'data-self-improvement-settings': true },
      h('h2', { style: { ...styles.sectionTitle, margin: '0 0 4px' } }, t('settingsTitle')),
      h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsIntro')),
      error ? h('div', { style: { ...styles.error, marginBottom: 10 } }, error) : null,
      saved ? h('div', { style: { ...styles.banner, marginBottom: 10 } }, t('settingsSaved')) : null,

      card(t('settingsAssistant'), [
        h(
          'label',
          { style: styles.field },
          h('span', { style: styles.label }, t('language')),
          select(styles.input, languages.map((code) => [code, code]), language, (value) => setTop('language', value)),
        ),
        h(
          'label',
          { style: styles.field },
          h('span', { style: styles.label }, t('mode')),
          select(
            styles.input,
            [
              ['agent', t('modeAgent')],
              ['manual', t('modeManual')],
            ],
            promotion.mode ?? 'manual',
            (value) => setSection('promotion', { ...promotion, mode: value }),
          ),
        ),
      ]),

      card(t('settingsMemory'), [
        toggleRow(t('settingsRecall'), recall.enabled !== false, (value) => toggle('recall', 'enabled', value)),
        numberRow(t('settingsRecallItems'), recall.maxItems ?? 2, 1, 5, (value) => number('recall', 'maxItems', value), (value) => number('recall', 'maxItems', value, true)),
        toggleRow(t('settingsReview'), review.enabled !== false, (value) => toggle('review', 'enabled', value)),
        toggleRow(t('settingsReviewAuto'), review.autoApply !== false, (value) => toggle('review', 'autoApply', value)),
        toggleRow(t('settingsReviewDue'), review.notifyDue !== false, (value) => toggle('review', 'notifyDue', value)),
        numberRow(t('settingsReviewBatch'), review.maxPerRun ?? 5, 1, 20, (value) => number('review', 'maxPerRun', value), (value) => number('review', 'maxPerRun', value, true)),
      ]),

      card(t('settingsCapture'), [
        toggleRow(t('settingsCaptureEnabled'), capture.enabled !== false, (value) => toggle('capture', 'enabled', value)),
        toggleRow(t('settingsCaptureNudge'), capture.nudge !== false, (value) => toggle('capture', 'nudge', value)),
        toggleRow(t('settingsSkipInstructions'), capture.skipAgentInstructions !== false, (value) => toggle('capture', 'skipAgentInstructions', value)),
        numberRow(t('settingsRepeat'), capture.repeatThreshold ?? 2, 2, 10, (value) => number('capture', 'repeatThreshold', value), (value) => number('capture', 'repeatThreshold', value, true)),
      ]),

      card(t('settingsPromotion'), [
        toggleRow(t('settingsAutoApply'), promotion.autoApply === true, (value) => toggle('promotion', 'autoApply', value)),
        toggleRow(t('settingsAutoResolve'), autoResolve.enabled === true, (value) => toggle('autoResolve', 'enabled', value)),
      ]),

      card(t('settingsJudge'), [
        toggleRow(t('settingsJudgeEnabled'), judge.enabled !== false, (value) => toggle('judge', 'enabled', value)),
        numberRow(t('settingsJudgeBatch'), judge.maxEntriesPerRun ?? 5, 1, 20, (value) => number('judge', 'maxEntriesPerRun', value), (value) => number('judge', 'maxEntriesPerRun', value, true)),
      ]),

      card(t('settingsRuleset'), [
        toggleRow(t('settingsRulesetEnabled'), ruleset.enabled !== false, (value) => toggle('ruleset', 'enabled', value)),
        toggleRow(t('settingsRulesetAutoExport'), ruleset.autoExport !== false, (value) => toggle('ruleset', 'autoExport', value)),
        toggleRow(t('settingsRulesetOnlyChecked'), ruleset.exportOnlyChecked !== false, (value) => toggle('ruleset', 'exportOnlyChecked', value)),
        toggleRow(t('settingsRulesetRemind'), ruleset.remindAfterChange !== false, (value) => toggle('ruleset', 'remindAfterChange', value)),
      ]),

      card(t('settingsScoped'), [
        toggleRow(t('settingsScopedEnabled'), scoped.enabled !== false, (value) => toggle('scoped', 'enabled', value)),
        numberRow(t('settingsScopedRules'), scoped.maxRules ?? 3, 1, 5, (value) => number('scoped', 'maxRules', value), (value) => number('scoped', 'maxRules', value, true)),
        numberRow(t('settingsScopedChars'), scoped.maxChars ?? 1200, 200, 3000, (value) => number('scoped', 'maxChars', value), (value) => number('scoped', 'maxChars', value, true)),
      ]),

      card(t('settingsConsolidate'), [
        numberRow(t('settingsThreshold'), consolidate.threshold ?? 0.55, 0.3, 0.95, (value) => number('consolidate', 'threshold', value), (value) => number('consolidate', 'threshold', value, true)),
        numberRow(t('settingsClusters'), consolidate.maxClusters ?? 20, 1, 50, (value) => number('consolidate', 'maxClusters', value), (value) => number('consolidate', 'maxClusters', value, true)),
      ]),

      card(t('settingsInfo'), [
        h('p', { style: { ...styles.note, marginTop: 0 } }, `${t('settingsStore')}: ${summary?.stats?.dir ?? summary?.config?.dataDir ?? '—'}`),
        h('p', { style: styles.note }, `${t('settingsVersion')}: ${summary?.version ?? '—'}`),
        h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsProfile')),
      ]),
    );
  }

  return PluginSettings;
}
