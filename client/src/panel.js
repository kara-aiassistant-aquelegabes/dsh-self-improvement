import {
  BASE, en, ptBR, styles, translate, sidebar,
  TYPE_LABEL, TYPE_LABEL_PT, STATUS_LABELS, TARGET_LABELS, MEMORY_LABELS, VERDICT_LABELS, JUDGEMENT_LABELS,
} from './data.js';
import { createShared } from './shared.js';
import { EMPTY_FILTER, pageCount, clampPage, offsetFor, entriesFilter, promotionsFilter, isEntriesClean, isPromotionsClean, isStatusActive, isDueActive, isVerdictActive } from './logic.js';

export function createPanel({ React, h }) {
  const { select, languageControl, modeControl } = createShared(h);
  function Panel({ t: hostT, refreshSeconds, openSettings }) {
    const [summary, setSummary] = React.useState(undefined);
    const [rows, setRows] = React.useState([]);
    const [error, setError] = React.useState(undefined);
    const [loading, setLoading] = React.useState(true);
    const [filter, setFilter] = React.useState({ ...EMPTY_FILTER });
    const [tab, setTab] = React.useState('entries');
    const [page, setPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(25);
    const [rowTotal, setRowTotal] = React.useState(0);
    const [awaitingEntries, setAwaitingEntries] = React.useState([]);
    const [awaitingPromotions, setAwaitingPromotions] = React.useState([]);
    const [open, setOpen] = React.useState(undefined);
    const [draft, setDraft] = React.useState(undefined);
    const [saved, setSaved] = React.useState(undefined);
    const [language, setLanguage] = React.useState(undefined);
    const [languageSaved, setLanguageSaved] = React.useState(undefined);
    const [modeSaved, setModeSaved] = React.useState(undefined);
    const [judge, setJudge] = React.useState(undefined);
    const [judgeForm, setJudgeForm] = React.useState(undefined);
    const [judgeOpen, setJudgeOpen] = React.useState(false);
    const [promptOpen, setPromptOpen] = React.useState(false);
    const [judgeBusy, setJudgeBusy] = React.useState(false);
    const [judgeResult, setJudgeResult] = React.useState(undefined);
    const [judgeSaved, setJudgeSaved] = React.useState(false);
    const [probe, setProbe] = React.useState(undefined);
    const [reviewOpen, setReviewOpen] = React.useState(false);
    const [review, setReview] = React.useState(undefined);
    const [reviewMode, setReviewMode] = React.useState('manual');
    const [reviewBusy, setReviewBusy] = React.useState(false);
    const [reviewRun, setReviewRun] = React.useState(undefined);
    const [reviewMessage, setReviewMessage] = React.useState(undefined);
    const [reviewError, setReviewError] = React.useState(undefined);
    const [reviewEdits, setReviewEdits] = React.useState({});
    const [reviewVerdicts, setReviewVerdicts] = React.useState({});
    const [consolidateOpen, setConsolidateOpen] = React.useState(false);
    const [consolidate, setConsolidate] = React.useState(undefined);
    const [consolidateBusy, setConsolidateBusy] = React.useState(false);
    const [consolidateError, setConsolidateError] = React.useState(undefined);
    const [consolidateMessage, setConsolidateMessage] = React.useState(undefined);
    const [ruleset, setRuleset] = React.useState(undefined);
    const [rulesetOpen, setRulesetOpen] = React.useState(false);
    const [rulesetBusy, setRulesetBusy] = React.useState(false);
    const [rulesetMessage, setRulesetMessage] = React.useState(undefined);
    const [rulesetError, setRulesetError] = React.useState(undefined);
    const loadGeneration = React.useRef(0);
    const loadAbort = React.useRef(undefined);
    const [narrow, setNarrow] = React.useState(() => {
      try {
        return window.matchMedia('(max-width: 760px)').matches;
      } catch {
        return false;
      }
    });

    React.useEffect(() => {
      let media;
      try {
        media = window.matchMedia('(max-width: 760px)');
      } catch {
        return undefined;
      }
      const update = () => setNarrow(media.matches);
      update();
      media.addEventListener?.('change', update);
      return () => media.removeEventListener?.('change', update);
    }, []);

    // The panel follows the plugin's own language setting, not the host UI
    // locale. The selector writes `language`; the same value is what the tool
    // descriptions and the skill use, so the two cannot disagree.
    const uiLanguage = language ?? summary?.config?.language ?? 'en';
    const portuguese = /^pt(-|$)/i.test(String(uiLanguage));
    const dictionary = portuguese ? ptBR : en;
    const t = (key, vars) => translate(dictionary, key, vars);
    const typeLabel = (value) => (portuguese ? TYPE_LABEL_PT : TYPE_LABEL)[value] ?? value;
    const statusLabel = (value) => (portuguese ? STATUS_LABELS.pt : STATUS_LABELS.en)[value] ?? value;
    const verdictLabel = (value) => (portuguese ? VERDICT_LABELS.pt : VERDICT_LABELS.en)[value] ?? value;
    const judgementLabel = (value) => (portuguese ? JUDGEMENT_LABELS.pt : JUDGEMENT_LABELS.en)[value] ?? value;
    const memoryLabel = (value) => (portuguese ? MEMORY_LABELS.pt : MEMORY_LABELS.en)[value] ?? value;
    const targetLabel = (value) => (portuguese ? TARGET_LABELS.pt : TARGET_LABELS.en)[value] ?? value;
    void hostT;

    const load = React.useCallback(async () => {
      const generation = ++loadGeneration.current;
      loadAbort.current?.abort();
      const controller = new AbortController();
      loadAbort.current = controller;
      try {
        const base = { headers: { accept: 'application/json' }, signal: controller.signal };
        if (tab === 'awaiting') {
          const [nextSummary, entryList, promoList, nextJudge, nextRuleset] = await Promise.all([
            fetch(`${BASE}/summary`, base).then((r) => r.json()),
            fetch(`${BASE}/entries?kind=entry&status=pending&limit=10`, base).then((r) => r.json()),
            fetch(`${BASE}/entries?kind=promotion&limit=100`, base).then((r) => r.json()),
            fetch(`${BASE}/judge`, base).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined),
            fetch(`${BASE}/ruleset`, base).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined),
          ]);
          if (generation !== loadGeneration.current) return;
          sidebar.label = /^pt(-|$)/i.test(String(nextSummary?.config?.language ?? 'en')) ? ptBR.panel : en.panel;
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
          fetch(`${BASE}/summary`, base).then((r) => r.json()),
          fetch(`${BASE}/entries?${query.toString()}`, base).then((r) => r.json()),
          fetch(`${BASE}/judge`, base).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined),
          fetch(`${BASE}/ruleset`, base).then((r) => (r.ok ? r.json() : undefined)).catch(() => undefined),
        ]);
        if (generation !== loadGeneration.current) return;
        sidebar.label = /^pt(-|$)/i.test(String(nextSummary?.config?.language ?? 'en')) ? ptBR.panel : en.panel;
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
        if (failure?.name === 'AbortError' || generation !== loadGeneration.current) return;
        setError(String(failure?.message ?? failure));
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

    async function send(path, body) {
      const response = await fetch(`${BASE}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? 'request failed');
      return payload;
    }

    async function get(path) {
      const response = await fetch(`${BASE}${path}`, { headers: { accept: 'application/json' } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? 'request failed');
      return payload;
    }

    async function openReview() {
      setReviewOpen(true);
      setReviewError(undefined);
      setReviewMessage(undefined);
      setReview(undefined);
      try {
        const payload = await get('/review');
        setReview(payload);
      } catch (failure) {
        setReviewError(String(failure?.message ?? failure));
      }
    }

    async function openConsolidate() {
      setConsolidateOpen(true);
      setConsolidateError(undefined);
      setConsolidateMessage(undefined);
      setConsolidate(undefined);
      try {
        setConsolidate(await get('/consolidate'));
      } catch (failure) {
        setConsolidateError(String(failure?.message ?? failure));
      }
    }

    async function mergeCluster(cluster) {
      if (!window.confirm(t('confirmConsolidate'))) return;
      setConsolidateBusy(true);
      setConsolidateError(undefined);
      setConsolidateMessage(undefined);
      try {
        const ids = cluster.items.map((item) => item.id).filter((id) => id !== cluster.canonical.id);
        await send('/consolidate', { canonical: cluster.canonical.id, ids });
        setConsolidateMessage(t('consolidateDone'));
        setConsolidate(await get('/consolidate'));
        await load();
      } catch (failure) {
        setConsolidateError(String(failure?.message ?? failure));
      } finally {
        setConsolidateBusy(false);
      }
    }

    async function refreshRuleset() {
      setRulesetError(undefined);
      try {
        setRuleset(await get('/ruleset'));
      } catch (failure) {
        setRulesetError(String(failure?.message ?? failure));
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
        const payload = await response.json().catch(() => undefined);
        if (!response.ok || payload?.ok === false) {
          throw new Error(payload?.error?.message ?? `HTTP ${response.status}`);
        }
        setRulesetMessage(t('rulesetAudited'));
        await refreshRuleset();
      } catch (failure) {
        setRulesetError(
          failure?.name === 'AbortError' ? 'A auditoria demorou mais de 60 segundos e foi cancelada.' : String(failure?.message ?? failure),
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
        const result = await send('/ruleset/export', {});
        setRulesetMessage(result?.instructions ?? t('rulesetExported'));
        await refreshRuleset();
      } catch (failure) {
        setRulesetError(String(failure?.message ?? failure));
      } finally {
        setRulesetBusy(false);
      }
    }

    async function refreshReview() {
      const [nextReview, nextSummary] = await Promise.all([get('/review'), get('/summary')]);
      setReview(nextReview);
      setSummary(nextSummary);
      return nextReview;
    }

    async function actOnReview(item, decision, extra = {}) {
      if (decision === 'retire' && !window.confirm(t('reviewConfirmRetire'))) return;
      setReviewBusy(true);
      setReviewError(undefined);
      setReviewMessage(undefined);
      try {
        await send('/review', { id: item.id, decision, ...extra });
        setReviewMessage(`${item.id}: ${decision === 'keep' ? t('reviewKept') : decision === 'retire' ? t('reviewRetired') : decision === 'revise' ? t('reviewRevised') : t('reviewApplied')}`);
        await refreshReview();
      } catch (failure) {
        setReviewError(String(failure?.message ?? failure));
      } finally {
        setReviewBusy(false);
      }
    }

    async function runAgentReview() {
      setReviewBusy(true);
      setReviewError(undefined);
      setReviewRun(undefined);
      try {
        const payload = await send('/review/agent', { mode: reviewMode });
        setReviewRun(payload);
        await refreshReview();
      } catch (failure) {
        setReviewError(String(failure?.message ?? failure));
      } finally {
        setReviewBusy(false);
      }
    }

    async function save(id) {
      try {
        await send('/entry', { id, ...draft });
        setSaved(id);
        setOpen(undefined);
        setDraft(undefined);
        await load();
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    async function applyLanguage(next) {
      setError(undefined);
      setLanguageSaved(undefined);
      try {
        const payload = await send('/language', { language: next });
        setLanguage(payload.language);
        setLanguageSaved(payload.language);
        await load();
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    async function applyMode(next) {
      setError(undefined);
      setModeSaved(undefined);
      try {
        const payload = await send('/mode', { mode: next });
        setModeSaved(payload.mode);
        await load();
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    async function remove(id) {
      try {
        await send('/entry', { id, op: 'delete' });
        setOpen(undefined);
        setDraft(undefined);
        await load();
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    async function decide(id, decision, verdict) {
      try {
        await send('/promotion', { id, decision, verdict });
        await load();
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    async function saveJudge() {
      if (judgeForm === undefined) return;
      setJudgeSaved(false);
      try {
        const payload = await send('/judge', {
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
        setError(String(failure?.message ?? failure));
      }
    }

    async function resetPrompt() {
      try {
        const payload = await send('/judge', { op: 'reset-prompt' });
        setJudgeForm(payload.config);
        setJudgeSaved(true);
      } catch (failure) {
        setError(String(failure?.message ?? failure));
      }
    }

    async function testFast() {
      setProbe({ pending: true });
      try {
        const payload = await send('/judge', { op: 'probe-fast', fast: judgeForm?.fast });
        setProbe(payload);
      } catch (failure) {
        setProbe({ ok: false, problem: String(failure?.message ?? failure) });
      }
    }

    async function runJudge(ids) {
      setJudgeBusy(true);
      setJudgeResult(undefined);
      try {
        const payload = await send('/judge', { op: 'run', ids });
        if (payload.started !== true) {
          setJudgeResult(payload);
          await load();
          return;
        }
        setJudgeResult({ ...payload, judging: true });
        const deadline = Date.now() + 15 * 60 * 1000;
        while (Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          const next = await get('/judge');
          setJudge(next);
          if (next.running !== true) {
            setJudgeResult(next.lastResult ?? { ok: true, judged: [], skipped: [], errors: [] });
            await load();
            return;
          }
        }
        setJudgeResult({ ok: false, problem: 'the judgment is still running; refresh to see the result' });
      } catch (failure) {
        setJudgeResult({ ok: false, problem: String(failure?.message ?? failure) });
        try {
          await load();
        } catch {
          // The page can still show the error without the refreshed status.
        }
      } finally {
        setJudgeBusy(false);
      }
    }

    function toggleModel(provider, id) {
      setJudgeSaved(false);
      setJudgeForm((current) => {
        if (current === undefined) return current;
        const exists = current.models.some((model) => model.provider === provider && model.id === id);
        const models = exists
          ? current.models.filter((model) => !(model.provider === provider && model.id === id))
          : current.models.length >= 3
            ? current.models
            : [...current.models, { provider, id }];
        return { ...current, models };
      });
    }

    function patchFast(patch) {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, fast: { ...current.fast, ...patch } }));
    }

    function patchEscalation(patch) {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, escalation: { ...current.escalation, ...patch } }));
    }

    function patchAuto(patch) {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, auto: { ...current.auto, ...patch } }));
    }

    function patchPrivacy(patch) {
      setJudgeSaved(false);
      setJudgeForm((current) => (current === undefined ? current : { ...current, privacy: { ...current.privacy, ...patch } }));
    }

    function openRow(row) {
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

    function updateFilter(patch) {
      setFilter((current) => ({ ...current, ...patch }));
      setPage(1);
    }

    function applyEntries(patch = {}) {
      setTab('entries');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter(entriesFilter(patch));
    }

    function applyPromotions(patch = {}) {
      setTab('promotions');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter(promotionsFilter(patch));
    }

    function applyAwaiting() {
      setTab('awaiting');
      setPage(1);
      setOpen(undefined);
      setDraft(undefined);
      setFilter({ ...EMPTY_FILTER });
    }

    function switchTab(next) {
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
              'button',
              {
                type: 'button',
                style: {
                  ...styles.pill,
                  ...(active ? styles.meterActive : null),
                  cursor: 'pointer',
                  color: 'inherit',
                  fontFamily: 'inherit',
                  background: 'transparent',
                },
                'aria-pressed': active,
                onClick: () => (active ? applyPromotions() : applyPromotions({ verdict: value })),
              },
              `${verdictLabel(value)} ${byVerdict[value] ?? 0}`,
            );
          }),
        ),
      );
    }

    function tabButton(id, label, count) {
      const active = tab === id;
      return h(
        'button',
        {
          type: 'button',
          style: { ...styles.tab, ...(active ? styles.tabActive : null) },
          role: 'tab',
          'aria-selected': active,
          'aria-pressed': active,
          onClick: () => switchTab(id),
        },
        label,
        count === undefined ? null : h('span', { style: { ...styles.pill, marginLeft: 6, ...(active ? styles.meterActive : null) } }, String(count)),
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
          { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
          h('button', { type: 'button', style: styles.button, disabled: page <= 1, onClick: () => setPage(page - 1) }, t('previous')),
          select(
            { ...styles.input, minWidth: 82, width: 96 },
            [['25', '25'], ['50', '50'], ['100', '100']],
            String(pageSize),
            (value) => {
              setPageSize(Number(value));
              setPage(1);
            },
            t('perPage'),
          ),
          h('span', { style: styles.note }, t('perPage')),
          h('button', { type: 'button', style: styles.button, disabled: page >= pages, onClick: () => setPage(page + 1) }, t('next')),
        ),
      );
    }

    function awaitingView() {
      if (agentMode || awaitingCount === 0) return h('p', { style: styles.note }, t('awaitingEmpty'));
      const compact = (row) =>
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
        h('button', { type: 'button', style: styles.button, onClick: () => applyEntries({ status: 'pending' }) }, t('viewAll')),
        h('h2', { style: styles.sectionTitle }, t('awaitingPromotions')),
        awaitingPromotions.length === 0 ? h('p', { style: styles.note }, t('awaitingEmpty')) : awaitingPromotions.map(compact),
        h('button', { type: 'button', style: styles.button, onClick: () => applyPromotions() }, t('viewAll')),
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
    const pendingCount = stats?.byStatus?.pending ?? 0;
    const judgeModels = (judge?.resolved?.models ?? []).map((model) => `${model.provider}/${model.id}`);
    const usingDefault = judge?.resolved?.source === 'default';
    const filterInput = narrow ? { ...styles.input, width: '100%', minWidth: 0 } : styles.input;
    const maxBatch = Math.max(1, Number(judge?.limits?.maxEntriesPerRun ?? summary?.config?.judge?.maxEntriesPerRun ?? 5));
    const batchCount = Math.min(pendingCount, maxBatch);
    const judgeRunning = judgeBusy || judge?.running === true;
    const modelCount = Math.max(1, judgeForm?.models?.length ?? 0);
    const fastEnabled = judgeForm?.fast?.enabled === true;

    function fieldRow(label, control) {
      return h('label', { style: styles.field }, h('span', { style: styles.label }, label), control);
    }

    function textInput(value, onChange, placeholder) {
      return h('input', {
        style: styles.input,
        value: value ?? '',
        placeholder: placeholder ?? '',
        onChange: (event) => onChange(event.target.value),
      });
    }

    function judgeSection() {
      if (judge === undefined || judgeForm === undefined) return null;
      const saved = judgeSaved ? h('span', { style: { ...styles.pill, marginLeft: 8 } }, t('judgeSaved')) : null;
      const status = usingDefault
        ? `${t('judgeDefaultModel')}: ${judgeModels[0] ?? '—'}`
        : judgeModels.length > 0
          ? judgeModels.join(', ')
          : t('judgeNoModel');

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
            h('p', { style: styles.note }, status, saved),
            judge?.log?.length > 0
              ? h(
                  'p',
                  { style: styles.note },
                  t('judgeLastRun', {
                    fast: String(judge.log.filter((line) => line.stage === 'fast').length),
                    escalated: String(judge.log.filter((line) => line.stage === 'text').length),
                    errors: String(judge.log.filter((line) => line.result === 'error').length),
                  }),
                )
              : h('p', { style: styles.note }, t('judgeNone')),
          ),
          h(
            'div',
            { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            h('button', { type: 'button', style: styles.button, onClick: () => setJudgeOpen(!judgeOpen) }, judgeOpen ? t('judgeClose') : t('judgeOpen')),
            h(
              'button',
              {
                type: 'button',
                style: { ...styles.button, ...styles.buttonPrimary },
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
              judgeResult.judging === true
                ? t('judgeRunning')
                : judgeResult.ok === false
                  ? judgeResult.problem
                  : (judgeResult.judged ?? [])
                      .map((item) => `${item.id}: ${item.verdict} ${item.applied ? '✓' : '(not applied)'}`)
                      .concat((judgeResult.skipped ?? []).map((item) => `${item.id}: skipped`))
                      .concat((judgeResult.errors ?? []).map((item) => `${item.id}: error (${item.problem})`))
                      .join(' · ') || '—',
            ),

        judgeOpen
          ? h(
              'div',
              { style: styles.judgeBody },
              h('h3', { style: styles.judgeSubtitle }, t('judgeModelList')),
              h('p', { style: styles.note }, t('judgeModelHint')),
              h(
                'div',
                { style: styles.modelList },
                h(
                  'label',
                  { style: styles.modelRow },
                  h('input', {
                    type: 'checkbox',
                    checked: (judgeForm.models ?? []).length === 0,
                    onChange: () => {
                      setJudgeSaved(false);
                      setJudgeForm({ ...judgeForm, models: [] });
                    },
                  }),
                  h('span', null, `${t('judgeDefaultModel')}${judge?.defaultModel ? `: ${judge.defaultModel.provider}/${judge.defaultModel.model}` : ''}`),
                ),
                (judge?.providers ?? []).map((provider) =>
                  h(
                    'div',
                    { key: provider.id },
                    h('div', { style: { ...styles.label, marginTop: 6 } }, provider.name),
                    provider.problem !== undefined
                      ? h('div', { style: styles.note }, provider.problem)
                      : null,
                    (provider.models ?? []).map((model) =>
                      h(
                        'label',
                        { key: `${provider.id}/${model.id}`, style: styles.modelRow },
                        h('input', {
                          type: 'checkbox',
                          checked: (judgeForm.models ?? []).some((item) => item.provider === provider.id && item.id === model.id),
                          onChange: () => toggleModel(provider.id, model.id),
                        }),
                        h('span', { style: styles.mono }, `${provider.id}/${model.id}`),
                        h('span', { style: { ...styles.note, marginLeft: 6 } }, model.name),
                      ),
                    ),
                  ),
                ),
              ),

              h('h3', { style: styles.judgeSubtitle }, t('judgeFast')),
              h('p', { style: styles.note }, t('judgeFastHint')),
              h(
                'label',
                { style: { ...styles.modelRow, marginBottom: 8 } },
                h('input', {
                  type: 'checkbox',
                  checked: fastEnabled,
                  onChange: () => patchFast({ enabled: !fastEnabled }),
                }),
                h('span', null, t('judgeFast')),
              ),
              fastEnabled
                ? h(
                    'div',
                    null,
                    h(
                      'div',
                      { style: styles.filters },
                      fieldRow(
                        t('judgeKind'),
                        select(styles.input, [['systemone', 'systemone'], ['openai', 'openai']], judgeForm.fast.kind, (value) => patchFast({ kind: value })),
                      ),
                      fieldRow(t('judgeBaseURL'), textInput(judgeForm.fast.baseURL, (value) => patchFast({ baseURL: value }), 'https://…')),
                      fieldRow(t('judgePath'), textInput(judgeForm.fast.path, (value) => patchFast({ path: value }), '/chat/completions')),
                      fieldRow(t('judgeModel'), textInput(judgeForm.fast.model, (value) => patchFast({ model: value }))),
                    ),
                    h(
                      'div',
                      { style: styles.filters },
                      fieldRow(t('judgeKeyEnv'), textInput(judgeForm.fast.apiKeyEnv, (value) => patchFast({ apiKeyEnv: value }), 'MY_API_KEY')),
                      fieldRow(t('judgeCredential'), textInput(judgeForm.fast.credential, (value) => patchFast({ credential: value }))),
                      fieldRow(t('judgeAuthHeader'), textInput(judgeForm.fast.authHeader, (value) => patchFast({ authHeader: value }))),
                      fieldRow(t('judgeAuthScheme'), textInput(judgeForm.fast.authScheme, (value) => patchFast({ authScheme: value }))),
                    ),
                    h(
                      'div',
                      { style: styles.actions },
                      h(
                        'button',
                        { type: 'button', style: styles.button, onClick: testFast, disabled: probe?.pending === true },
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
                fieldRow(t('escalateBelow'), h('input', {
                  style: styles.input,
                  type: 'number',
                  min: 0,
                  max: 1,
                  step: 0.05,
                  value: judgeForm.escalation.escalateBelow,
                  onChange: (event) => patchEscalation({ escalateBelow: Number(event.target.value) }),
                })),
                fieldRow(t('applyAbove'), h('input', {
                  style: styles.input,
                  type: 'number',
                  min: 0,
                  max: 1,
                  step: 0.05,
                  value: judgeForm.escalation.applyAbove,
                  onChange: (event) => patchEscalation({ applyAbove: Number(event.target.value) }),
                })),
              ),

              h('h3', { style: styles.judgeSubtitle }, t('judgeAuto')),
              h('p', { style: styles.note }, t('judgeAutoHint')),
              h(
                'div',
                { style: styles.filters },
                h(
                  'label',
                  { style: styles.modelRow },
                  h('input', {
                    type: 'checkbox',
                    checked: judgeForm.auto?.enabled !== false,
                    onChange: () => patchAuto({ enabled: judgeForm.auto?.enabled === false }),
                  }),
                  h('span', null, t('judgeAuto')),
                ),
                fieldRow(t('judgeAutoLimit'), h('input', {
                  style: styles.input,
                  type: 'number',
                  min: 1,
                  max: 200,
                  step: 1,
                  value: judgeForm.auto?.maxPerHour ?? 20,
                  onChange: (event) => patchAuto({ maxPerHour: Number(event.target.value) }),
                })),
              ),

              h('h3', { style: styles.judgeSubtitle }, t('marks')),
              h('p', { style: styles.note }, t('marksHint')),
              fieldRow(
                '',
                h('textarea', {
                  style: { ...styles.textarea, minHeight: 48 },
                  placeholder: t('marksPlaceholder'),
                  value: (judgeForm.privacy?.markers ?? []).join('\n'),
                  onChange: (event) =>
                    patchPrivacy({ markers: event.target.value.split('\n').map((line) => line.trim()).filter((line) => line.length > 0) }),
                }),
              ),

              h(
                'div',
                { style: styles.actions },
                h('button', { type: 'button', style: styles.button, onClick: () => setPromptOpen(!promptOpen) }, t('judgePrompt')),
                h('span', { style: styles.pill }, judgeForm.prompt === null ? t('judgePromptDefault') : t('judgePromptCustom')),
                h('button', { type: 'button', style: styles.button, onClick: resetPrompt }, t('judgeRestore')),
                h('button', { type: 'button', style: { ...styles.button, ...styles.buttonPrimary }, onClick: saveJudge }, t('judgeSave')),
              ),
              promptOpen
                ? h('textarea', {
                    style: { ...styles.textarea, minHeight: 220 },
                    value: judgeForm.prompt ?? judge?.defaultPrompt ?? '',
                    onChange: (event) => {
                      setJudgeSaved(false);
                      setJudgeForm({ ...judgeForm, prompt: event.target.value });
                    },
                  })
                : null,
            )
          : null,
      );
    }

    function reviewItem(item) {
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
              `${item.target ? targetLabel(item.target) : '—'} ${item.path || '—'}${item.pathInferred ? ' (inferred)' : ''}`,
            ),
            item.check ? h('div', { style: { ...styles.note, ...styles.mono } }, `check: ${item.check}`) : null,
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
          { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, alignItems: 'center' } },
          h('span', { style: styles.note }, t('reviewDecision')),
          select(
            styles.input,
            [
              ['helped', t('reviewHelped')],
              ['neutral', t('reviewNeutral')],
              ['hurt', t('reviewHurt')],
            ],
            verdict,
            (value) => setReviewVerdicts({ ...reviewVerdicts, [item.id]: value }),
          ),
          h(
            'button',
            { type: 'button', style: styles.button, disabled: reviewBusy, onClick: () => actOnReview(item, 'keep', { verdict }) },
            t('reviewKeep'),
          ),
          item.state === 'approved'
            ? h(
                'button',
                { type: 'button', style: { ...styles.button, ...styles.buttonPrimary }, disabled: reviewBusy, onClick: () => actOnReview(item, 'apply') },
                t('reviewApply'),
              )
            : null,
          h(
            'button',
            { type: 'button', style: { ...styles.button, ...styles.buttonDanger }, disabled: reviewBusy, onClick: () => actOnReview(item, 'retire') },
            t('reviewRetire'),
          ),
        ),
        h(
          'div',
          { style: { marginTop: 6 } },
          h('textarea', {
            style: { ...styles.textarea, minHeight: 54 },
            value: edit,
            onChange: (event) => setReviewEdits({ ...reviewEdits, [item.id]: event.target.value }),
          }),
          h(
            'button',
            { type: 'button', style: { ...styles.button, marginTop: 4 }, disabled: reviewBusy, onClick: () => actOnReview(item, 'revise', { rule: edit }) },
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
            { style: { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' } },
            h('span', { style: styles.note }, t('reviewMode')),
            select(
              filterInput,
              [
                ['manual', t('reviewManual')],
                ['agent', t('reviewAgent')],
              ],
              reviewMode,
              setReviewMode,
            ),
            reviewMode === 'agent'
              ? h(
                  'button',
                  { type: 'button', style: { ...styles.button, ...styles.buttonPrimary }, disabled: reviewBusy, onClick: runAgentReview },
                  reviewBusy ? t('reviewRunning') : t('reviewRun'),
                )
              : null,
            h('button', { type: 'button', style: styles.button, onClick: () => setReviewOpen(false) }, t('reviewClose')),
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
                  `${result.id}: ${result.decision ?? 'error'} ${result.confidence !== undefined ? result.confidence.toFixed(2) : ''} ${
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
      const rows = Array.isArray(report?.rows) ? report.rows : [];
      const summary = report?.summary ?? {};
      const statusLabel = (value) =>
        ({ pass: t('rulesetPass'), violation: t('rulesetViolation'), warn: t('rulesetWarn'), stat: t('rulesetStat'), unknown: t('rulesetUnknown') })[value] ?? value;
      const statusColor = (value) =>
        value === 'violation' ? 'var(--dsw-alias-state-error-primary)' : value === 'warn' ? 'var(--dsw-alias-state-warning-primary)' : 'var(--dsw-alias-label-secondary)';
      const rowDetail = (row) =>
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
            h('button', { type: 'button', style: styles.button, disabled: rulesetBusy, onClick: reAuditRuleset }, t('rulesetAuditNow')),
            h('button', { type: 'button', style: styles.button, onClick: refreshRuleset }, t('rulesetRefresh')),
            h(
              'button',
              { type: 'button', style: styles.button, disabled: rulesetBusy, onClick: exportRuleset },
              t('rulesetExport'),
            ),
          ),
        ),
        ruleset.available
          ? h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 } },
              ...['pass', 'violation', 'warn', 'stat', 'unknown'].map((status) =>
                h(
                  'span',
                  { style: { ...styles.pill, color: statusColor(status) } },
                  `${statusLabel(status)}: ${Number(summary[status] ?? 0)}`,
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
          ? h('div', { style: { ...styles.note, ...styles.mono, marginTop: 6 } }, `${t('rulesetLast')}: ${new Date(report.at).toLocaleString(portuguese ? 'pt-BR' : 'en')}`)
          : null,
        rulesetError ? h('div', { style: { ...styles.error, marginTop: 8 } }, rulesetError) : null,
        rulesetMessage ? h('div', { style: { ...styles.banner, marginTop: 8 } }, rulesetMessage) : null,
        rows.length > 0
          ? h(
              'button',
              { type: 'button', style: { ...styles.button, ...styles.buttonSmall, marginTop: 8 }, onClick: () => setRulesetOpen((value) => !value) },
              rulesetOpen ? t('rulesetHide') : t('rulesetDetails'),
            )
          : null,
        rulesetOpen && rows.length > 0
          ? h(
              'div',
              { style: { maxHeight: 360, overflow: 'auto', marginTop: 8 } },
              rows.map((row) =>
                h(
                  'div',
                  { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
                  h(
                    'div',
                    { style: { display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                    h('strong', { style: { fontWeight: 500 } }, row.title || row.id),
                    h('span', { style: { ...styles.pill, color: statusColor(row.status) } }, statusLabel(row.status)),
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
        ruleset.available && rows.length === 0 ? h('p', { style: styles.note }, t('rulesetNoRules')) : null,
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
          h('button', { type: 'button', style: styles.button, onClick: () => setConsolidateOpen(false) }, t('consolidateClose')),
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
                    'button',
                    {
                      type: 'button',
                      style: { ...styles.button, ...styles.buttonPrimary },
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
          modeControl(t, currentMode, applyMode, modeSaved),
          languageControl(t, summary, language, applyLanguage, languageSaved),
          h(
            'button',
            {
              type: 'button',
              style: styles.button,
              onClick: () => {
                if (typeof openSettings !== 'function' || openSettings() !== true) setError(t('settingsUnavailable'));
              },
            },
            t('pluginSettings'),
          ),
          h('button', { type: 'button', style: styles.button, onClick: load }, t('refresh')),
        ),
      ),

      error === undefined
        ? null
        : h(
            'div',
            { style: styles.error },
            h('strong', null, t('errorTitle')),
            h('p', { style: { margin: '4px 0 0' } }, error),
            h('button', { type: 'button', style: { ...styles.button, marginTop: 8 }, onClick: load }, t('retry')),
          ),

      stats === undefined
        ? null
        : judgeSection(),

      rulesetSection(),

      stats === undefined
        ? null
        : h('div', { style: styles.meters }, ...meterCards),

      tab !== 'promotions' || agentMode || approved.length === 0
        ? null
        : h(
            'div',
            { style: styles.banner },
            `${t('approvedBanner')} ${approved.map((row) => row.id).join(', ')}`,
          ),

      h(
        'div',
        { style: styles.tabs, role: 'tablist' },
        tabButton('entries', t('entries'), stats?.entriesTotal ?? stats?.total ?? 0),
        tabButton('promotions', t('promotions'), stats?.promotions?.total ?? 0),
        !agentMode && awaitingCount > 0 ? tabButton('awaiting', t('awaiting'), awaitingCount) : null,
      ),

      tab === 'entries'
        ? h(
            'div',
            { style: styles.filters },
            h('input', {
              style: filterInput,
              placeholder: t('searchPlaceholder'),
              value: filter.q,
              onChange: (event) => updateFilter({ q: event.target.value }),
              'aria-label': t('search'),
            }),
            select(filterInput, [
              ['', t('allTypes')],
              ...['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment', 'tool-error'].map((value) => [value, typeLabel(value)]),
            ], filter.type, (value) => updateFilter({ type: value }), t('type')),
            select(filterInput, [
              ['', t('allMemories')],
              ...['lesson', 'directive', 'failure', 'profile'].map((value) => [value, memoryLabel(value)]),
            ], filter.memory, (value) => updateFilter({ memory: value }), t('memory')),
            select(filterInput, [
              ['', t('allStatuses')],
              ...['pending', 'approved', 'resolved', 'promoted', 'wont-fix'].map((value) => [value, statusLabel(value)]),
            ], filter.status, (value) => updateFilter({ status: value }), t('status')),
            select(filterInput, [
              ['', t('judgeAllVerdicts')],
              ...['promote', 'keep', 'deny', 'needs-evidence'].map((value) => [value, judgementLabel(value)]),
            ], filter.judgement, (value) => updateFilter({ judgement: value }), t('judgeVerdict')),
          )
        : tab === 'promotions'
          ? h(
              'div',
              { style: styles.filters },
              h('input', {
                style: filterInput,
                placeholder: t('searchPlaceholder'),
                value: filter.q,
                onChange: (event) => updateFilter({ q: event.target.value }),
                'aria-label': t('search'),
              }),
              select(filterInput, [
                ['', t('allStates')],
                ...['pending', 'proposed', 'approved', 'applied', 'rejected', 'verified'].map((value) => [value, statusLabel(value)]),
              ], filter.state, (value) => updateFilter({ state: value }), t('status')),
              select(filterInput, [
                ['', t('allPromotionVerdicts')],
                ...['helped', 'neutral', 'hurt'].map((value) => [value, verdictLabel(value)]),
              ], filter.verdict, (value) => updateFilter({ verdict: value }), t('verdict')),
              h('label', { style: { ...styles.note, display: 'flex', alignItems: 'center', gap: 6, margin: 0 } },
                h('input', { type: 'checkbox', checked: filter.due === true, onChange: (event) => updateFilter({ due: event.target.checked }) }),
                t('dueOnly'),
              ),
            )
          : null,

      tab === 'entries'
        ? (        h(
        'div',
        { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 8 } },
        h(
          'button',
          { type: 'button', style: { ...styles.button, ...(narrow ? { width: '100%' } : {}) }, onClick: openConsolidate },
          t('consolidateButton'),
        ),
      )
          )
        : null,
      tab === 'entries' && consolidateOpen ? consolidateSection() : null,
      tab === 'entries'
        ? (        entries.length === 0
        ? h('p', { style: styles.note }, filter.q.length > 0 || filter.type.length > 0 || filter.memory.length > 0 || filter.status.length > 0 || filter.judgement.length > 0 ? t('emptyFiltered') : t('empty'))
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
                              h('label', { style: styles.label }, t('status')),
                              select(
                                styles.input,
                                ['pending', 'approved', 'resolved', 'promoted', 'wont-fix'].map((value) => [value, value]),
                                draft.status,
                                (value) => setDraft({ ...draft, status: value }),
                              ),
                              h('label', { style: styles.label }, t('priority')),
                              select(
                                styles.input,
                                ['low', 'medium', 'high', 'critical'].map((value) => [value, value]),
                                draft.priority,
                                (value) => setDraft({ ...draft, priority: value }),
                              ),
                              h('label', { style: styles.label }, t('memory')),
                              select(
                                styles.input,
                                ['lesson', 'directive', 'failure', 'profile'].map((value) => [value, memoryLabel(value)]),
                                draft.memory,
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
                              h('button', { type: 'button', style: styles.button, onClick: () => save(row.id) }, t('save')),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  style: styles.button,
                                  disabled: judgeBusy,
                                  onClick: () => runJudge([row.id]),
                                },
                                t('judgeThis'),
                              ),
                              h(
                                'button',
                                {
                                  type: 'button',
                                  style: { ...styles.button, ...styles.buttonDanger },
                                  onClick: () => {
                                    if (window.confirm(t('confirmRemove'))) remove(row.id);
                                  },
                                },
                                t('remove'),
                              ),
                              h(
                                'button',
                                { type: 'button', style: styles.button, onClick: () => openRow(row) },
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
          )
          )
        : null,
      tab === 'entries' ? pagination() : null,

      tab === 'promotions'
        ? (        h(
        'div',
        { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
        h('h2', { style: styles.sectionTitle }, t('promotions')),
        stats?.promotions?.total > 0
          ? h('button', { type: 'button', style: { ...styles.button, ...(narrow ? { width: '100%' } : {}) }, onClick: openReview }, t('reviewAccepted'))
          : null,
      )
          )
        : null,
      tab === 'promotions' && reviewOpen ? reviewSection() : null,
      tab === 'promotions' && agentMode ? h('p', { style: styles.note }, t('promotionsHint')) : null,
      tab === 'promotions'
        ? (        promotions.length === 0
        ? h('p', { style: styles.note }, t(filter.q || filter.state || filter.verdict || filter.due ? 'promotionsEmpty' : agentMode ? 'noPromotionsAgent' : 'noPromotions'))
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
                          { style: { ...styles.actions, flexWrap: 'wrap', marginTop: 6 } },
                          row.state === 'pending' || row.state === 'proposed'
                            ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'approve') }, t('approve'))
                            : null,
                          row.state === 'pending' || row.state === 'proposed'
                            ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'reject') }, t('reject'))
                            : null,
                          row.state === 'applied'
                            ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'verify', 'helped') }, t('verify'))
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
                              { style: { ...styles.actions, flexWrap: 'wrap' } },
                              row.state === 'pending' || row.state === 'proposed'
                                ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'approve') }, t('approve'))
                                : null,
                              row.state === 'pending' || row.state === 'proposed'
                                ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'reject') }, t('reject'))
                                : null,
                              row.state === 'applied'
                                ? h('button', { type: 'button', style: { ...styles.button, ...styles.buttonSmall }, onClick: () => decide(row.id, 'verify', 'helped') }, t('verify'))
                                : null,
                            ),
                      ),
                ),
              ),
            ),
          )
          )
        : null,
      tab === 'promotions' ? pagination() : null,

      tab === 'awaiting' ? awaitingView() : null,

      h('p', { style: styles.note }, t('privacy')),
      h('p', { style: styles.note }, t('footer')),
    );
  }

  function meter(label, value, options = {}) {
    const active = options.active === true;
    return h(
      'button',
      {
        type: 'button',
        style: {
          ...styles.meter,
          ...(active ? styles.meterActive : null),
          textAlign: 'left',
          cursor: 'pointer',
          color: 'inherit',
          fontFamily: 'inherit',
        },
        'aria-pressed': active,
        onClick: options.onClick,
      },
      h('div', { style: styles.meterLabel }, label),
      h('div', { style: styles.meterValue }, String(value ?? 0)),
    );
  }


  /**
   * The language picker.
   *
   * The Plugins page opens no configuration surface for this bundle, so the
   * switch lives here. It writes through the plugin route, which asks the
   * settings service, so the value lands in the profile patch the same way the
   * Plugins form would have written it.
   *
   * @param {function} t @param {object} summary @param {string|undefined} current
   * @param {function} onChange @param {string|undefined} saved
   */

  return Panel;
}
