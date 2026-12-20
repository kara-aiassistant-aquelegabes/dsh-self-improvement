import type * as React from 'react';
import { styles } from './data.js';
import { createShared, errorMessage } from './shared.js';
import {
  judgementLabel,
  memoryLabel,
  pagination,
  priorityLabel,
  searchBox,
  selectField,
  statusLabel,
  typeLabel,
} from './panel-shared.js';
import type { LearningRow, PanelEntriesProps, PanelSharedDeps } from './types.js';

/** Render the entries filter bar with a search box and type, memory, status and judge verdict selects. */
function entriesFilters(deps: PanelSharedDeps, props: PanelEntriesProps): React.ReactElement {
  const { h, t } = deps;
  const { filter, updateFilter, narrow } = props;
  return h(
    'div',
    { style: styles.filters },
    searchBox(deps, { narrow, q: filter.q, onChange: (value) => updateFilter({ q: value }) }),
    selectField(deps, t('type'), filter.type, [
      { value: '', label: t('allTypes') },
      ...['correction', 'knowledge-gap', 'best-practice', 'capability-gap', 'environment', 'tool-error'].map((value) => ({
        value,
        label: typeLabel(deps.t, value),
      })),
    ], (value) => updateFilter({ type: value })),
    selectField(deps, t('memory'), filter.memory, [
      { value: '', label: t('allMemories') },
      ...['lesson', 'directive', 'failure', 'profile'].map((value) => ({
        value,
        label: memoryLabel(deps.t, value),
      })),
    ], (value) => updateFilter({ memory: value })),
    selectField(deps, t('status'), filter.status, [
      { value: '', label: t('allStatuses') },
      ...['pending', 'approved', 'resolved', 'promoted', 'wont-fix'].map((value) => ({
        value,
        label: statusLabel(deps.t, value),
      })),
    ], (value) => updateFilter({ status: value })),
    selectField(deps, t('judgeVerdict'), filter.judgement, [
      { value: '', label: t('judgeAllVerdicts') },
      ...['promote', 'keep', 'deny', 'needs-evidence'].map((value) => ({
        value,
        label: judgementLabel(deps.t, value),
      })),
    ], (value) => updateFilter({ judgement: value })),
  );
}

/** Render the entries table with expandable edit rows, pagination and the consolidate section. */
export function entriesPane(deps: PanelSharedDeps, props: PanelEntriesProps): React.ReactElement {
  const { React, h, t } = deps;
  const { Button } = deps.ui;
  const { field, textarea } = createShared(h);
  const { entries, filter, narrow, open, draft, saved, judgeBusy, setDraft, setOpen, setSaved, send, load, setError, setPage, setPageSize, page, pageSize, rowTotal, openConsolidate, consolidateSection, runJudge } = props;
  /** Toggle one entry row open, seeding the edit draft from the row, or close it when already open. */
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

  /** Save the open entry draft, mark the row as saved, close the editor and reload the list. */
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

  /** Delete the entry by id, close the editor and reload the list. */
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

  const filtered = filter.q.length > 0 || filter.type.length > 0 || filter.memory.length > 0 || filter.status.length > 0 || filter.judgement.length > 0;
  return h(
    React.Fragment,
    null,
    entriesFilters(deps, props),
    h(
      'div',
      { style: { display: 'flex', justifyContent: 'flex-end', marginBottom: 8 } },
      h(
        Button,
        { variant: 'outline', onClick: openConsolidate, style: narrow ? { width: '100%' } : undefined },
        t('consolidateButton'),
      ),
    ),
    consolidateSection(),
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
                    h('span', { style: styles.pill }, typeLabel(deps.t, row.type)),
                  ),
                  h(
                    'td',
                    { style: styles.td },
                    h('div', null, row.summary),
                    h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)', wordBreak: 'break-word' } }, `${row.id} · ${row.area}${row.memory && row.memory !== 'lesson' ? ` · ${memoryLabel(deps.t, row.memory)}` : ''}`),
                    narrow
                      ? h(
                          'div',
                          { style: { ...styles.note, margin: '4px 0 0' } },
                          `${row.count}x · ${row.last}${row.memory && row.memory !== 'lesson' ? ` · ${memoryLabel(deps.t, row.memory)}` : ''}`,
                          row.judgement ? ` · ${judgementLabel(deps.t, row.judgement)}` : '',
                          ' ',
                          h('span', { style: styles.pill }, statusLabel(deps.t, row.status)),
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
                          ? h('span', { style: styles.pill }, `${judgementLabel(deps.t, row.judgement)} ${row.confidence ?? ''}`.trim())
                          : h('span', { style: { ...styles.note } }, '—'),
                        row.decidedBy ? h('div', { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)' } }, row.decidedBy) : null,
                      ),
                  narrow
                    ? null
                    : h(
                        'td',
                        { style: styles.td },
                        h('span', { style: styles.pill }, statusLabel(deps.t, row.status)),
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
                            selectField(deps, 
                              t('status'),
                              draft.status,
                              ['pending', 'approved', 'resolved', 'promoted', 'wont-fix'].map((value) => ({ value, label: statusLabel(deps.t, value) })),
                              (value) => setDraft({ ...draft, status: value }),
                            ),
                            selectField(deps, 
                              t('priority'),
                              draft.priority,
                              ['low', 'medium', 'high', 'critical'].map((value) => ({ value, label: priorityLabel(deps.t, value) })),
                              (value) => setDraft({ ...draft, priority: value }),
                            ),
                            selectField(deps, 
                              t('memory'),
                              draft.memory,
                              ['lesson', 'directive', 'failure', 'profile'].map((value) => ({ value, label: memoryLabel(deps.t, value) })),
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
    pagination(deps, { page, pageSize, rowTotal, setPage, setPageSize }),
  );
}
