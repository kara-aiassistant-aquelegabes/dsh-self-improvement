import type * as React from 'react';
import { styles } from './data.js';
import { errorMessage } from './shared.js';
import {
  pagination,
  searchBox,
  selectField,
  statusLabel,
  targetLabel,
  verdictLabel,
} from './panel-shared.js';
import type { LearningRow, PanelAwaitingProps, PanelPromotionsProps, PanelSharedDeps } from './types.js';

/** Render the promotions filter bar with search, state and verdict selects and the due-only switch. */
function promotionsFilters(deps: PanelSharedDeps, props: PanelPromotionsProps): React.ReactElement {
  const { h, t } = deps;
  const { Switch } = deps.ui;
  const { filter, updateFilter, narrow } = props;
  return h(
    'div',
    { style: styles.filters },
    searchBox(deps, { narrow, q: filter.q, onChange: (value) => updateFilter({ q: value }) }),
    selectField(deps, t('status'), filter.state, [
      { value: '', label: t('allStates') },
      ...['pending', 'proposed', 'approved', 'applied', 'rejected', 'verified'].map((value) => ({
        value,
        label: statusLabel(deps.t, value),
      })),
    ], (value) => updateFilter({ state: value })),
    selectField(deps, t('verdict'), filter.verdict, [
      { value: '', label: t('allPromotionVerdicts') },
      ...['helped', 'neutral', 'hurt'].map((value) => ({
        value,
        label: verdictLabel(deps.t, value),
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

/** Render the awaiting entries and promotions lists with buttons to their full filtered views. */
export function awaitingView(deps: PanelSharedDeps, props: PanelAwaitingProps): React.ReactElement {
  const { React, h, t } = deps;
  const { Button } = deps.ui;
  const { agentMode, awaitingCount, awaitingEntries, awaitingPromotions, applyEntries, applyPromotions } = props;
  if (agentMode || awaitingCount === 0) return h('p', { style: styles.note }, t('awaitingEmpty'));
  /** Render one awaiting row as a compact card with its summary, id and status. */
  const compact = (row: LearningRow) =>
    h(
      'div',
      { key: row.id, style: { ...styles.detail, marginBottom: 6 } },
      h('div', { style: { fontWeight: 500, wordBreak: 'break-word' } }, row.summary || row.pattern || row.id),
      h(
        'div',
        { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } },
        `${row.id} · ${row.area || ''} · ${statusLabel(deps.t, row.type === 'promotion' ? row.state || 'pending' : row.status)}`,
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

/** Render the promotions table with filters, the review section, decision buttons and pagination. */
export function promotionsPane(deps: PanelSharedDeps, props: PanelPromotionsProps): React.ReactElement {
  const { React, h, t } = deps;
  const { Button } = deps.ui;
  const { promotions, promotionsTotal, filter, narrow, agentMode, reviewSection, openReview, setError, send, load, setPage, setPageSize, page, pageSize, rowTotal } = props;
  /** Send one promotion decision (approve, reject or verify with a verdict) and reload the list. */
  async function decide(id: string, decision: string, verdict?: string): Promise<void> {
    try {
      await send('/promotion', { id, decision, verdict });
      await load();
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  const filtered = filter.q || filter.state || filter.verdict || filter.due;
  return h(
    React.Fragment,
    null,
    promotionsFilters(deps, props),
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', ...(narrow ? { flexDirection: 'column', alignItems: 'stretch' } : {}) } },
      h('h2', { style: styles.sectionTitle }, t('promotions')),
      promotionsTotal > 0
        ? h(Button, { variant: 'outline', onClick: openReview, style: narrow ? { width: '100%' } : undefined }, t('reviewAccepted'))
        : null,
    ),
    reviewSection(),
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
                  h('span', { style: styles.pill }, statusLabel(deps.t, row.state || 'pending')),
                ),
                narrow
                  ? null
                  : h(
                      'td',
                      { style: styles.td },
                      h('div', { style: styles.mono }, row.pattern || '—'),
                      h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } }, row.id),
                    ),
                narrow ? null : h('td', { style: { ...styles.td, ...styles.mono } }, row.target ? targetLabel(deps.t, row.target) : '—'),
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
                    ? h('div', { style: { marginTop: 4 } }, h('span', { style: styles.pill }, verdictLabel(deps.t, row.verdict)))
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
                      row.verdict ? h('span', { style: styles.pill }, verdictLabel(deps.t, row.verdict)) : null,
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
    pagination(deps, { page, pageSize, rowTotal, setPage, setPageSize }),
  );
}
