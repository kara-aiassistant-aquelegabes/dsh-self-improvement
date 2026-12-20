import type * as React from 'react';
import { styles } from './data.js';
import { isVerdictActive } from './logic.js';
import { pageCount } from './logic.js';
import type {
  JudgeModel,
  MeterOptions,
  NumberInputOptions,
  PanelFilter,
  PanelSetter,
  PanelSharedDeps,
  SelectOption,
  Translate,
} from './types.js';

/** Pagination props supplied by the panel that owns the page state. */
export interface PaginationProps {
  page: number;
  pageSize: number;
  rowTotal: number;
  setPage: PanelSetter<number>;
  setPageSize: PanelSetter<number>;
}

/** Search box props supplied by the table that owns the filter. */
export interface SearchBoxProps {
  narrow: boolean;
  q: string;
  onChange: (value: string) => void;
}

/** Health meter props supplied by the promotions table. */
export interface HealthMeterProps {
  filter: PanelFilter;
  tab: string;
  byVerdict: Record<string, number>;
  applyPromotions: (patch?: Partial<PanelFilter>) => void;
}

/** Localized label of a `prefix.value` key, falling back to the raw value. */
export function labelOf(t: Translate, prefix: string, value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const key = `${prefix}.${value}`;
  const text = t(key);
  return text === key ? String(value) : text;
}

/** Localized label for an entry type, falling back to the raw value. */
export function typeLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'type', value);
}
/** Localized label for an entry or promotion status, falling back to the raw value. */
export function statusLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'status', value);
}
/** Localized label for an entry priority, falling back to the raw value. */
export function priorityLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'priority', value);
}
/** Localized label for a memory kind, falling back to the raw value. */
export function memoryLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'memory', value);
}
/** Localized label for a promotion target, falling back to the raw value. */
export function targetLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'target', value);
}
/** Localized label for a review verdict, falling back to the raw value. */
export function verdictLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'verdict', value);
}
/** Localized label for a judge verdict, falling back to the raw value. */
export function judgementLabel(t: Translate, value: unknown): string {
  return labelOf(t, 'judgement', value);
}

/** Searchable select wired with the shared placeholder and search strings. */
export function selectField(
  deps: PanelSharedDeps,
  label: string,
  value: string | undefined,
  options: readonly SelectOption[],
  onChange: (value: string) => void,
  extra: { disabled?: boolean; portal?: boolean } = {},
): React.ReactElement {
  const { h, t, SearchableSelect } = deps;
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

/** One clickable summary meter card. */
export function meter(
  deps: PanelSharedDeps,
  label: string,
  value: number | undefined,
  options: MeterOptions = {},
): React.ReactElement {
  const { h } = deps;
  const { Button } = deps.ui;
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

/** Page counter plus previous/next controls and the page size select. */
export function pagination(deps: PanelSharedDeps, props: PaginationProps): React.ReactElement {
  const { h, t } = deps;
  const { Button } = deps.ui;
  const { page, pageSize, rowTotal, setPage, setPageSize } = props;
  const pages = pageCount(rowTotal, pageSize);
  return h(
    'div',
    { style: styles.pagination },
    h('span', { style: styles.note }, t('pageOf', { page: String(page), pages: String(pages) }), ' \u00b7 ', t('totalItems', { total: String(rowTotal) })),
    h(
      'div',
      { style: { display: 'flex', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap' } },
      h(Button, { variant: 'outline', disabled: page <= 1, onClick: () => setPage(page - 1) }, t('previous')),
      selectField(
        deps,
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

/** Free text search input bound to the shared `q` filter. */
export function searchBox(deps: PanelSharedDeps, props: SearchBoxProps): React.ReactElement {
  const { h, t } = deps;
  const { Input } = deps.ui;
  return h(
    'div',
    { style: props.narrow ? { width: '100%' } : styles.searchField },
    h(Input, {
      type: 'search',
      style: { width: props.narrow ? 220 : 300 },
      placeholder: t('searchPlaceholder'),
      value: props.q,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => props.onChange(event.target.value),
      'aria-label': t('search'),
    }),
  );
}

/** Verdict counts of the promotions table as toggle pills. */
export function healthMeter(deps: PanelSharedDeps, props: HealthMeterProps): React.ReactElement {
  const { h, t } = deps;
  const { Button } = deps.ui;
  const { filter, tab, byVerdict, applyPromotions } = props;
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
          `${verdictLabel(t, value)} ${byVerdict[value] ?? 0}`,
        );
      }),
    ),
  );
}

/** Labeled field wrapper used by the judge form rows. */
export function fieldRow(deps: PanelSharedDeps, label: string, control: React.ReactNode): React.ReactElement {
  const { h } = deps;
  return h(
    'div',
    { style: styles.field },
    label ? h('span', { style: styles.label }, label) : null,
    control,
  );
}

/** Single-line text input bound to a string state field. */
export function textInput(
  deps: PanelSharedDeps,
  value: string | undefined,
  onChange: (value: string) => void,
  placeholder?: string,
): React.ReactElement {
  const { h } = deps;
  const { Input } = deps.ui;
  return h(Input, {
    value: value ?? '',
    placeholder: placeholder ?? '',
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
  });
}

/** Number input bound to a numeric state field. */
export function numberInput(
  deps: PanelSharedDeps,
  value: number | undefined,
  options: NumberInputOptions,
): React.ReactElement {
  const { h } = deps;
  const { Input } = deps.ui;
  return h(Input, {
    type: 'number',
    style: styles.numberField,
    ...options,
    value: value ?? '',
  });
}

/** Return the `provider/id` key of one judge model. */
export function modelKey(model: JudgeModel): string {
  return `${model.provider}/${model.id}`;
}

/** Split `provider/id` keys back into judge model objects. */
export function modelsFromKeys(keys: readonly string[]): JudgeModel[] {
  return keys.map((key: string) => {
    const index = key.indexOf('/');
    return { provider: key.slice(0, index), id: key.slice(index + 1) };
  });
}

/** Render a tab label with its count pill, highlighted while the tab is active. */
export function tabLabel(deps: PanelSharedDeps, label: string, count: number, active: boolean): React.ReactElement {
  const { h } = deps;
  return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h('span', null, label), h('span', { style: { ...styles.pill, ...(active ? styles.meterActive : null) } }, String(count)));
}
