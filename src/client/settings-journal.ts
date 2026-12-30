/**
 * Journal tab of the plugin settings page.
 *
 * Scalar switches persist immediately through the settings draft. Categories
 * and indicators live in `journal-categories.json`, so they use their own draft
 * and save/reset buttons against `/journal/config`; a failed save leaves the
 * draft untouched for correction.
 */

import type * as React from 'react';
import { BASE, styles } from './data.js';
import { errorMessage } from './shared.js';
import { card, numberRow, switchRow } from './settings-panels.js';
import type {
  ApiErrorPayload,
  JournalCategory,
  JournalConfigPayload,
  SettingsDeps,
  SettingsPanelsDeps,
  SettingsPanelsProps,
  Translate,
} from './types.js';

/** Props of the journal settings component. */
export type JournalSettingsPanelProps = SettingsPanelsProps & { t: Translate };

/** Build the journal settings component from injected dependencies. */
export function createJournalSettings(deps: SettingsDeps): (props: JournalSettingsPanelProps) => React.ReactElement {
  const { React, h, ui } = deps;
  const { Button, Input } = ui;

  /** Render the journal settings tab with scalar controls and the category editor. */
  function JournalSettingsPanel(props: JournalSettingsPanelProps): React.ReactElement {
    const { journal, toggle, number, t } = props;
    const settingsDeps: SettingsPanelsDeps = { ...deps, t };
    const [categories, setCategories] = React.useState<JournalCategory[]>([]);
    const [suggestions, setSuggestions] = React.useState<JournalCategory[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const [error, setError] = React.useState<string | undefined>(undefined);
    const [message, setMessage] = React.useState<string | undefined>(undefined);

    const load = React.useCallback(async () => {
      try {
        const response = await fetch(`${BASE}/journal/config`, { headers: { accept: 'application/json' } });
        const payload = (await response.json()) as ApiErrorPayload & JournalConfigPayload;
        if (!response.ok) throw new Error(payload.error?.message ?? t('requestFailed'));
        setCategories(Array.isArray(payload.categories) ? payload.categories : []);
        setSuggestions(Array.isArray(payload.suggestions) ? payload.suggestions : []);
        setError(undefined);
      } catch (failure) {
        setError(errorMessage(failure));
      } finally {
        setLoading(false);
      }
    }, [t]);

    React.useEffect(() => {
      void load();
    }, [load]);

    /** Replace one category in the local draft and clear old messages. */
    function patchCategory(index: number, patch: Partial<JournalCategory>): void {
      setCategories((current) => current.map((category, i) => (i === index ? { ...category, ...patch } : category)));
      setMessage(undefined);
    }

    /** Replace one indicator question of a category in the local draft. */
    function patchIndicator(categoryIndex: number, indicatorIndex: number, question: string): void {
      setCategories((current) =>
        current.map((category, i) =>
          i === categoryIndex
            ? {
                ...category,
                indicators: category.indicators.map((indicator, j) => (j === indicatorIndex ? { ...indicator, question } : indicator)),
              }
            : category,
        ),
      );
      setMessage(undefined);
    }

    /** Append a blank category with one blank indicator row. */
    function addCategory(): void {
      setCategories((current) => [
        ...current,
        { name: '', description: '', indicators: [{ id: '', question: '' }] },
      ]);
      setMessage(undefined);
    }

    /** Append the suggested categories that are not already present. */
    function addSuggestions(): void {
      setCategories((current) => {
        const present = new Set(current.map((category) => category.id).filter((id): id is string => typeof id === 'string'));
        const additions = suggestions
          .filter((category) => typeof category.id === 'string' && !present.has(category.id))
          .map((category) => ({
            ...category,
            indicators: category.indicators.map((indicator) => ({ ...indicator })),
          }));
        return [...current, ...additions];
      });
      setMessage(undefined);
    }

    /** Save the local category draft through the journal config route. */
    async function saveCategories(body: Record<string, unknown>, savedMessage: string): Promise<void> {
      setSaving(true);
      setMessage(undefined);
      try {
        const response = await fetch(`${BASE}/journal/config`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        const payload = (await response.json()) as ApiErrorPayload & JournalConfigPayload;
        if (!response.ok) throw new Error(payload.error?.message ?? t('requestFailed'));
        setCategories(Array.isArray(payload.categories) ? payload.categories : []);
        setMessage(savedMessage);
        setError(undefined);
      } catch (failure) {
        setError(errorMessage(failure));
      } finally {
        setSaving(false);
      }
    }

    const categoryCards = categories.map((category, index) =>
      h(
        'div',
        { key: category.id ?? `new-${index}`, style: { ...styles.detail, marginBottom: 8 } },
        h(
          'label',
          { style: styles.field },
          h('span', { style: styles.label }, t('journalCategoryName')),
          h(Input, {
            value: category.name ?? '',
            placeholder: t('journalCategoryNamePlaceholder'),
            onChange: (event: { target: { value: string } }) => patchCategory(index, { name: event.target.value }),
          }),
        ),
        h(
          'label',
          { style: styles.field },
          h('span', { style: styles.label }, t('journalCategoryDescription')),
          h(Input, {
            value: category.description ?? '',
            placeholder: t('journalCategoryDescriptionPlaceholder'),
            onChange: (event: { target: { value: string } }) => patchCategory(index, { description: event.target.value }),
          }),
        ),
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, margin: '4px 0' } },
          h('span', { style: styles.label }, t('journalIndicators')),
          h(
            Button,
            {
              variant: 'outline',
              disabled: saving,
              onClick: () =>
                patchCategory(index, { indicators: [...category.indicators, { id: '', question: '' }] }),
            },
            t('journalAddIndicator'),
          ),
        ),
        ...category.indicators.map((indicator, indicatorIndex) =>
          h(
            'div',
            { key: indicator.id ?? `new-indicator-${indicatorIndex}`, style: { display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 6 } },
            h(
              'label',
              { style: { ...styles.field, flex: 1, marginBottom: 0 } },
              h('span', { style: styles.label }, t('journalIndicatorQuestion')),
              h(Input, {
                value: indicator.question ?? '',
                placeholder: t('journalIndicatorPlaceholder'),
                onChange: (event: { target: { value: string } }) => patchIndicator(index, indicatorIndex, event.target.value),
              }),
            ),
            h(
              Button,
              {
                variant: 'outline',
                disabled: saving || category.indicators.length <= 1,
                onClick: () =>
                  patchCategory(index, { indicators: category.indicators.filter((_, j) => j !== indicatorIndex) }),
              },
              t('remove'),
            ),
          ),
        ),
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'flex-end', marginTop: 4 } },
          h(
            Button,
            {
              variant: 'outline',
              disabled: saving || categories.length <= 1,
              onClick: () => {
                setCategories((current) => current.filter((_, i) => i !== index));
                setMessage(undefined);
              },
            },
            t('journalRemoveCategory'),
          ),
        ),
      ),
    );

    return h(
      React.Fragment,
      null,
      card(settingsDeps, t('settingsJournal'), [
        switchRow(settingsDeps, t('settingsJournalEnabled'), journal.enabled !== false, (value) => toggle('journal', 'enabled', value)),
        numberRow(
          settingsDeps,
          t('settingsJournalIdle'),
          journal.idleMinutes ?? 30,
          1,
          1440,
          (value) => number('journal', 'idleMinutes', value),
          (value) => number('journal', 'idleMinutes', value, true),
        ),
        numberRow(
          settingsDeps,
          t('settingsJournalParagraphs'),
          journal.maxParagraphs ?? 7,
          1,
          7,
          (value) => number('journal', 'maxParagraphs', value),
          (value) => number('journal', 'maxParagraphs', value, true),
        ),
        numberRow(
          settingsDeps,
          t('settingsJournalEvery'),
          journal.consolidateEvery ?? 10,
          0,
          100,
          (value) => number('journal', 'consolidateEvery', value),
          (value) => number('journal', 'consolidateEvery', value, true),
        ),
        h('p', { style: { ...styles.note, marginTop: 4 } }, t('settingsJournalHint')),
      ]),
      card(settingsDeps, t('settingsJournalCategories'), [
        h('p', { style: { ...styles.note, marginTop: 0 } }, t('settingsJournalCategoriesHint')),
        error === undefined ? null : h('div', { style: { ...styles.error, marginBottom: 8 } }, error),
        message === undefined ? null : h('div', { style: { ...styles.banner, marginBottom: 8 } }, message),
        loading
          ? h('p', { style: styles.note }, t('settingsLoading'))
          : h(
              React.Fragment,
              null,
              ...categoryCards,
              h(
                'div',
                { style: { ...styles.toolbarRow, marginTop: 8 } },
                h(Button, { variant: 'outline', disabled: saving, onClick: addCategory }, t('journalAddCategory')),
                suggestions.length > 0
                  ? h(Button, { variant: 'outline', disabled: saving, onClick: addSuggestions }, t('journalAddSuggestions'))
                  : null,
                h(
                  Button,
                  {
                    variant: 'outline',
                    disabled: saving,
                    onClick: () => void saveCategories({ categories }, t('journalCategoriesSaved')),
                  },
                  t('save'),
                ),
                h(
                  Button,
                  {
                    variant: 'outline',
                    disabled: saving,
                    onClick: () => void saveCategories({ reset: true }, t('journalCategoriesReset')),
                  },
                  t('journalResetCategories'),
                ),
              ),
            ),
      ]),
    );
  }

  return JournalSettingsPanel;
}
