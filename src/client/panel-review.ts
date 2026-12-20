import type * as React from 'react';
import { styles } from './data.js';
import { errorMessage } from './shared.js';
import { memoryLabel, selectField, statusLabel, targetLabel } from './panel-shared.js';
import type { Cluster, ConsolidateState, PanelReviewProps, PanelSharedDeps, ReviewItem, ReviewRunState, ReviewState, SummaryState } from './types.js';

/** Open the review section and load its state, reporting any failure as a review error. */
export async function openReview(_deps: PanelSharedDeps, props: PanelReviewProps): Promise<void> {
  const { get, setReviewOpen, setReviewError, setReviewMessage, setReview } = props;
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

/** Open the consolidate section and load its clusters, reporting any failure as a consolidate error. */
export async function openConsolidate(_deps: PanelSharedDeps, props: PanelReviewProps): Promise<void> {
  const { get, setConsolidateOpen, setConsolidateError, setConsolidateMessage, setConsolidate } = props;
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

/** Render one review item card with its rule, checks and evidence plus keep, apply, retire and revise controls. */
function reviewItem(
  deps: PanelSharedDeps,
  props: PanelReviewProps,
  item: ReviewItem,
  actOnReview: (item: ReviewItem, decision: string, extra?: Record<string, unknown>) => Promise<void>,
): React.ReactElement {
  const { h, t } = deps;
  const { Button } = deps.ui;
  const { reviewVerdicts, reviewEdits, reviewBusy, narrow, setReviewVerdicts, setReviewEdits } = props;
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
          h('span', { style: styles.pill }, statusLabel(deps.t, item.state || 'applied')),
          h('span', { style: styles.mono }, item.id),
          h('span', { style: styles.mono }, item.pattern || ''),
          item.due ? h('span', { style: styles.pill }, t('reviewDue')) : null,
          item.private ? h('span', { style: styles.pill }, t('reviewPrivate')) : null,
        ),
        h('div', { style: { marginTop: 4, wordBreak: 'break-word' } }, item.rule || '—'),
        h(
          'div',
          { style: { ...styles.note, ...styles.mono, wordBreak: 'break-word' } },
          `${item.target ? targetLabel(deps.t, item.target) : '—'} ${item.path || '—'}${item.pathInferred ? ` (${t('reviewInferred')})` : ''}`,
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
      selectField(deps, t('verdict'), verdict, [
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

/** Render the review section listing applied rules due for review, with manual verdict controls or an agent run button. */
export function reviewSection(deps: PanelSharedDeps, props: PanelReviewProps): React.ReactElement | null {
  const { h, t } = deps;
  const { Button } = deps.ui;
  const { reviewOpen, review, reviewMode, reviewBusy, reviewRun, reviewMessage, reviewError, narrow, summary, setReviewMode, setReviewOpen, setReview, setReviewError, setReviewMessage, setReviewRun, setReviewBusy, setSummary, send, get } = props;
  /** Reload the review state and the summary together and return the fresh review state. */
  async function refreshReview() {
    const [nextReview, nextSummary] = await Promise.all([
      get<ReviewState>('/review'),
      get<SummaryState>('/summary'),
    ]);
    setReview(nextReview);
    setSummary(nextSummary);
    return nextReview;
  }

  /** Send one review decision for an item (confirming a retirement first), then show a result message and refresh. */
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

  /** Run an agent review in the selected mode, store its result and refresh the review list. */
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
        selectField(deps, t('reviewMode'), reviewMode, [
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
    items.length === 0 ? h('p', { style: styles.note }, t('reviewEmpty')) : items.map((item) => reviewItem(deps, props, item, actOnReview)),
  );
}

/** Render the consolidate section with mergeable duplicate clusters and any conflicting entry pairs. */
export function consolidateSection(deps: PanelSharedDeps, props: PanelReviewProps): React.ReactElement | null {
  const { h, t } = deps;
  const { Button } = deps.ui;
  const { consolidateOpen, consolidate, consolidateBusy, consolidateError, consolidateMessage, narrow, setConsolidateOpen, setConsolidateBusy, setConsolidateError, setConsolidateMessage, setConsolidate, send, get, load } = props;
  /** Merge one cluster's non-canonical entries into its canonical entry after confirmation, then refresh. */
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
                  `${cluster.canonical.id} · ${memoryLabel(deps.t, cluster.canonical.memory)} · ${t('consolidateEntries', { count: String(cluster.size) })}`,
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
                  `${item.id} · ${memoryLabel(deps.t, item.memory)} · ${item.count}x · ${t('consolidateSimilarity')} ${item.similarity.toFixed(2)}`,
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
