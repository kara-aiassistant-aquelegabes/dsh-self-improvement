import type * as React from 'react';
import { BASE, styles } from './data.js';
import { errorMessage, errorName } from './shared.js';
import {
  EMPTY_FILTER, clampPage, offsetFor, entriesFilter, promotionsFilter,
  isEntriesClean, isPromotionsClean, isStatusActive, isDueActive,
} from './logic.js';
import { healthMeter, meter } from './panel-shared.js';
import { entriesPane } from './panel-entries.js';
import { awaitingView, promotionsPane } from './panel-promotions.js';
import { judgeSection, runJudge } from './panel-judge.js';
import { consolidateSection, openConsolidate, openReview, reviewSection } from './panel-review.js';
import { rulesetSection } from './panel-ruleset.js';
import type {
  ApiErrorPayload, ConsolidateState, EntryDraft, EntryListPayload, JudgeConfig, JudgeRunResult,
  JudgeState, LearningRow, PanelDeps, PanelFilter, PanelProps, PanelSharedDeps, ProbeState,
  ReviewRunState, ReviewState, RulesetCandidate, RulesetState, SummaryState,
} from './types.js';
import type { RulesetSuggestion } from './panel-types.js';

/** Build the self-improvement panel component from its injected host dependencies. */
export function createPanel({ React, h, ui, SearchableSelect, SearchableMultiSelect }: PanelDeps): (
  props: PanelProps,
) => React.ReactElement {
  const { Button, Tooltip, SegmentedTabs, IconSettingsOutlineRegular } = ui;

  /** Render the self-improvement panel with its summary meters, tabs and entries, promotions and awaiting views. */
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
    const [rulesetCandidates, setRulesetCandidates] = React.useState<RulesetCandidate[] | undefined>(undefined);
    const [rulesetSuggestion, setRulesetSuggestion] = React.useState<{ candidateId: string; suggestion: RulesetSuggestion } | undefined>(undefined);
    const [rulesetCheckBusy, setRulesetCheckBusy] = React.useState(false);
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
      try { media = window.matchMedia('(max-width: 760px)'); } catch { return undefined; }
      /** Sync the narrow layout flag from the current media query match. */
      const update = (): void => setNarrow(media.matches);
      update();
      media.addEventListener?.('change', update);
      return () => media.removeEventListener?.('change', update);
    }, []);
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
            fetch(`${BASE}/entries?kind=entry&status=pending&limit=10`, base).then((r) => r.json() as Promise<EntryListPayload>),
            fetch(`${BASE}/entries?kind=promotion&limit=100`, base).then((r) => r.json() as Promise<EntryListPayload>),
            fetch(`${BASE}/judge`, base).then((r) => (r.ok ? (r.json() as Promise<JudgeState>) : undefined)).catch(() => undefined),
            fetch(`${BASE}/ruleset`, base).then((r) => (r.ok ? (r.json() as Promise<RulesetState>) : undefined)).catch(() => undefined),
          ]);
          if (generation !== loadGeneration.current) return;
          setSummary(nextSummary);
          setAwaitingEntries(Array.isArray(entryList.entries) ? entryList.entries : []);
          setAwaitingPromotions((Array.isArray(promoList.entries) ? promoList.entries : []).filter((row) => ['pending', 'proposed'].includes(String(row.state ?? ''))));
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
        const query = new URLSearchParams({ kind, limit: String(pageSize), offset: String(offsetFor(page, pageSize)) });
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
          fetch(`${BASE}/judge`, base).then((r) => (r.ok ? (r.json() as Promise<JudgeState>) : undefined)).catch(() => undefined),
          fetch(`${BASE}/ruleset`, base).then((r) => (r.ok ? (r.json() as Promise<RulesetState>) : undefined)).catch(() => undefined),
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
    /** POST a JSON body to a panel endpoint and return the parsed payload, throwing on an error response. */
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

    /** GET a JSON payload from a panel endpoint, throwing on an error response. */
    async function get<T>(path: string): Promise<T> {
      const response = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json' } });
      const payload = (await response.json()) as ApiErrorPayload;
      if (!response.ok) throw new Error(payload.error?.message ?? t('requestFailed'));
      return payload as T;
    }

    const sharedDeps: PanelSharedDeps = { React, h, ui, t, SearchableSelect, SearchableMultiSelect };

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
    /** Merge a filter patch into the current filter and reset paging to the first page. */
    function updateFilter(patch: Partial<PanelFilter>): void {
      setFilter((current) => ({ ...current, ...patch }));
      setPage(1);
    }

    /** Switch to the entries tab with a fresh filter built from the patch and no open row. */
    function applyEntries(patch: Partial<PanelFilter> = {}): void {
      setTab('entries');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter(entriesFilter(patch));
    }

    /** Switch to the promotions tab with a fresh filter built from the patch and no open row. */
    function applyPromotions(patch: Partial<PanelFilter> = {}): void {
      setTab('promotions');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter(promotionsFilter(patch));
    }

    /** Switch to the awaiting tab with the empty filter and no open row. */
    function applyAwaiting(): void {
      setTab('awaiting');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter({ ...EMPTY_FILTER });
    }

    /** Switch to the named tab, applying that tab's default filter. */
    function switchTab(next: string): void {
      if (next === 'entries') applyEntries();
      else if (next === 'promotions') applyPromotions();
      else applyAwaiting();
    }
    const meterCards = [
      ...(agentMode ? [] : [meter(sharedDeps, t('awaiting'), awaitingCount, { active: awaitingActive, onClick: applyAwaiting })]),
      meter(sharedDeps, t('entries'), stats?.entriesTotal ?? stats?.total, { active: entriesClean, onClick: () => applyEntries() }),
      meter(sharedDeps, t(agentMode ? 'acceptedStatus' : 'approvedStatus'), stats?.byStatus?.approved ?? 0, { active: acceptedActive, onClick: () => (acceptedActive ? applyEntries() : applyEntries({ status: 'approved' })) }),
      meter(sharedDeps, t('pending'), stats?.byStatus?.pending ?? 0, { active: pendingActive, onClick: () => (pendingActive ? applyEntries() : applyEntries({ status: 'pending' })) }),
      meter(sharedDeps, t('promotions'), stats?.promotions?.total ?? 0, { active: promotionsClean, onClick: () => applyPromotions() }),
      meter(sharedDeps, t('dueReview'), stats?.promotions?.due ?? 0, { active: dueActive, onClick: () => (dueActive ? applyPromotions() : applyPromotions({ due: true })) }),
      healthMeter(sharedDeps, { filter, tab, byVerdict, applyPromotions }),
    ];
    /** Render a tab label with its count pill, highlighted while the tab is active. */
    function tabLabel(label: string, count: number, active: boolean): React.ReactElement {
      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h('span', null, label), h('span', { style: { ...styles.pill, ...(active ? styles.meterActive : null) } }, String(count)));
    }

    const panelTabs = [
      { value: 'entries', label: tabLabel(t('entries'), stats?.entriesTotal ?? stats?.total ?? 0, tab === 'entries'),
        id: 'self-improvement-tab-entries', panelId: 'self-improvement-panel-entries' },
      { value: 'promotions', label: tabLabel(t('promotions'), stats?.promotions?.total ?? 0, tab === 'promotions'),
        id: 'self-improvement-tab-promotions', panelId: 'self-improvement-panel-promotions' },
      ...(!agentMode && awaitingCount > 0
        ? [
            { value: 'awaiting', label: tabLabel(t('awaiting'), awaitingCount, tab === 'awaiting'),
              id: 'self-improvement-tab-awaiting', panelId: 'self-improvement-panel-awaiting' },
          ]
        : []),
    ];
    const activeTab = panelTabs.find((item) => item.value === tab) ?? panelTabs[0]!;

    const judgeProps = {
      judge, judgeForm, judgeOpen, promptOpen, judgeSaved, judgeBusy, probe, judgeResult, summary, narrow,
      setJudgeOpen, setPromptOpen, setJudgeSaved, setJudgeForm, setProbe, send, get, load, setJudge, setJudgeResult, setJudgeBusy, setError,
    };
    const reviewProps = {
      reviewOpen, review, reviewMode, reviewBusy, reviewRun, reviewMessage, reviewError, reviewEdits, reviewVerdicts,
      consolidateOpen, consolidate, consolidateBusy, consolidateError, consolidateMessage, narrow, summary,
      setReviewOpen, setReview, setReviewMode, setReviewError, setReviewMessage, setReviewRun, setReviewBusy, setReviewEdits, setReviewVerdicts,
      setConsolidateOpen, setConsolidate, setConsolidateBusy, setConsolidateError, setConsolidateMessage,
      send, get, load, setSummary,
    };
    const entriesProps = {
      entries, filter, narrow, page, pageSize, rowTotal, open, draft, saved, judgeBusy,
      setPage, setPageSize, setOpen, setDraft, setSaved, send, load, setError, updateFilter,
      openConsolidate: () => openConsolidate(sharedDeps, reviewProps),
      runJudge: (ids?: string[]) => runJudge(sharedDeps, judgeProps, ids),
      consolidateSection: () => consolidateSection(sharedDeps, reviewProps),
    };
    const promotionsProps = {
      promotions, filter, narrow, page, pageSize, rowTotal, agentMode, promotionsTotal: stats?.promotions?.total ?? 0,
      setPage, setPageSize, updateFilter, send, load, setError,
      openReview: () => openReview(sharedDeps, reviewProps),
      reviewSection: () => reviewSection(sharedDeps, reviewProps),
    };
    const awaitingProps = { agentMode, awaitingCount, awaitingEntries, awaitingPromotions, applyEntries, applyPromotions };
    const rulesetProps = {
      ruleset, rulesetOpen, rulesetBusy, rulesetMessage, rulesetError, narrow,
      candidates: rulesetCandidates, suggestion: rulesetSuggestion, checkBusy: rulesetCheckBusy,
      setRuleset, setRulesetOpen, setRulesetBusy, setRulesetMessage, setRulesetError,
      setRulesetCandidates, setRulesetSuggestion, setRulesetCheckBusy, get, send,
    };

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
            h(Button, { variant: 'ghost', 'aria-label': t('pluginSettings'), 'data-plugin-settings-shortcut': true, icon: h(IconSettingsOutlineRegular, { size: 18 }),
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
        : judgeSection(sharedDeps, judgeProps),

      rulesetSection(sharedDeps, rulesetProps),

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
        activeTab.value === 'entries' ? entriesPane(sharedDeps, entriesProps) : activeTab.value === 'promotions' ? promotionsPane(sharedDeps, promotionsProps) : awaitingView(sharedDeps, awaitingProps),
      ),

      h('p', { style: styles.note }, t('privacy')),
      h('p', { style: styles.note }, t('footer')),
    );
  }

  return Panel;
}
