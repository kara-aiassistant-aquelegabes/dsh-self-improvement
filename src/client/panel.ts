import type * as React from 'react';
import { BASE, styles } from './data.js';
import { createShared, errorMessage, errorName } from './shared.js';
import {
  EMPTY_FILTER,
  pageCount,
  clampPage,
  offsetFor,
  entriesFilter,
  promotionsFilter,
  isEntriesClean,
  isPromotionsClean,
  isStatusActive,
  isDueActive,
  isVerdictActive,
} from './logic.js';
import type {
  ApiErrorPayload,
  Cluster,
  ConsolidateState,
  EntryDraft,
  EntryListPayload,
  JudgeAuto,
  JudgeConfig,
  JudgeEscalation,
  JudgeFast,
  JudgeModel,
  JudgePrivacy,
  JudgeRunResult,
  JudgeSavePayload,
  JudgeState,
  LearningRow,
  MeterOptions,
  NumberInputOptions,
  PanelDeps,
  PanelFilter,
  PanelProps,
  ProbeState,
  ReviewItem,
  ReviewRunState,
  ReviewState,
  RulesetExportPayload,
  RulesetRow,
  RulesetState,
  SelectOption,
  SummaryState,
} from './types.js';

export function createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect }: PanelDeps): (
  props: PanelProps,
) => React.ReactElement {
  const { Button, Tooltip, Switch, Input, SegmentedTabs, IconSettingsOutlineRegular } = ui;
  const { field, textarea } = createShared(h);

  function Panel({ t, refreshSeconds, openSettings }: PanelProps): React.ReactElement {
    const [summary, setSummary] = React.useState<SummaryState | undefined>(undefined);
    const [rows, setRows] = React.useState<LearningRow[]>([]);
    const [error, setError] = React.useState<string | undefined>(undefined);
    const [settingsError, setSettingsError] = React.useState<string | undefined>(undefined);
    const [loading, setLoading] = React.useState(true);
    const [filter, setFilter] = React.useState<PanelFilter>({ ...EMPTY_FILTER });
    const [tab, setTab] = React.useState('entries');
    const [page, setPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(25);
    const [rowTotal, setRowTotal] = React.useState(0);
    const [awaitingEntries, setAwaitingEntries] = React.useState<LearningRow[]>([]);
    const [awaitingPromotions, setAwaitingPromotions] = React.useState<LearningRow[]>([]);
    const [open, setOpen] = React.useState<string | undefined>(undefined);
    const [draft, setDraft] = React.useState<EntryDraft | undefined>(undefined);
    const [saved, setSaved] = React.useState<string | undefined>(undefined);
    const [judge, setJudge] = React.useState<JudgeState | undefined>(undefined);
    const [judgeForm, setJudgeForm] = React.useState<JudgeConfig | undefined>(undefined);
    const [judgeOpen, setJudgeOpen] = React.useState(false);
    const [promptOpen, setPromptOpen] = React.useState(false);
    const [judgeBusy, setJudgeBusy] = React.useState(false);
    const [judgeResult, setJudgeResult] = React.useState<JudgeRunResult | undefined>(undefined);
    const [judgeSaved, setJudgeSaved] = React.useState(false);
    const [probe, setProbe] = React.useState<ProbeState | undefined>(undefined);
    const [reviewOpen, setReviewOpen] = React.useState(false);
    const [review, setReview] = React.useState<ReviewState | undefined>(undefined);
    const [reviewMode, setReviewMode] = React.useState('manual');
    const [reviewBusy, setReviewBusy] = React.useState(false);
    const [reviewRun, setReviewRun] = React.useState<ReviewRunState | undefined>(undefined);
    const [reviewMessage, setReviewMessage] = React.useState<string | undefined>(undefined);
    const [reviewError, setReviewError] = React.useState<string | undefined>(undefined);
    const [reviewEdits, setReviewEdits] = React.useState<Record<string, string>>({});
    const [reviewVerdicts, setReviewVerdicts] = React.useState<Record<string, string>>({});
    const [consolidateOpen, setConsolidateOpen] = React.useState(false);
    const [consolidate, setConsolidate] = React.useState<ConsolidateState | undefined>(undefined);
    const [consolidateBusy, setConsolidateBusy] = React.useState(false);
    const [consolidateError, setConsolidateError] = React.useState<string | undefined>(undefined);
    const [consolidateMessage, setConsolidateMessage] = React.useState<string | undefined>(undefined);
    const [ruleset, setRuleset] = React.useState<RulesetState | undefined>(undefined);
    const [rulesetOpen, setRulesetOpen] = React.useState(false);
    const [rulesetBusy, setRulesetBusy] = React.useState(false);
    const [rulesetMessage, setRulesetMessage] = React.useState<string | undefined>(undefined);
    const [rulesetError, setRulesetError] = React.useState<string | undefined>(undefined);
    const loadGeneration = React.useRef(0);
    const loadAbort = React.useRef<AbortController | undefined>(undefined);
    const [narrow, setNarrow] = React.useState(() => {
      try {
        return window.matchMedia('(max-width: 760px)').matches;
      } catch {
        return false;
      }
    });

    React.useEffect(() => {
      let media: MediaQueryList;
      try {
        media = window.matchMedia('(max-width: 760px)');
      } catch {
        return undefined;
      }
      const update = (): void => setNarrow(media.matches);
      update();
      media.addEventListener?.('change', update);
      return () => media.removeEventListener?.('change', update);
    }, []);

    function labelOf(prefix: string, value: unknown): string {
      if (value === undefined || value === null || value === '') return '';
      const key = `${prefix}.${value}`;
      const text = t(key);
      return text === key ? String(value) : text;
    }

    const typeLabel = (value: unknown): string => labelOf('type', value);
    const statusLabel = (value: unknown): string => labelOf('status', value);
    const priorityLabel = (value: unknown): string => labelOf('priority', value);
    const memoryLabel = (value: unknown): string => labelOf('memory', value);
    const targetLabel = (value: unknown): string => labelOf('target', value);
    const verdictLabel = (value: unknown): string => labelOf('verdict', value);
    const judgementLabel = (value: unknown): string => labelOf('judgement', value);

    function selectField(
      label: string,
      value: string | undefined,
      options: readonly SelectOption[],
      onChange: (value: string) => void,
      extra: { disabled?: boolean; portal?: boolean } = {},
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
        ...extra,
      });
    }

    const load = React.useCallback(async () => {
      const generation = ++loadGeneration.current;
      loadAbort.current?.abort();
      const controller = new AbortController();
      loadAbort.current = controller;
      try {
        const base = { headers: { accept: 'application/json' }, signal: controller.signal };
        if (tab === 'awaiting') {
          const [nextSummary, entryList, promoList, nextJudge, nextRuleset] = await Promise.all([
            fetch(`${BASE}/summary`, base).then((r) => r.json() as Promise<SummaryState>),
            fetch(`${BASE}/entries?kind=entry&status=pending&limit=10`, base).then(
              (r) => r.json() as Promise<EntryListPayload>,
            ),
            fetch(`${BASE}/entries?kind=promotion&limit=100`, base).then(
              (r) => r.json() as Promise<EntryListPayload>,
            ),
            fetch(`${BASE}/judge`, base)
              .then((r) => (r.ok ? (r.json() as Promise<JudgeState>) : undefined))
              .catch(() => undefined),
            fetch(`${BASE}/ruleset`, base)
              .then((r) => (r.ok ? (r.json() as Promise<RulesetState>) : undefined))
              .catch(() => undefined),
          ]);
          if (generation !== loadGeneration.current) return;
          setSummary(nextSummary);
          setAwaitingEntries(Array.isArray(entryList.entries) ? entryList.entries : []);
          setAwaitingPromotions(
            (Array.isArray(promoList.entries) ? promoList.entries : []).filter((row) => ['pending', 'proposed'].includes(String(row.state ?? ''))),
          );
          setRows([]);
          setRowTotal(0);
          if (nextRuleset !== undefined) setRuleset(nextRuleset);
          if (nextJudge !== undefined) {
            setJudge(nextJudge);
            setJudgeForm((current) => current ?? nextJudge.config);
          }
          setError(undefined);
          return;
        }
        const kind = tab === 'promotions' ? 'promotion' : 'entry';
        const query = new URLSearchParams({
          kind,
          limit: String(pageSize),
          offset: String(offsetFor(page, pageSize)),
        });
        if (filter.q.length > 0) query.set('q', filter.q);
        if (kind === 'entry') {
          if (filter.type.length > 0) query.set('type', filter.type);
          if (filter.memory.length > 0) query.set('memory', filter.memory);
          if (filter.status.length > 0) query.set('status', filter.status);
          if (filter.judgement.length > 0) query.set('judgement', filter.judgement);
        } else {
          if (filter.state.length > 0) query.set('state', filter.state);
          if (filter.verdict.length > 0) query.set('verdict', filter.verdict);
          if (filter.due === true) query.set('dueReview', 'true');
        }
        const [nextSummary, list, nextJudge, nextRuleset] = await Promise.all([
          fetch(`${BASE}/summary`, base).then((r) => r.json() as Promise<SummaryState>),
          fetch(`${BASE}/entries?${query.toString()}`, base).then((r) => r.json() as Promise<EntryListPayload>),
          fetch(`${BASE}/judge`, base)
            .then((r) => (r.ok ? (r.json() as Promise<JudgeState>) : undefined))
            .catch(() => undefined),
          fetch(`${BASE}/ruleset`, base)
            .then((r) => (r.ok ? (r.json() as Promise<RulesetState>) : undefined))
            .catch(() => undefined),
        ]);
        if (generation !== loadGeneration.current) return;
        setSummary(nextSummary);
        const total = Number(list.total ?? 0);
        setRows(Array.isArray(list.entries) ? list.entries : []);
        setRowTotal(total);
        // An empty page falls back to the last page that exists. The clamp lives
        // in logic.js so the panel and its Node tests share one rule.
        setPage((current) => clampPage(current, total, pageSize));
        if (nextRuleset !== undefined) setRuleset(nextRuleset);
        if (nextJudge !== undefined) {
          setJudge(nextJudge);
          setJudgeForm((current) => current ?? nextJudge.config);
        }
        setError(undefined);
      } catch (failure) {
        if (errorName(failure) === 'AbortError' || generation !== loadGeneration.current) return;
        setError(errorMessage(failure));
      } finally {
        if (generation === loadGeneration.current) setLoading(false);
      }
    }, [tab, page, pageSize, filter.q, filter.type, filter.memory, filter.status, filter.judgement, filter.state, filter.verdict, filter.due]);

    React.useEffect(() => {
      load();
      const seconds = Number(refreshSeconds) > 0 ? Number(refreshSeconds) : 30;
      const timer = setInterval(load, seconds * 1000);
      return () => {
        clearInterval(timer);
        loadAbort.current?.abort();
      };
    }, [load, refreshSeconds]);

    async function send<T = unknown>(path: string, body: unknown): Promise<T> {
      const response = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = (await response.json()) as ApiErrorPayload;
      if (!response.ok) throw new Error(payload.error?.message ?? t('requestFailed'));
      return payload as T;
    }

    async function get<T>(path: string): Promise<T> {
      const response = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json' } });
      const payload = (await response.json()) as ApiErrorPayload;
      if (!response.ok) throw new Error(payload.error?.message ?? t('requestFailed'));
      return payload as T;
    }

    async function openReview() {
      setReviewOpen(true);
      setReviewError(undefined);
      setReviewMessage(undefined);
      setReview(undefined);
      try {
        const payload = await get<ReviewState>('/review');
        setReview(payload);
      } catch (failure) {
        setReviewError(errorMessage(failure));
      }
    }

    async function openConsolidate() {
      setConsolidateOpen(true);
      setConsolidateError(undefined);
      setConsolidateMessage(undefined);
      setConsolidate(undefined);
      try {
        setConsolidate(await get<ConsolidateState>('/consolidate'));
      } catch (failure) {
        setConsolidateError(errorMessage(failure));
      }
    }

    async function mergeCluster(cluster: Cluster): Promise<void> {
      if (!window.confirm(t('confirmConsolidate'))) return;
      setConsolidateBusy(true);
      setConsolidateError(undefined);
      setConsolidateMessage(undefined);
      try {
        const ids = cluster.items.map((item) => item.id).filter((id) => id !== cluster.canonical.id);
        await send('/consolidate', { canonical: cluster.canonical.id, ids });
        setConsolidateMessage(t('consolidateDone'));
        setConsolidate(await get<ConsolidateState>('/consolidate'));
        await load();
      } catch (failure) {
        setConsolidateError(errorMessage(failure));
      } finally {
        setConsolidateBusy(false);
      }
    }

    async function refreshRuleset() {
      setRulesetError(undefined);
      try {
        setRuleset(await get<RulesetState>('/ruleset'));
      } catch (failure) {
        setRulesetError(errorMessage(failure));
      }
    }

    async function reAuditRuleset() {
      setRulesetBusy(true);
      setRulesetError(undefined);
      setRulesetMessage(undefined);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 60000);
      try {
        const response = await fetch('/api/dsh-ruleset/audit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ window_hours: Number(ruleset?.report?.windowHours ?? 720) || 720 }),
          signal: controller.signal,
        });
        const payload = (await response.json().catch(() => undefined)) as
          | (ApiErrorPayload & { ok?: boolean })
          | undefined;
        if (!response.ok || payload?.ok === false) {
          throw new Error(payload?.error?.message ?? t('httpError', { status: String(response.status) }));
        }
        setRulesetMessage(t('rulesetAudited'));
        await refreshRuleset();
      } catch (failure) {
        setRulesetError(
          errorName(failure) === 'AbortError' ? t('rulesetAuditTimeout') : errorMessage(failure),
        );
      } finally {
        clearTimeout(timer);
        setRulesetBusy(false);
      }
    }

    async function exportRuleset() {
      setRulesetBusy(true);
      setRulesetError(undefined);
      setRulesetMessage(undefined);
      try {
        const result = await send<RulesetExportPayload>('/ruleset/export', {});
        setRulesetMessage(result?.instructions ?? t('rulesetExported'));
        await refreshRuleset();
      } catch (failure) {
        setRulesetError(errorMessage(failure));
      } finally {
        setRulesetBusy(false);
      }
    }

    async function refreshReview() {
      const [nextReview, nextSummary] = await Promise.all([
        get<ReviewState>('/review'),
        get<SummaryState>('/summary'),
      ]);
      setReview(nextReview);
      setSummary(nextSummary);
      return nextReview;
    }

    async function actOnReview(item: ReviewItem, decision: string, extra: Record<string, unknown> = {}): Promise<void> {
      if (decision === 'retire' && !window.confirm(t('reviewConfirmRetire'))) return;
      setReviewBusy(true);
      setReviewError(undefined);
      setReviewMessage(undefined);
      try {
        await send('/review', { id: item.id, decision, ...extra });
        setReviewMessage(`${item.id}: ${decision === 'keep' ? t('reviewKept') : decision === 'retire' ? t('reviewRetired') : decision === 'revise' ? t('reviewRevised') : t('reviewApplied')}`);
        await refreshReview();
      } catch (failure) {
        setReviewError(errorMessage(failure));
      } finally {
        setReviewBusy(false);
      }
    }

    async function runAgentReview() {
      setReviewBusy(true);
      setReviewError(undefined);
      setReviewRun(undefined);
      try {
        const payload = await send<ReviewRunState>('/review/agent', { mode: reviewMode });
        setReviewRun(payload);
        await refreshReview();
      } catch (failure) {
        setReviewError(errorMessage(failure));
      } finally {
        setReviewBusy(false);
      }
    }

    async function save(id: string): Promise<void> {
      try {
        await send('/entry', { id, ...draft });
        setSaved(id);
        setOpen(undefined);
        setDraft(undefined);
        await load();
      } catch (failure) {
        setError(errorMessage(failure));
      }
    }

    async function remove(id: string): Promise<void> {
      try {
        await send('/entry', { id, op: 'delete' });
        setOpen(undefined);
        setDraft(undefined);
        await load();
      } catch (failure) {
        setError(errorMessage(failure));
      }
    }

    async function decide(id: string, decision: string, verdict?: string): Promise<void> {
      try {
        await send('/promotion', { id, decision, verdict });
        await load();
      } catch (failure) {
        setError(errorMessage(failure));
      }
    }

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

    async function resetPrompt(): Promise<void> {
      try {
        const payload = await send<JudgeSavePayload>('/judge', { op: 'reset-prompt' });
        setJudgeForm(payload.config);
        setJudgeSaved(true);
      } catch (failure) {
        setError(errorMessage(failure));
      }
    }

    async function testFast(): Promise<void> {
      setProbe({ pending: true });
      try {
        const payload = await send<ProbeState>('/judge', { op: 'probe-fast', fast: judgeForm?.fast });
        setProbe(payload);
      } catch (failure) {
        setProbe({ ok: false, problem: errorMessage(failure) });
      }
    }

    async function runJudge(ids?: string[]): Promise<void> {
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

    function modelKey(model: JudgeModel): string {
      return `${model.provider}/${model.id}`;
    }

    function modelsFromKeys(keys: readonly string[]): JudgeModel[] {
      return keys.map((key: string) => {
        const index = key.indexOf('/');
        return { provider: key.slice(0, index), id: key.slice(index + 1) };
      });
    }

    function setJudgeModels(keys: string[]): void {
      setJudgeSaved(false);
      setJudgeForm((current) => {
        if (current === undefined) return current;
        return { ...current, models: modelsFromKeys(keys).slice(0, 3) };
      });
    }

    function toggleDefaultModel(next: boolean): void {
      setJudgeSaved(false);
      setJudgeForm((current) => {
        if (current === undefined) return current;
        if (next) return { ...current, models: [] };
        const first = providerModelOptions[0];
        return first === undefined ? current : { ...current, models: modelsFromKeys([first.value]) };
      });
    }

    function patchFast(patch: Partial<JudgeFast>): void {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, fast: { ...current.fast, ...patch } }));
    }

    function patchEscalation(patch: Partial<JudgeEscalation>): void {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, escalation: { ...current.escalation, ...patch } }));
    }

    function patchAuto(patch: Partial<JudgeAuto>): void {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, auto: { ...current.auto, ...patch } }));
    }

    function patchPrivacy(patch: Partial<JudgePrivacy>): void {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, privacy: { ...current.privacy, ...patch } }));
    }

    function openRow(row: LearningRow): void {
      if (open === row.id) {
        setOpen(undefined);
        setDraft(undefined);
        return;
      }
      setOpen(row.id);
      setSaved(undefined);
      setDraft({
        status: row.status,
        priority: row.priority,
        memory: row.memory ?? 'lesson',
        tags: row.tags,
        summary: row.summary,
        details: row.details,
        action: row.action,
        resolution: row.resolution,
        quote: row.quote ?? '',
        session: row.session ?? '',
      });
    }

    const stats = summary?.stats;
    const promotions = tab === 'promotions' ? rows : [];
    const entries = tab === 'entries' ? rows : [];
    const approved = Array.isArray(summary?.approved) ? summary.approved : [];
    const currentMode = summary?.config?.promotion?.mode === 'agent' ? 'agent' : 'manual';
    const agentMode = currentMode === 'agent';
    const byVerdict = stats?.promotions?.byVerdict ?? {};
    const entriesClean = isEntriesClean(filter, tab);
    const acceptedActive = isStatusActive(filter, tab, 'approved');
    const pendingActive = isStatusActive(filter, tab, 'pending');
    const promotionsClean = isPromotionsClean(filter, tab);
    const dueActive = isDueActive(filter, tab);
    const awaitingActive = tab === 'awaiting';
    const awaitingCount = Number(summary?.awaiting ?? 0);

    React.useEffect(() => {
      if (tab === 'awaiting' && (agentMode || awaitingCount === 0)) setTab('entries');
    }, [tab, agentMode, awaitingCount]);

    const pendingCount = stats?.byStatus?.pending ?? 0;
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

    function updateFilter(patch: Partial<PanelFilter>): void {
      setFilter((current) => ({ ...current, ...patch }));
      setPage(1);
    }

    function applyEntries(patch: Partial<PanelFilter> = {}): void {
      setTab('entries');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter(entriesFilter(patch));
    }

    function applyPromotions(patch: Partial<PanelFilter> = {}): void {
      setTab('promotions');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter(promotionsFilter(patch));
    }

    function applyAwaiting(): void {
      setTab('awaiting');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter({ ...EMPTY_FILTER });
    }

    function switchTab(next: string): void {
      if (next === 'entries') applyEntries();
      else if (next === 'promotions') applyPromotions();
      else applyAwaiting();
    }

    function healthMeter() {
      return h(
        'div',
        { style: styles.meter },
        h('div', { style: styles.meterLabel }, t('reviewHealth')),
        h(
          'div',
          { style: { display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 } },
          ...['helped', 'neutral', 'hurt'].map((value) => {
            const active = isVerdictActive(filter, tab, value);
            return h(
              Button,
              {
                key: value,
                variant: 'ghost',
                'aria-pressed': active,
                style: {
                  ...styles.pillButton,
                  ...(active ? styles.meterActive : null),
                },
                onClick: () => (active ? applyPromotions() : applyPromotions({ verdict: value })),
              },
              `${verdictLabel(value)} ${byVerdict[value] ?? 0}`,
            );
          }),
        ),
      );
    }

    function pagination() {
      const pages = pageCount(rowTotal, pageSize);
      return h(
        'div',
        { style: styles.pagination },
        h('span', { style: styles.note }, t('pageOf', { page: String(page), pages: String(pages) }), ' · ', t('totalItems', { total: String(rowTotal) })),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' } },
          h(Button, { variant: 'outline', disabled: page <= 1, onClick: () => setPage(page - 1) }, t('previous')),
          selectField(
            t('perPage'),
            String(pageSize),
            [25, 50, 100].map((value) => ({ value: String(value), label: String(value) })),
            (value) => {
              setPageSize(Number(value));
              setPage(1);
            },
          ),
          h(Button, { variant: 'outline', disabled: page >= pages, onClick: () => setPage(page + 1) }, t('next')),
        ),
      );
    }

    function awaitingView() {
      if (agentMode || awaitingCount === 0) return h('p', { style: styles.note }, t('awaitingEmpty'));
      const compact = (row: LearningRow) =>
        h(
          'div',
          { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
          h('div', { style: { fontWeight: 500, wordBreak: 'break-word' } }, row.summary || row.pattern || row.id),
          h(
            'div',
            { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } },
            `${row.id} · ${row.area || ''} · ${statusLabel(row.type === 'promotion' ? row.state || 'pending' : row.status)}`,
          ),
        );
      return h(
        React.Fragment,
        null,
        h('h2', { style: styles.sectionTitle }, t('awaitingEntries')),
        awaitingEntries.length === 0 ? h('p', { style: styles.note }, t('awaitingEmpty')) : awaitingEntries.map(compact),
        h(Button, { variant: 'outline', onClick: () => applyEntries({ status: 'pending' }) }, t('viewAll')),
        h('h2', { style: styles.sectionTitle }, t('awaitingPromotions')),
        awaitingPromotions.length === 0 ? h('p', { style: styles.note }, t('awaitingEmpty')) : awaitingPromotions.map(compact),
        h(Button, { variant: 'outline', onClick: () => applyPromotions() }, t('viewAll')),
      );
    }

    function fieldRow(label: string, control: React.ReactNode): React.ReactElement {
      return h(
        'div',
        { style: styles.field },
        label ? h('span', { style: styles.label }, label) : null,
        control,
      );
    }

    function textInput(value: string | undefined, onChange: (value: string) => void, placeholder?: string): React.ReactElement {
      return h(Input, {
        value: value ?? '',
        placeholder: placeholder ?? '',
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
      });
    }

    function numberInput(value: number | undefined, options: NumberInputOptions): React.ReactElement {
      return h(Input, {
        type: 'number',
        style: styles.numberField,
        ...options,
        value: value ?? '',
      });
    }

    function judgeSection() {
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
            h(
              Button,
              {
                variant: 'primary',
                disabled: judgeRunning || pendingCount === 0,
                onClick: () => runJudge(),
              },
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
              h(
                'div',
                { style: styles.switchRow },
                h(
                  'span',
                  null,
                  `${t('judgeDefaultModel')}${judge?.defaultModel ? `: ${judge.defaultModel.provider}/${judge.defaultModel.model}` : ''}`,
                ),
                h(Switch, {
                  checked: usingDefaultModel,
                  onChange: toggleDefaultModel,
                  label: t('judgeUseDefault'),
                }),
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
              h(
                'div',
                { style: styles.switchRow },
                h('span', null, t('judgeFast')),
                h(Switch, {
                  checked: fastEnabled,
                  onChange: () => patchFast({ enabled: !fastEnabled }),
                  label: t('judgeFast'),
                }),
              ),
              fastEnabled
                ? h(
                    'div',
                    null,
                    h(
                      'div',
                      { style: styles.filters },
                      selectField(t('judgeKind'), fastConfig.kind, [
                        { value: 'systemone', label: 'systemone' },
                        { value: 'openai', label: 'openai' },
                      ], (value) => patchFast({ kind: value })),
                      fieldRow(t('judgeBaseURL'), textInput(fastConfig.baseURL, (value) => patchFast({ baseURL: value }), t('judgeBaseURLPlaceholder'))),
                      fieldRow(t('judgePath'), textInput(fastConfig.path, (value) => patchFast({ path: value }), t('judgePathPlaceholder'))),
                      fieldRow(t('judgeModel'), textInput(fastConfig.model, (value) => patchFast({ model: value }))),
                    ),
                    h(
                      'div',
                      { style: styles.filters },
                      fieldRow(t('judgeKeyEnv'), textInput(fastConfig.apiKeyEnv, (value) => patchFast({ apiKeyEnv: value }), t('judgeKeyEnvPlaceholder'))),
                      fieldRow(t('judgeCredential'), textInput(fastConfig.credential, (value) => patchFast({ credential: value }))),
                      fieldRow(t('judgeAuthHeader'), textInput(fastConfig.authHeader, (value) => patchFast({ authHeader: value }))),
                      fieldRow(t('judgeAuthScheme'), textInput(fastConfig.authScheme, (value) => patchFast({ authScheme: value }))),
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
                fieldRow(
                  t('escalateBelow'),
                  numberInput(escalationConfig.escalateBelow, {
                    min: 0,
                    max: 1,
                    step: 0.05,
                    onChange: (event) => patchEscalation({ escalateBelow: Number(event.target.value) }),
                  }),
                ),
                fieldRow(
                  t('applyAbove'),
                  numberInput(escalationConfig.applyAbove, {
                    min: 0,
                    max: 1,
                    step: 0.05,
                    onChange: (event) => patchEscalation({ applyAbove: Number(event.target.value) }),
                  }),
                ),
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
                  h(Switch, {
                    checked: judgeForm.auto?.enabled !== false,
                    onChange: () => patchAuto({ enabled: judgeForm.auto?.enabled === false }),
                    label: t('judgeAuto'),
                  }),
                ),
                fieldRow(
                  t('judgeAutoLimit'),
                  numberInput(judgeForm.auto?.maxPerHour ?? 20, {
                    min: 1,
                    max: 200,
                    step: 1,
                    onChange: (event) => patchAuto({ maxPerHour: Number(event.target.value) }),
                  }),
                ),
              ),

              h('h3', { style: styles.judgeSubtitle }, t('marks')),
              h('p', { style: styles.note }, t('marksHint')),
              h(
                'div',
                { style: styles.field },
                h('textarea', {
                  style: { ...styles.textarea, minHeight: 48 },
                  'aria-label': t('marks'),
                  placeholder: t('marksPlaceholder'),
                  value: (judgeForm.privacy?.markers ?? []).join('\n'),
                  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) =>
                    patchPrivacy({
                      markers: event.target.value
                        .split('\n')
                        .map((line: string) => line.trim())
                        .filter((line: string) => line.length > 0),
                    }),
                }),
              ),

              h(
                'div',
                { style: styles.actions },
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

    function reviewItem(item: ReviewItem): React.ReactElement {
      const verdict = reviewVerdicts[item.id] ?? 'neutral';
      const edit = reviewEdits[item.id] ?? item.rule;
      return h(
        'div',
        { key: item.id, style: { ...styles.detail, marginBottom: 10 } },
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start', ...(narrow ? { flexDirection: 'column' } : {}) } },
          h(
            'div',
            null,
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' } },
              h('span', { style: styles.pill }, statusLabel(item.state || 'applied')),
              h('span', { style: styles.mono }, item.id),
              h('span', { style: styles.mono }, item.pattern || ''),
              item.due ? h('span', { style: styles.pill }, t('reviewDue')) : null,
              item.private ? h('span', { style: styles.pill }, t('reviewPrivate')) : null,
            ),
            h('div', { style: { marginTop: 4, wordBreak: 'break-word' } }, item.rule || '—'),
            h(
              'div',
              { style: { ...styles.note, ...styles.mono, wordBreak: 'break-word' } },
              `${item.target ? targetLabel(item.target) : '—'} ${item.path || '—'}${item.pathInferred ? ` (${t('reviewInferred')})` : ''}`,
            ),
            item.check ? h('div', { style: { ...styles.note, ...styles.mono } }, t('reviewCheck', { check: String(item.check) })) : null,
          ),
        ),
        h(
          'div',
          { style: { ...styles.note, marginTop: 6 } },
          h('strong', null, `${t('reviewChecks')}: `),
          item.checks?.length ? item.checks.join(' · ') : t('reviewNoIssues'),
        ),
        item.entry
          ? h(
              'div',
              { style: { ...styles.note, ...styles.mono } },
              `${t('reviewEvidence')}: ${item.entry.id} ${item.entry.status} ${item.entry.count}x ${item.entry.last}`,
            )
          : null,
        h(
          'div',
          { style: { ...styles.filters, marginTop: 8, alignItems: 'flex-end' } },
          selectField(t('verdict'), verdict, [
            { value: 'helped', label: t('reviewHelped') },
            { value: 'neutral', label: t('reviewNeutral') },
            { value: 'hurt', label: t('reviewHurt') },
          ], (value) => setReviewVerdicts({ ...reviewVerdicts, [item.id]: value })),
          h(
            Button,
            { variant: 'outline', disabled: reviewBusy, onClick: () => actOnReview(item, 'keep', { verdict }) },
            t('reviewKeep'),
          ),
          item.state === 'approved'
            ? h(
                Button,
                { variant: 'primary', disabled: reviewBusy, onClick: () => actOnReview(item, 'apply') },
                t('reviewApply'),
              )
            : null,
          h(
            Button,
            { variant: 'outline', style: styles.dangerText, disabled: reviewBusy, onClick: () => actOnReview(item, 'retire') },
            t('reviewRetire'),
          ),
        ),
        h(
          'div',
          { style: { marginTop: 6 } },
          h('textarea', {
            style: { ...styles.textarea, minHeight: 54 },
            'aria-label': t('reviewRule'),
            value: edit,
            onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) =>
              setReviewEdits({ ...reviewEdits, [item.id]: event.target.value }),
          }),
          h(
            Button,
            { variant: 'outline', disabled: reviewBusy, onClick: () => actOnReview(item, 'revise', { rule: edit }), style: { marginTop: 4 } },
            t('reviewRevise'),
          ),
        ),
      );
    }

    function reviewSection() {
      if (!reviewOpen) return null;
      const items = Array.isArray(review?.items) ? review.items : [];
      const counts = review?.summary ?? {};
      const maxPerRun = summary?.config?.review?.maxPerRun ?? 5;
      return h(
        'div',
        { style: { ...styles.detail, marginBottom: 16 } },
        h(
          'div',
          { style: { ...styles.head, marginBottom: 8, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
          h(
            'div',
            null,
            h('h2', { style: { ...styles.sectionTitle, margin: 0 } }, t('reviewTitle')),
            h(
              'p',
              { style: styles.note },
              t('reviewSummary', {
                total: String(counts.total ?? 0),
                due: String(counts.due ?? 0),
                duplicate: String(counts.duplicate ?? 0),
                missing: String(counts.missing ?? 0),
              }),
            ),
          ),
          h(
            'div',
            { style: { ...styles.toolbarRow, alignItems: 'flex-end' } },
            selectField(t('reviewMode'), reviewMode, [
              { value: 'manual', label: t('reviewManual') },
              { value: 'agent', label: t('reviewAgent') },
            ], setReviewMode),
            reviewMode === 'agent'
              ? h(
                  Button,
                  { variant: 'primary', disabled: reviewBusy, onClick: runAgentReview },
                  reviewBusy ? t('reviewRunning') : t('reviewRun'),
                )
              : null,
            h(Button, { variant: 'outline', onClick: () => setReviewOpen(false) }, t('reviewClose')),
          ),
        ),
        h('p', { style: styles.note }, t(reviewMode === 'agent' ? 'reviewAgentHint' : 'reviewManualHint')),
        reviewMode === 'agent' ? h('p', { style: styles.note }, t('reviewCost', { count: String(maxPerRun) })) : null,
        reviewError ? h('div', { style: { ...styles.error, marginBottom: 8 } }, reviewError) : null,
        reviewMessage ? h('div', { style: { ...styles.banner, marginBottom: 8 } }, reviewMessage) : null,
        reviewRun
          ? h(
              'div',
              { style: { ...styles.detail, marginBottom: 10 } },
              h('strong', null, t('reviewAgentResult')),
              reviewRun.note ? h('div', { style: styles.note }, reviewRun.note) : null,
              (reviewRun.results ?? []).map((result) =>
                h(
                  'div',
                  { key: result.id, style: { ...styles.note, ...styles.mono } },
                  `${result.id}: ${result.decision ?? t('reviewDecisionError')} ${result.confidence !== undefined ? result.confidence.toFixed(2) : ''} ${
                    result.applied ? '✓' : t('reviewStaged')
                  } ${result.reason ?? result.problem ?? ''}`,
                ),
              ),
            )
          : null,
        items.length === 0 ? h('p', { style: styles.note }, t('reviewEmpty')) : items.map((item) => reviewItem(item)),
      );
    }

    function rulesetSection() {
      if (ruleset === undefined) return null;
      if (ruleset.enabled === false) return null;
      const report = ruleset.report;
      const reportRows = Array.isArray(report?.rows) ? report.rows : [];
      const reportSummary = report?.summary ?? {};
      const rulesetStatusLabel = (value: string): string => {
        const labels: Record<string, string> = {
          pass: t('rulesetPass'),
          violation: t('rulesetViolation'),
          warn: t('rulesetWarn'),
          stat: t('rulesetStat'),
          unknown: t('rulesetUnknown'),
        };
        return labels[value] ?? value;
      };
      const statusColor = (value: string): string =>
        value === 'violation' ? 'var(--dsw-alias-state-error-primary)' : value === 'warn' ? 'var(--dsw-alias-state-warning-primary)' : 'var(--dsw-alias-label-secondary)';
      const rowDetail = (row: RulesetRow): string =>
        row.status === 'unknown' && /未声明谓词|semantic 规则/.test(String(row.detail ?? '')) ? t('rulesetNoPredicate') : row.detail || '';
      return h(
        'div',
        { style: { ...styles.judgeCard, marginBottom: 16 } },
        h(
          'div',
          { style: { ...styles.head, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch', gap: 8 } : {}) } },
          h(
            'div',
            null,
            h('h2', { style: { ...styles.sectionTitle, margin: '0 0 4px' } }, t('rulesetTitle')),
            h('p', { style: styles.note }, ruleset.available ? t('rulesetIntro') : t('rulesetMissing')),
          ),
          h(
            'div',
            { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
            h(Button, { variant: 'outline', disabled: rulesetBusy, onClick: reAuditRuleset }, t('rulesetAuditNow')),
            h(Button, { variant: 'outline', onClick: refreshRuleset }, t('rulesetRefresh')),
            h(Button, { variant: 'outline', disabled: rulesetBusy, onClick: exportRuleset }, t('rulesetExport')),
          ),
        ),
        ruleset.available
          ? h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } },
              ...['pass', 'violation', 'warn', 'stat', 'unknown'].map((status) =>
                h(
                  'span',
                  { key: status, style: { ...styles.pill, color: statusColor(status) } },
                  `${rulesetStatusLabel(status)}: ${Number(reportSummary[status] ?? 0)}`,
                ),
              ),
            )
          : null,
        ruleset.available
          ? h(
              'div',
              { style: { ...styles.note, marginTop: 6 } },
              h(
                'span',
                {
                  style: {
                    ...styles.pill,
                    color: ruleset.stale ? 'var(--dsw-alias-state-warning-primary)' : 'var(--dsw-alias-label-secondary)',
                  },
                },
                ruleset.stale ? t('rulesetStale') : t('rulesetFresh'),
              ),
              ruleset.sidecar ? ` ${t('rulesetSidecar')}` : '',
            )
          : null,
        report?.at
          ? h('div', { style: { ...styles.note, ...styles.mono, marginTop: 6 } }, `${t('rulesetLast')}: ${new Date(report.at).toLocaleString()}`)
          : null,
        rulesetError ? h('div', { style: { ...styles.error, marginTop: 8 } }, rulesetError) : null,
        rulesetMessage ? h('div', { style: { ...styles.banner, marginTop: 8 } }, rulesetMessage) : null,
        reportRows.length > 0
          ? h(
              Button,
              { variant: 'outline', size: 'sm', onClick: () => setRulesetOpen((value) => !value), style: { marginTop: 8 } },
              rulesetOpen ? t('rulesetHide') : t('rulesetDetails'),
            )
          : null,
        rulesetOpen && reportRows.length > 0
          ? h(
              'div',
              { style: { maxHeight: 360, overflow: 'auto', marginTop: 8 } },
              reportRows.map((row) =>
                h(
                  'div',
                  { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                    h('strong', { style: { fontWeight: 500 } }, row.title || row.id),
                    h('span', { style: { ...styles.pill, color: statusColor(row.status) } }, rulesetStatusLabel(row.status)),
                  ),
                  h(
                    'div',
                    { style: { ...styles.note, ...styles.mono, wordBreak: 'break-word' } },
                    `${row.id} · ${Number(row.hits ?? 0)}/${Number(row.base ?? 0)} · ${rowDetail(row)}`,
                  ),
                ),
              ),
            )
          : null,
        ruleset.available && reportRows.length === 0 ? h('p', { style: styles.note }, t('rulesetNoRules')) : null,
      );
    }

    function consolidateSection() {
      if (!consolidateOpen) return null;
      const clusters = Array.isArray(consolidate?.clusters) ? consolidate.clusters : [];
      const conflicts = Array.isArray(consolidate?.conflicts) ? consolidate.conflicts : [];
      return h(
        'div',
        { style: { ...styles.detail, marginBottom: 16 } },
        h(
          'div',
          { style: { ...styles.head, marginBottom: 8, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
          h(
            'div',
            null,
            h('h2', { style: { ...styles.sectionTitle, margin: 0 } }, t('consolidateTitle')),
            h('p', { style: styles.note }, t('consolidateIntro')),
          ),
          h(Button, { variant: 'outline', onClick: () => setConsolidateOpen(false) }, t('consolidateClose')),
        ),
        consolidateError ? h('div', { style: { ...styles.error, marginBottom: 8 } }, consolidateError) : null,
        consolidateMessage ? h('div', { style: { ...styles.banner, marginBottom: 8 } }, consolidateMessage) : null,
        consolidate === undefined ? h('p', { style: styles.note }, t('settingsLoading')) : null,
        consolidate !== undefined && clusters.length === 0
          ? h('p', { style: styles.note }, t('consolidateEmpty'))
          : clusters.map((cluster) =>
              h(
                'div',
                { key: cluster.id, style: { ...styles.detail, marginBottom: 10 } },
                h(
                  'div',
                  { style: { display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' } },
                  h(
                    'div',
                    null,
                    h('div', { style: { fontWeight: 500, wordBreak: 'break-word' } }, cluster.canonical.summary || cluster.canonical.id),
                    h(
                      'div',
                      { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } },
                      `${cluster.canonical.id} · ${memoryLabel(cluster.canonical.memory)} · ${t('consolidateEntries', { count: String(cluster.size) })}`,
                    ),
                  ),
                  h(
                    Button,
                    {
                      variant: 'primary',
                      disabled: consolidateBusy,
                      onClick: () => mergeCluster(cluster),
                    },
                    t('consolidateMerge'),
                  ),
                ),
                cluster.items
                  .filter((item) => item.id !== cluster.canonical.id)
                  .map((item) =>
                    h(
                      'div',
                      { key: item.id, style: { ...styles.note, ...styles.mono, wordBreak: 'break-word' } },
                      `${item.id} · ${memoryLabel(item.memory)} · ${item.count}x · ${t('consolidateSimilarity')} ${item.similarity.toFixed(2)}`,
                    ),
                  ),
              ),
            ),
        conflicts.length > 0
          ? h(
              'div',
              { style: { ...styles.banner, marginTop: 8 } },
              h('strong', null, t('consolidateConflict')),
              conflicts.map((conflict) =>
                h(
                  'div',
                  { key: `${conflict.a.id}-${conflict.b.id}`, style: { ...styles.note, ...styles.mono } },
                  `${conflict.a.id} ↔ ${conflict.b.id}: ${conflict.a.action} / ${conflict.b.action}`,
                ),
              ),
            )
          : null,
      );
    }

    const meterCards = [
      ...(agentMode ? [] : [meter(t('awaiting'), awaitingCount, { active: awaitingActive, onClick: applyAwaiting })]),
      meter(t('entries'), stats?.entriesTotal ?? stats?.total, { active: entriesClean, onClick: () => applyEntries() }),
      meter(t(agentMode ? 'acceptedStatus' : 'approvedStatus'), stats?.byStatus?.approved ?? 0, {
        active: acceptedActive,
        onClick: () => (acceptedActive ? applyEntries() : applyEntries({ status: 'approved' })),
      }),
      meter(t('pending'), stats?.byStatus?.pending ?? 0, {
        active: pendingActive,
        onClick: () => (pendingActive ? applyEntries() : applyEntries({ status: 'pending' })),
      }),
      meter(t('promotions'), stats?.promotions?.total ?? 0, { active: promotionsClean, onClick: () => applyPromotions() }),
      meter(t('dueReview'), stats?.promotions?.due ?? 0, {
        active: dueActive,
        onClick: () => (dueActive ? applyPromotions() : applyPromotions({ due: true })),
      }),
      healthMeter(),
    ];

    function tabLabel(label: string, count: number, active: boolean): React.ReactElement {
      return h(
        'span',
        { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
        h('span', null, label),
        h('span', { style: { ...styles.pill, ...(active ? styles.meterActive : null) } }, String(count)),
      );
    }

    const panelTabs = [
      {
        value: 'entries',
        label: tabLabel(t('entries'), stats?.entriesTotal ?? stats?.total ?? 0, tab === 'entries'),
        id: 'self-improvement-tab-entries',
        panelId: 'self-improvement-panel-entries',
      },
      {
        value: 'promotions',
        label: tabLabel(t('promotions'), stats?.promotions?.total ?? 0, tab === 'promotions'),
        id: 'self-improvement-tab-promotions',
        panelId: 'self-improvement-panel-promotions',
      },
      ...(!agentMode && awaitingCount > 0
        ? [
            {
              value: 'awaiting',
              label: tabLabel(t('awaiting'), awaitingCount, tab === 'awaiting'),
              id: 'self-improvement-tab-awaiting',
              panelId: 'self-improvement-panel-awaiting',
            },
          ]
        : []),
    ];
    const activeTab = panelTabs.find((item) => item.value === tab) ?? panelTabs[0]!;

    function searchBox() {
      return h(
        'div',
        { style: narrow ? { width: '100%' } : styles.searchField },
        h(Input, {
          type: 'search',
          style: { width: narrow ? 220 : 300 },
          placeholder: t('searchPlaceholder'),
          value: filter.q,
          onChange: (event) => updateFilter({ q: event.target.value }),
          'aria-label': t('search'),
        }),
      );
    }

    function entriesFilters() {
      return h(
        'div',
        { style: styles.filters },
        searchBox(),
        selectField(t('type'), filter.type, [
          { value: '', label: t('allTypes') },
          ...['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment', 'tool-error'].map((value) => ({
            value,
            label: typeLabel(value),
          })),
        ], (value) => updateFilter({ type: value })),
        selectField(t('memory'), filter.memory, [
          { value: '', label: t('allMemories') },
          ...['lesson', 'directive', 'failure', 'profile'].map((value) => ({
            value,
            label: memoryLabel(value),
          })),
        ], (value) => updateFilter({ memory: value })),
        selectField(t('status'), filter.status, [
          { value: '', label: t('allStatuses') },
          ...['pending', 'approved', 'resolved', 'promoted', 'wont-fix'].map((value) => ({
            value,
            label: statusLabel(value),
          })),
        ], (value) => updateFilter({ status: value })),
        selectField(t('judgeVerdict'), filter.judgement, [
          { value: '', label: t('judgeAllVerdicts') },
          ...['promote', 'keep', 'deny', 'needs-evidence'].map((value) => ({
            value,
            label: judgementLabel(value),
          })),
        ], (value) => updateFilter({ judgement: value })),
      );
    }

    function promotionsFilters() {
      return h(
        'div',
        { style: styles.filters },
        searchBox(),
        selectField(t('status'), filter.state, [
          { value: '', label: t('allStates') },
          ...['pending', 'proposed', 'approved', 'applied', 'rejected', 'verified'].map((value) => ({
            value,
            label: statusLabel(value),
          })),
        ], (value) => updateFilter({ state: value })),
        selectField(t('verdict'), filter.verdict, [
          { value: '', label: t('allPromotionVerdicts') },
          ...['helped', 'neutral', 'hurt'].map((value) => ({
            value,
            label: verdictLabel(value),
          })),
        ], (value) => updateFilter({ verdict: value })),
        h(
          'div',
          { style: { ...styles.switchRow, margin: 0 } },
          h('span', null, t('dueOnly')),
          h(Switch, {
            checked: filter.due === true,
            onChange: (next) => updateFilter({ due: next }),
            label: t('dueOnly'),
          }),
        ),
      );
    }

    function entriesPane() {
      const filtered = filter.q.length > 0 || filter.type.length > 0 || filter.memory.length > 0 || filter.status.length > 0 || filter.judgement.length > 0;
      return h(
        React.Fragment,
        null,
        entriesFilters(),
        h(
          'div',
          { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 8 } },
          h(
            Button,
            { variant: 'outline', onClick: openConsolidate, style: narrow ? { width: '100%' } : undefined },
            t('consolidateButton'),
          ),
        ),
        consolidateOpen ? consolidateSection() : null,
        entries.length === 0
          ? h('p', { style: styles.note }, filtered ? t('emptyFiltered') : t('empty'))
          : h(
              'table',
              { style: { ...styles.table, ...(narrow ? { tableLayout: 'fixed' } : {}) } },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', { style: { ...styles.th, ...(narrow ? { width: 78 } : {}) } }, t('type')),
                  h('th', { style: styles.th }, t('summary')),
                  h('th', { style: { ...styles.th, ...(narrow ? { width: 104 } : {}) } }, t('pattern')),
                  narrow ? null : h('th', { style: styles.th }, t('seen')),
                  narrow ? null : h('th', { style: styles.th }, t('last')),
                  narrow ? null : h('th', { style: styles.th }, t('judgeVerdict')),
                  narrow ? null : h('th', { style: styles.th }, t('status')),
                ),
              ),
              h(
                'tbody',
                null,
                entries.map((row) =>
                  h(
                    React.Fragment,
                    { key: row.id },
                    h(
                      'tr',
                      {
                        style: styles.row,
                        tabIndex: 0,
                        role: 'button',
                        onClick: () => openRow(row),
                        onKeyDown: (event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openRow(row);
                          }
                        },
                      },
                      h(
                        'td',
                        { style: { ...styles.td, ...(narrow ? { width: 78 } : {}) } },
                        h('span', { style: styles.pill }, typeLabel(row.type)),
                      ),
                      h(
                        'td',
                        { style: styles.td },
                        h('div', null, row.summary),
                        h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)', wordBreak: 'break-word' } }, `${row.id} · ${row.area}${row.memory && row.memory !== 'lesson' ? ` · ${memoryLabel(row.memory)}` : ''}`),
                        narrow
                          ? h(
                              'div',
                              { style: { ...styles.note, margin: '4px 0 0' } },
                              `${row.count}x · ${row.last}${row.memory && row.memory !== 'lesson' ? ` · ${memoryLabel(row.memory)}` : ''}`,
                              row.judgement ? ` · ${judgementLabel(row.judgement)}` : '',
                              ' ',
                              h('span', { style: styles.pill }, statusLabel(row.status)),
                            )
                          : null,
                      ),
                      h(
                        'td',
                        { style: { ...styles.td, ...styles.mono, ...(narrow ? { width: 104, wordBreak: 'break-word' } : {}) } },
                        row.pattern || '—',
                      ),
                      narrow ? null : h('td', { style: styles.td }, String(row.count)),
                      narrow ? null : h('td', { style: { ...styles.td, ...styles.mono } }, row.last),
                      narrow
                        ? null
                        : h(
                            'td',
                            { style: styles.td },
                            row.judgement
                              ? h('span', { style: styles.pill }, `${judgementLabel(row.judgement)} ${row.confidence ?? ''}`.trim())
                              : h('span', { style: { ...styles.note } }, '—'),
                            row.decidedBy ? h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } }, row.decidedBy) : null,
                          ),
                      narrow
                        ? null
                        : h(
                            'td',
                            { style: styles.td },
                            h('span', { style: styles.pill }, statusLabel(row.status)),
                            saved === row.id ? h('span', { style: { ...styles.pill, marginLeft: 6 } }, t('saved')) : null,
                          ),
                    ),
                    open === row.id && draft !== undefined
                      ? h(
                          'tr',
                          { key: `${row.id}-detail` },
                          h(
                            'td',
                            { colSpan: narrow ? 3 : 7, style: styles.td },
                            h(
                              'div',
                              { style: styles.detail },
                              h('div', { style: { ...styles.mono, marginBottom: 8 } }, `${row.file} · ${row.scope} · ${row.source}`),
                              field(t, 'summary', textarea(draft.summary, (value) => setDraft({ ...draft, summary: value }))),
                              field(t, 'details', textarea(draft.details, (value) => setDraft({ ...draft, details: value }))),
                              field(t, 'action', textarea(draft.action, (value) => setDraft({ ...draft, action: value }))),
                              field(
                                t,
                                'resolution',
                                textarea(draft.resolution, (value) => setDraft({ ...draft, resolution: value }), 40),
                              ),
                              row.judged
                                ? h(
                                    'div',
                                    { style: { ...styles.banner, marginBottom: 10 } },
                                    h(
                                      'div',
                                      { style: styles.mono },
                                      `${row.judgement} · ${row.confidence} · ${t('judgeDecidedBy')} ${row.decidedBy || row.judge || '—'} · ${row.judged}`,
                                    ),
                                    row.judgeReason ? h('p', { style: { margin: '4px 0 0' } }, row.judgeReason) : null,
                                  )
                                : null,
                              h(
                                'div',
                                { style: styles.filters },
                                selectField(
                                  t('status'),
                                  draft.status,
                                  ['pending', 'approved', 'resolved', 'promoted', 'wont-fix'].map((value) => ({ value, label: statusLabel(value) })),
                                  (value) => setDraft({ ...draft, status: value }),
                                ),
                                selectField(
                                  t('priority'),
                                  draft.priority,
                                  ['low', 'medium', 'high', 'critical'].map((value) => ({ value, label: priorityLabel(value) })),
                                  (value) => setDraft({ ...draft, priority: value }),
                                ),
                                selectField(
                                  t('memory'),
                                  draft.memory,
                                  ['lesson', 'directive', 'failure', 'profile'].map((value) => ({ value, label: memoryLabel(value) })),
                                  (value) => setDraft({ ...draft, memory: value }),
                                ),
                              ),
                              field(t, 'quote', textarea(draft.quote ?? '', (value) => setDraft({ ...draft, quote: value }))),
                              h(
                                'div',
                                { style: { ...styles.note, ...styles.mono, margin: '0 0 8px' } },
                                `${t('session')}: ${draft.session || '—'}`,
                              ),
                              h(
                                'div',
                                { style: styles.actions },
                                h(Button, { variant: 'primary', onClick: () => save(row.id) }, t('save')),
                                h(
                                  Button,
                                  {
                                    variant: 'outline',
                                    disabled: judgeBusy,
                                    onClick: () => runJudge([row.id]),
                                  },
                                  t('judgeThis'),
                                ),
                                h(
                                  Button,
                                  {
                                    variant: 'outline',
                                    style: styles.dangerText,
                                    onClick: () => {
                                      if (window.confirm(t('confirmRemove'))) remove(row.id);
                                    },
                                  },
                                  t('remove'),
                                ),
                                h(
                                  Button,
                                  { variant: 'outline', onClick: () => openRow(row) },
                                  t('close'),
                                ),
                              ),
                            ),
                          ),
                        )
                      : null,
                  ),
                ),
              ),
            ),
        pagination(),
      );
    }

    function promotionsPane() {
      const filtered = filter.q || filter.state || filter.verdict || filter.due;
      return h(
        React.Fragment,
        null,
        promotionsFilters(),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
          h('h2', { style: styles.sectionTitle }, t('promotions')),
          (stats?.promotions?.total ?? 0) > 0
            ? h(Button, { variant: 'outline', onClick: openReview, style: narrow ? { width: '100%' } : undefined }, t('reviewAccepted'))
            : null,
        ),
        reviewOpen ? reviewSection() : null,
        agentMode ? h('p', { style: styles.note }, t('promotionsHint')) : null,
        promotions.length === 0
          ? h('p', { style: styles.note }, t(filtered ? 'promotionsEmpty' : agentMode ? 'noPromotionsAgent' : 'noPromotions'))
          : h(
              'table',
              { style: { ...styles.table, ...(narrow ? { tableLayout: 'fixed' } : {}) } },
              h(
                'thead',
                null,
                h(
                  'tr',
                  null,
                  h('th', { style: styles.th }, t('state')),
                  narrow ? null : h('th', { style: styles.th }, t('pattern')),
                  narrow ? null : h('th', { style: styles.th }, t('target')),
                  h('th', { style: styles.th }, t('action')),
                  narrow ? null : h('th', { style: styles.th }, t('verdict')),
                ),
              ),
              h(
                'tbody',
                null,
                promotions.map((row) =>
                  h(
                    'tr',
                    { key: row.id },
                    h(
                      'td',
                      { style: { ...styles.td, ...(narrow ? { width: 82 } : {}) } },
                      h('span', { style: styles.pill }, statusLabel(row.state || 'pending')),
                    ),
                    narrow
                      ? null
                      : h(
                          'td',
                          { style: styles.td },
                          h('div', { style: styles.mono }, row.pattern || '—'),
                          h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } }, row.id),
                        ),
                    narrow ? null : h('td', { style: { ...styles.td, ...styles.mono } }, row.target ? targetLabel(row.target) : '—'),
                    h(
                      'td',
                      { style: { ...styles.td, ...(narrow ? { wordBreak: 'break-word' } : {}) } },
                      row.summary || row.action || '—',
                      narrow
                        ? h(
                            'div',
                            { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)', marginTop: 4, wordBreak: 'break-word' } },
                            `${row.pattern || '—'} · ${row.target || '—'} · ${row.id}`,
                          )
                        : null,
                      narrow && row.verdict
                        ? h('div', { style: { marginTop: 4 } }, h('span', { style: styles.pill }, verdictLabel(row.verdict)))
                        : null,
                      narrow && !agentMode
                        ? h(
                            'div',
                            { style: { ...styles.actions, marginTop: 6 } },
                            row.state === 'pending' || row.state === 'proposed'
                              ? h(Button, { variant: 'outline', size: 'sm', onClick: () => decide(row.id, 'approve') }, t('approve'))
                              : null,
                            row.state === 'pending' || row.state === 'proposed'
                              ? h(Button, { variant: 'outline', size: 'sm', onClick: () => decide(row.id, 'reject') }, t('reject'))
                              : null,
                            row.state === 'applied'
                              ? h(Button, { variant: 'outline', size: 'sm', onClick: () => decide(row.id, 'verify', 'helped') }, t('verify'))
                              : null,
                          )
                        : null,
                    ),
                    narrow
                      ? null
                      : h(
                          'td',
                          { style: styles.td },
                          row.verdict ? h('span', { style: styles.pill }, verdictLabel(row.verdict)) : null,
                          agentMode
                            ? null
                            : h(
                                'div',
                                { style: styles.actions },
                                row.state === 'pending' || row.state === 'proposed'
                                  ? h(Button, { variant: 'outline', size: 'sm', onClick: () => decide(row.id, 'approve') }, t('approve'))
                                  : null,
                                row.state === 'pending' || row.state === 'proposed'
                                  ? h(Button, { variant: 'outline', size: 'sm', onClick: () => decide(row.id, 'reject') }, t('reject'))
                                  : null,
                                row.state === 'applied'
                                  ? h(Button, { variant: 'outline', size: 'sm', onClick: () => decide(row.id, 'verify', 'helped') }, t('verify'))
                                  : null,
                              ),
                        ),
                  ),
                ),
              ),
            ),
        pagination(),
      );
    }

    return h(
      'div',
      { style: { ...styles.page, ...(narrow ? { padding: '14px 14px 32px' } : {}) }, 'data-self-improvement-panel': true },
      h(
        'div',
        { style: { ...styles.head, ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
        h(
          'div',
          null,
          h('h1', { style: styles.title }, t('title')),
          h('p', { style: styles.sub }, t(agentMode ? 'agentSubtitle' : 'subtitle')),
          stats === undefined
            ? null
            : h('p', { style: { ...styles.sub, ...styles.mono } }, `${t('store')}: ${stats.dir}`),
        ),
        h(
          'div',
          { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
          loading ? h('span', { style: styles.pill }, t('indexing')) : null,
          h(Button, { variant: 'outline', onClick: load }, t('refresh')),
          h(
            Tooltip,
            { label: t('pluginSettings'), side: 'bottom' },
            h(Button, {
              variant: 'ghost',
              'aria-label': t('pluginSettings'),
              'data-plugin-settings-shortcut': true,
              icon: h(IconSettingsOutlineRegular, { size: 18 }),
              onClick: () => {
                setSettingsError(undefined);
                let opened = false;
                try {
                  opened = typeof openSettings === 'function' && openSettings() === true;
                } catch {
                  opened = false;
                }
                if (!opened) setSettingsError(t('settingsUnavailable'));
              },
            }),
          ),
        ),
      ),

      settingsError === undefined
        ? null
        : h('div', { style: { ...styles.error, marginBottom: 12 } }, settingsError),

      error === undefined
        ? null
        : h(
            'div',
            { style: styles.error },
            h('strong', null, t('errorTitle')),
            h('p', { style: { margin: '4px 0 0' } }, error),
            h(Button, { variant: 'outline', onClick: load, style: { marginTop: 8 } }, t('retry')),
          ),

      stats === undefined
        ? null
        : judgeSection(),

      rulesetSection(),

      stats === undefined
        ? null
        : h('div', { style: styles.meters }, ...meterCards),

      activeTab.value !== 'promotions' || agentMode || approved.length === 0
        ? null
        : h(
            'div',
            { style: styles.banner },
            `${t('approvedBanner')} ${approved.map((row) => row.id).join(', ')}`,
          ),

      h(
        'div',
        { style: styles.segmented },
        h(SegmentedTabs, {
          items: panelTabs,
          value: activeTab.value,
          onChange: switchTab,
          label: t('panelTabs'),
        }),
      ),

      h(
        'div',
        { role: 'tabpanel', id: activeTab.panelId, 'aria-labelledby': activeTab.id },
        activeTab.value === 'entries' ? entriesPane() : activeTab.value === 'promotions' ? promotionsPane() : awaitingView(),
      ),

      h('p', { style: styles.note }, t('privacy')),
      h('p', { style: styles.note }, t('footer')),
    );
  }

  function meter(label: string, value: number | undefined, options: MeterOptions = {}): React.ReactElement {
    const active = options.active === true;
    return h(
      Button,
      {
        variant: 'ghost',
        'aria-pressed': active,
        style: { ...styles.meter, ...(active ? styles.meterActive : {}) },
        onClick: options.onClick,
      },
      h('div', { style: styles.meterLabel }, label),
      h('div', { style: styles.meterValue }, String(value ?? 0)),
    );
  }

  return Panel;
}
