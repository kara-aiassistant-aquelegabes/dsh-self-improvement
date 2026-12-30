/**
 * Journal tab of the Learnings panel.
 *
 * The pane owns its pagination and fetch state; the panel only passes the
 * refresh tick so the header refresh button reloads the current page. Rows are
 * read-only and expand into their category paragraphs and indicator answers.
 */

import type * as React from 'react';
import { BASE, styles } from './data.js';
import { errorMessage } from './shared.js';
import { clampPage, offsetFor } from './logic.js';
import { pagination } from './panel-shared.js';
import type {
  ApiErrorPayload,
  JournalEntryPayload,
  JournalListPayload,
  PanelDeps,
  PanelJournalProps,
  PanelSharedDeps,
} from './types.js';

/** Locale key for one journal status value. */
function statusKey(status: string): string {
  if (status === 'consolidated') return 'journalStatusConsolidated';
  if (status === 'skipped-private') return 'journalStatusSkipped';
  return 'journalStatusJournaled';
}

/** Build the Journal pane component from injected host dependencies. */
export function createJournalPane(deps: PanelDeps): (props: PanelJournalProps) => React.ReactElement {
  const { React, h } = deps;

  /** Render the paginated journal list. */
  function JournalPane({ t, narrow, refreshKey }: PanelJournalProps): React.ReactElement {
    const { Button } = deps.ui;
    const [rows, setRows] = React.useState<JournalEntryPayload[]>([]);
    const [total, setTotal] = React.useState(0);
    const [page, setPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(25);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | undefined>(undefined);
    const [open, setOpen] = React.useState<string | undefined>(undefined);
    const [retry, setRetry] = React.useState(0);
    const loadGeneration = React.useRef(0);
    const loadAbort = React.useRef<AbortController | undefined>(undefined);
    const sharedDeps: PanelSharedDeps = { ...deps, t };

    const load = React.useCallback(async () => {
      const generation = ++loadGeneration.current;
      loadAbort.current?.abort();
      const controller = new AbortController();
      loadAbort.current = controller;
      try {
        const query = new URLSearchParams({ limit: String(pageSize), offset: String(offsetFor(page, pageSize)) });
        const response = await fetch(`${BASE}/journal?${query.toString()}`, {
          headers: { accept: 'application/json' },
          signal: controller.signal,
        });
        const payload = (await response.json()) as ApiErrorPayload & JournalListPayload;
        if (!response.ok) throw new Error(payload.error?.message ?? t('requestFailed'));
        if (generation !== loadGeneration.current) return;
        const nextTotal = Number(payload.total ?? 0);
        setRows(Array.isArray(payload.entries) ? payload.entries : []);
        setTotal(nextTotal);
        setPage((current) => clampPage(current, nextTotal, pageSize));
        setError(undefined);
      } catch (failure) {
        if ((failure as { name?: string })?.name === 'AbortError' || generation !== loadGeneration.current) return;
        setError(errorMessage(failure));
      } finally {
        if (generation === loadGeneration.current) setLoading(false);
      }
    }, [page, pageSize, retry, t]);

    React.useEffect(() => {
      void load();
      return () => loadAbort.current?.abort();
    }, [load, refreshKey]);

    /** Toggle one journal row open or closed. */
    function toggle(id: string): void {
      setOpen((current) => (current === id ? undefined : id));
    }

    return h(
      React.Fragment,
      null,
      error === undefined
        ? null
        : h(
            'div',
            { style: { ...styles.error, marginBottom: 10 } },
            h('strong', null, t('errorTitle')),
            h('p', { style: { margin: '4px 0 0' } }, error),
            h(Button, { variant: 'outline', onClick: () => setRetry((value) => value + 1), style: { marginTop: 8 } }, t('retry')),
          ),
      loading && rows.length === 0
        ? h('p', { style: styles.note }, t('journalLoading'))
        : rows.length === 0
          ? h('p', { style: styles.note }, t('journalEmpty'))
          : h(
              'div',
              null,
              rows.map((row) => {
                const expanded = open === row.id;
                const statusText = t(statusKey(row.status));
                const categoryNames = row.categories.map((category) => category.name).join(', ');
                return h(
                  'div',
                  { key: row.id, style: { ...styles.detail, marginBottom: 8 } },
                  h(
                    'div',
                    {
                      role: 'button',
                      tabIndex: 0,
                      'aria-expanded': expanded,
                      style: { display: 'flex', justifyContent: 'space-between', gap: 10, flexDirection: narrow ? 'column' : 'row', cursor: 'pointer' },
                      onClick: () => toggle(row.id),
                      onKeyDown: (event: { key: string; preventDefault?: () => void }) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault?.();
                          toggle(row.id);
                        }
                      },
                    },
                    h(
                      'div',
                      null,
                      h('div', { style: { fontWeight: 600, overflowWrap: 'anywhere' } }, row.title),
                      h(
                        'div',
                        { style: { ...styles.mono, color: 'var(--dsw-alias-label-secondary)', marginTop: 3, overflowWrap: 'anywhere' } },
                        `${row.id} · ${row.slug} · ${row.createdAt}`,
                      ),
                    ),
                    h(
                      'div',
                      { style: { display: 'flex', alignItems: 'flex-start', gap: 6, flexWrap: 'wrap', flexShrink: 0 } },
                      h('span', { style: styles.pill }, statusText),
                      h('span', { style: styles.pill }, categoryNames || t('journalNoCategories')),
                    ),
                  ),
                  row.transcriptTruncated === true
                    ? h('p', { style: { ...styles.note, margin: '6px 0 0' } }, t('journalTruncated'))
                    : null,
                  row.consolidation !== undefined && row.consolidation !== null
                    ? h('p', { style: { ...styles.note, margin: '6px 0 0' } }, t('journalConsolidatedRun', { id: row.consolidation.id }))
                    : null,
                  expanded
                    ? h(
                        'div',
                        { style: { marginTop: 10, borderTop: '1px solid var(--dsw-alias-border-l1)', paddingTop: 10 } },
                        row.status === 'skipped-private'
                          ? h('p', { style: styles.note }, row.skipReason ?? t('journalSkippedPrivate'))
                          : row.categories.flatMap((category) => [
                              h('h4', { key: `${category.id}-title`, style: { margin: '8px 0 4px', fontSize: 12.5 } }, category.name),
                              ...category.paragraphs.map((paragraph, index) =>
                                h('p', { key: `${category.id}-p-${index}`, style: { margin: '0 0 7px', whiteSpace: 'pre-wrap' } }, paragraph),
                              ),
                              ...category.indicators.map((indicator) =>
                                h(
                                  'p',
                                  { key: `${category.id}-i-${indicator.id}`, style: { margin: '0 0 5px', fontSize: 12.5 } },
                                  h('span', { style: { color: 'var(--dsw-alias-label-secondary)' } }, `${indicator.question} `),
                                  indicator.answer,
                                ),
                              ),
                            ]),
                      )
                    : null,
                );
              }),
            ),
      rows.length > 0 ? pagination(sharedDeps, { page, pageSize, rowTotal: total, setPage, setPageSize }) : null,
    );
  }

  return JournalPane;
}
