import type * as React from 'react';
import { styles } from './data.js';
import { errorMessage } from './shared.js';
import { fieldRow, modelKey, modelsFromKeys, numberInput, selectField, textInput } from './panel-shared.js';
import type {
  JudgeAuto,
  JudgeEscalation,
  JudgeFast,
  JudgeModel,
  JudgePrivacy,
  JudgeRunResult,
  JudgeSavePayload,
  JudgeState,
  PanelJudgeProps,
  PanelSharedDeps,
  ProbeState,
  SelectOption,
} from './types.js';

/** Start a judge run for the given entry ids (or the pending batch), then poll its state until it finishes and reload. */
export async function runJudge(deps: PanelSharedDeps, props: PanelJudgeProps, ids?: string[]): Promise<void> {
  const { t } = deps;
  const { send, get, load, setJudgeBusy, setJudgeResult, setJudge } = props;
  setJudgeBusy(true);
  setJudgeResult(undefined);
  try {
    const payload = await send<JudgeRunResult>('/judge', { op: 'run', ids });
    if (payload.started !== true) {
      setJudgeResult(payload);
      await load();
      return;
    }
    setJudgeResult({ ...payload, judging: true });
    const deadline = Date.now() + 15 * 60 * 1000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const next = await get<JudgeState>('/judge');
      setJudge(next);
      if (next.running !== true) {
        setJudgeResult(next.lastResult ?? { ok: true, judged: [], skipped: [], errors: [] });
        await load();
        return;
      }
    }
    setJudgeResult({ ok: false, problem: t('judgeStillRunning') });
  } catch (failure) {
    setJudgeResult({ ok: false, problem: errorMessage(failure) });
    try {
      await load();
    } catch {
      // The page can still show the error without the refreshed status.
    }
  } finally {
    setJudgeBusy(false);
  }
}

/** Render the judge card with model and fast-stage settings, escalation thresholds, auto-judge and privacy controls. */
export function judgeSection(deps: PanelSharedDeps, props: PanelJudgeProps): React.ReactElement | null {
  const { h, t } = deps;
  const { Button, Switch, SearchableMultiSelect } = { ...deps.ui, SearchableMultiSelect: deps.SearchableMultiSelect };
  const { judge, judgeForm, judgeOpen, promptOpen, judgeSaved, judgeBusy, probe, judgeResult, summary, narrow, setJudgeOpen, setPromptOpen, setJudgeSaved, setJudgeForm, setProbe, send, load, setError } = props;
  const pendingCount = summary?.stats?.byStatus?.pending ?? 0;
  const judgeModels = (judge?.resolved?.models ?? []).map((model) => `${model.provider}/${model.id}`);
  const usingDefault = judge?.resolved?.source === 'default';
  const maxBatch = Math.max(1, Number(judge?.limits?.maxEntriesPerRun ?? summary?.config?.judge?.maxEntriesPerRun ?? 5));
  const batchCount = Math.min(pendingCount, maxBatch);
  const judgeRunning = judgeBusy || judge?.running === true;
  const modelCount = Math.max(1, judgeForm?.models?.length ?? 0);
  const fastEnabled = judgeForm?.fast?.enabled === true;

  const providerModelOptions: SelectOption[] = [];
  for (const provider of judge?.providers ?? []) {
    for (const model of provider.models ?? []) {
      providerModelOptions.push({
        value: `${provider.id}/${model.id}`,
        label: `${provider.id}/${model.id}${model.name ? ` — ${model.name}` : ''}`,
      });
    }
  }
  const selectedModelKeys = (judgeForm?.models ?? []).map(modelKey);
  for (const key of selectedModelKeys) {
    if (!providerModelOptions.some((option) => option.value === key)) {
      providerModelOptions.push({ value: key, label: key });
    }
  }
  const modelOptions = providerModelOptions.map((option) => ({
    ...option,
    disabled: selectedModelKeys.length >= 3 && !selectedModelKeys.includes(option.value),
  }));
  const usingDefaultModel = (judgeForm?.models ?? []).length === 0;

  /** Save the judge form (models, prompt and stage settings), adopt the saved config and reload. */
  async function saveJudge(): Promise<void> {
    if (judgeForm === undefined) return;
    setJudgeSaved(false);
    try {
      const payload = await send<JudgeSavePayload>('/judge', {
        op: 'save',
        models: judgeForm.models,
        prompt: judgeForm.prompt,
        fast: judgeForm.fast,
        escalation: judgeForm.escalation,
        privacy: judgeForm.privacy,
        auto: judgeForm.auto,
      });
      setJudgeForm(payload.config);
      setJudgeSaved(true);
      await load();
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  /** Reset the judge prompt to the default and adopt the returned config. */
  async function resetPrompt(): Promise<void> {
    try {
      const payload = await send<JudgeSavePayload>('/judge', { op: 'reset-prompt' });
      setJudgeForm(payload.config);
      setJudgeSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  /** Probe the fast judge configuration and store the probe result for display. */
  async function testFast(): Promise<void> {
    setProbe({ pending: true });
    try {
      const payload = await send<ProbeState>('/judge', { op: 'probe-fast', fast: judgeForm?.fast });
      setProbe(payload);
    } catch (failure) {
      setProbe({ ok: false, problem: errorMessage(failure) });
    }
  }

  /** Replace the judge form models from the selected keys, capped at three, and mark the form unsaved. */
  function setJudgeModels(keys: string[]): void {
    setJudgeSaved(false);
    setJudgeForm((current) => {
      if (current === undefined) return current;
      return { ...current, models: modelsFromKeys(keys).slice(0, 3) };
    });
  }

  /** Toggle between using the default model (no explicit models) and the first available provider model. */
  function toggleDefaultModel(next: boolean): void {
    setJudgeSaved(false);
    setJudgeForm((current) => {
      if (current === undefined) return current;
      if (next) return { ...current, models: [] };
      const first = providerModelOptions[0];
      return first === undefined ? current : { ...current, models: modelsFromKeys([first.value]) };
    });
  }

  /** Merge a patch into the judge form fast-stage settings and mark the form unsaved. */
  function patchFast(patch: Partial<JudgeFast>): void {
    setJudgeSaved(false);
    setJudgeForm((current) => (current === undefined ? current : { ...current, fast: { ...current.fast, ...patch } }));
  }

  /** Merge a patch into the judge form escalation thresholds and mark the form unsaved. */
  function patchEscalation(patch: Partial<JudgeEscalation>): void {
    setJudgeSaved(false);
    setJudgeForm((current) => (current === undefined ? current : { ...current, escalation: { ...current.escalation, ...patch } }));
  }

  /** Merge a patch into the judge form auto-judge settings and mark the form unsaved. */
  function patchAuto(patch: Partial<JudgeAuto>): void {
    setJudgeSaved(false);
    setJudgeForm((current) => (current === undefined ? current : { ...current, auto: { ...current.auto, ...patch } }));
  }

  /** Merge a patch into the judge form privacy settings and mark the form unsaved. */
  function patchPrivacy(patch: Partial<JudgePrivacy>): void {
    setJudgeSaved(false);
    setJudgeForm((current) => (current === undefined ? current : { ...current, privacy: { ...current.privacy, ...patch } }));
  }

  if (judge === undefined || judgeForm === undefined) return null;
  const savedPill = judgeSaved ? h('span', { style: { ...styles.pill, marginLeft: 8 } }, t('judgeSaved')) : null;
  const fastConfig = judgeForm.fast ?? {};
  const escalationConfig = judgeForm.escalation ?? {};
  const judgeLog = judge?.log ?? [];
  const status = usingDefault
    ? `${t('judgeDefaultModel')}: ${judgeModels[0] ?? '—'}`
    : judgeModels.length > 0
      ? judgeModels.join(', ')
      : t('judgeNoModel');

  const resultLine =
    judgeResult === undefined
      ? null
      : judgeResult.judging === true
        ? t('judgeRunning')
        : judgeResult.ok === false
          ? judgeResult.problem
          : (judgeResult.judged ?? [])
              .map((item) => `${item.id}: ${item.verdict} ${item.applied ? '✓' : t('judgeNotApplied')}`)
              .concat((judgeResult.skipped ?? []).map((item) => `${item.id}: ${t('judgeSkipped')}`))
              .concat((judgeResult.errors ?? []).map((item) => `${item.id}: ${t('judgeError', { problem: String(item.problem ?? '') })}`))
              .join(' · ') || '—';

  return h(
    'div',
    { style: styles.judgeCard },
    h(
      'div',
      { style: { ...styles.head, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch', gap: 8 } : {}) } },
      h(
        'div',
        null,
        h('h2', { style: { ...styles.sectionTitle, margin: '0 0 4px' } }, t('judge')),
        h('p', { style: styles.note }, status, savedPill),
        judgeLog.length > 0
          ? h(
              'p',
              { style: styles.note },
              t('judgeLastRun', {
                fast: String(judgeLog.filter((line) => line.stage === 'fast').length),
                escalated: String(judgeLog.filter((line) => line.stage === 'text').length),
                errors: String(judgeLog.filter((line) => line.result === 'error').length),
              }),
            )
          : h('p', { style: styles.note }, t('judgeNone')),
      ),
      h(
        'div',
        { style: styles.toolbarRow },
        h(Button, { variant: 'outline', onClick: () => setJudgeOpen(!judgeOpen) }, judgeOpen ? t('judgeClose') : t('judgeOpen')),
        h( Button, { variant: 'primary', disabled: judgeRunning || pendingCount === 0, onClick: () => runJudge(deps, props), },
          judgeRunning ? t('judgeRunning') : t('judgePending', { count: String(batchCount) }),
        ),
      ),
    ),

    h(
      'p',
      { style: styles.note },
      t('judgeCost', {
        entries: String(batchCount),
        fast: fastEnabled ? String(batchCount) : '0',
        generations: String(batchCount * modelCount),
      }),
    ),

    judgeResult === undefined
      ? null
      : h(
          'div',
          { style: judgeResult.ok === false ? styles.error : styles.banner },
          resultLine,
        ),

    judgeOpen
      ? h(
          'div',
          { style: styles.judgeBody },
          h('h3', { style: styles.judgeSubtitle }, t('judgeModelList')),
          h('p', { style: styles.note }, t('judgeModelHint')),
          h( 'div', { style: styles.switchRow },
            h( 'span', null, `${t('judgeDefaultModel')}${judge?.defaultModel ? `: ${judge.defaultModel.provider}/${judge.defaultModel.model}` : ''}`, ),
            h(Switch, { checked: usingDefaultModel, onChange: toggleDefaultModel, label: t('judgeUseDefault'), }),
          ),
          h(
            'div',
            { style: { maxWidth: 480, marginBottom: 8 } },
            h(SearchableMultiSelect, {
              label: t('judgeModelList'),
              values: selectedModelKeys,
              options: modelOptions,
              onChange: setJudgeModels,
              summary: (selected) => t('judgeModelsSelected', { count: String(selected.length) }),
              placeholder: t('judgeModelsPlaceholder'),
              searchLabel: t('judgeSearchModels'),
              emptyMessage: t('noMatches'),
              clearLabel: t('clearSelection'),
            }),
          ),
          (judge?.providers ?? [])
            .filter((provider) => provider.problem !== undefined)
            .map((provider) =>
              h('div', { key: `${provider.id}-problem`, style: styles.note }, `${provider.name}: ${provider.problem}`),
            ),

          h('h3', { style: styles.judgeSubtitle }, t('judgeFast')),
          h('p', { style: styles.note }, t('judgeFastHint')),
          h( 'div', { style: styles.switchRow },
            h('span', null, t('judgeFast')),
            h(Switch, { checked: fastEnabled, onChange: () => patchFast({ enabled: !fastEnabled }), label: t('judgeFast'), }),
          ),
          fastEnabled
            ? h(
                'div',
                null,
                h( 'div', { style: styles.filters },
                  selectField(deps, t('judgeKind'), fastConfig.kind, [ { value: 'systemone', label: 'systemone' }, { value: 'openai', label: 'openai' }, ], (value) => patchFast({ kind: value })),
                  fieldRow(deps, t('judgeBaseURL'), textInput(deps, fastConfig.baseURL, (value) => patchFast({ baseURL: value }), t('judgeBaseURLPlaceholder'))),
                  fieldRow(deps, t('judgePath'), textInput(deps, fastConfig.path, (value) => patchFast({ path: value }), t('judgePathPlaceholder'))),
                  fieldRow(deps, t('judgeModel'), textInput(deps, fastConfig.model, (value) => patchFast({ model: value }))),
                ),
                h( 'div', { style: styles.filters },
                  fieldRow(deps, t('judgeKeyEnv'), textInput(deps, fastConfig.apiKeyEnv, (value) => patchFast({ apiKeyEnv: value }), t('judgeKeyEnvPlaceholder'))),
                  fieldRow(deps, t('judgeCredential'), textInput(deps, fastConfig.credential, (value) => patchFast({ credential: value }))),
                  fieldRow(deps, t('judgeAuthHeader'), textInput(deps, fastConfig.authHeader, (value) => patchFast({ authHeader: value }))),
                  fieldRow(deps, t('judgeAuthScheme'), textInput(deps, fastConfig.authScheme, (value) => patchFast({ authScheme: value }))),
                ),
                h(
                  'div',
                  { style: styles.actions },
                  h(
                    Button,
                    { variant: 'outline', onClick: testFast, disabled: probe?.pending === true },
                    probe?.pending === true ? t('judgeTesting') : t('judgeTest'),
                  ),
                  probe === undefined
                    ? null
                    : h(
                        'span',
                        { style: styles.note },
                        probe.pending
                          ? ''
                          : probe.ok
                            ? [
                                t('judgeTestOk', { model: probe.model ?? '?', ms: String(probe.latencyMs ?? 0) }),
                                probe.auth?.source
                                  ? ` · ${t('judgeAuthFrom', { source: probe.auth.source })}`
                                  : ` · ${t('judgeAuthMissing')}`,
                              ].join('')
                            : t('judgeTestFail', { problem: probe.problem ?? probe.status ?? '?' }),
                      ),
                ),
              )
            : null,

          h('h3', { style: styles.judgeSubtitle }, t('escalation')),
          h('p', { style: styles.note }, t('escalationHint')),
          h(
            'div',
            { style: styles.filters },
            fieldRow(deps, t('escalateBelow'), numberInput(deps, escalationConfig.escalateBelow, { min: 0, max: 1, step: 0.05, onChange: (event) => patchEscalation({ escalateBelow: Number(event.target.value) }), }), ),
            fieldRow(deps, t('applyAbove'), numberInput(deps, escalationConfig.applyAbove, { min: 0, max: 1, step: 0.05, onChange: (event) => patchEscalation({ applyAbove: Number(event.target.value) }), }), ),
          ),

          h('h3', { style: styles.judgeSubtitle }, t('judgeAuto')),
          h('p', { style: styles.note }, t('judgeAutoHint')),
          h(
            'div',
            { style: styles.filters },
            h(
              'div',
              { style: { ...styles.switchRow, margin: 0 } },
              h('span', null, t('judgeAuto')),
              h(Switch, { checked: judgeForm.auto?.enabled !== false, onChange: () => patchAuto({ enabled: judgeForm.auto?.enabled === false }), label: t('judgeAuto'), }),
            ),
            fieldRow(deps, t('judgeAutoLimit'), numberInput(deps, judgeForm.auto?.maxPerHour ?? 20, { min: 1, max: 200, step: 1, onChange: (event) => patchAuto({ maxPerHour: Number(event.target.value) }), }), ),
          ),

          h('h3', { style: styles.judgeSubtitle }, t('marks')),
          h('p', { style: styles.note }, t('marksHint')),
          h( 'div', { style: styles.field },
            h('textarea', {
              style: { ...styles.textarea, minHeight: 48 },
              'aria-label': t('marks'),
              placeholder: t('marksPlaceholder'),
              value: (judgeForm.privacy?.markers ?? []).join('\n'),
              onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => patchPrivacy({ markers: event.target.value .split('\n') .map((line: string) => line.trim()) .filter((line: string) => line.length > 0), }),
            }),
          ),

          h( 'div', { style: styles.actions },
            h(Button, { variant: 'outline', onClick: () => setPromptOpen(!promptOpen) }, t('judgePrompt')),
            h('span', { style: styles.pill }, judgeForm.prompt === null ? t('judgePromptDefault') : t('judgePromptCustom')),
            h(Button, { variant: 'outline', onClick: resetPrompt }, t('judgeRestore')),
            h(Button, { variant: 'primary', onClick: saveJudge }, t('judgeSave')),
          ),
          promptOpen
            ? h('textarea', {
                style: { ...styles.textarea, minHeight: 220 },
                'aria-label': t('judgePrompt'),
                value: judgeForm.prompt ?? judge?.defaultPrompt ?? '',
                onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => {
                  setJudgeSaved(false);
                  setJudgeForm({ ...judgeForm, prompt: event.target.value });
                },
              })
            : null,
        )
      : null,
  );
}
