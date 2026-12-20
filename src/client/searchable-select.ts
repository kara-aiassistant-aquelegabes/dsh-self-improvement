/**
 * Searchable single-select field for DSH plugins.
 *
 * Adapted from the dsh-plugin-standards asset. The trigger uses the native
 * Button atom and the options menu is the native Menu atom; labels come from
 * the caller's localized dictionary.
 */
import type * as React from 'react';
import type { SearchableSelectDeps, SearchableSelectProps, SelectOption } from './types.js';

/** Options whose label matches the query, diacritic-insensitively. */
export function filterOptions(options: readonly SelectOption[], query: string): readonly SelectOption[] {
  const needle = normalize(query);
  if (needle === '') return options;
  return options.filter((option) => normalize(option.label).includes(needle));
}

/** Normalize text for search by stripping diacritics and lowercasing. */
function normalize(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

/** Build the searchable single-select component from its injected atoms. */
export function createSearchableSelect(deps: SearchableSelectDeps): (
  props: SearchableSelectProps,
) => React.ReactElement {
  const { React, Menu, Button } = deps;
  const h = React.createElement;

  /** Render the searchable single-select field with its label, trigger button and options menu. */
  function SearchableSelect({
    label,
    value,
    options,
    onChange,
    placeholder,
    searchLabel,
    emptyMessage,
    clearLabel,
    disabled = false,
    portal = false,
  }: SearchableSelectProps): React.ReactElement {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const selected = options.find((option) => option.value === value);
    const visible = filterOptions(options, query);
    const items = visible.map((option) => ({
      id: String(option.value),
      label: option.label,
      disabled: option.disabled === true,
    }));

    /** Close the options menu and clear the search query. */
    function close(): void {
      setOpen(false);
      setQuery('');
    }

    const anchor = h(
      Button,
      {
        variant: 'outline',
        'aria-label': label,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        disabled,
        onClick: () => {
          if (open) close();
          else {
            setQuery('');
            setOpen(true);
          }
        },
        style: triggerStyle,
      },
      selected === undefined ? placeholder : selected.label,
    );

    return h(
      'div',
      { style: fieldStyle, 'data-searchable-select': true },
      h('span', { style: labelStyle }, label),
      h(Menu, {
        open,
        anchor,
        items,
        selectedId: selected === undefined ? undefined : String(selected.value),
        onSelect: (id: string) => {
          const next = options.find((option) => String(option.value) === id);
          if (next !== undefined) onChange(next.value);
          close();
        },
        onClose: close,
        search: {
          label: searchLabel,
          value: query,
          onChange: setQuery,
          clearLabel,
          emptyMessage,
        },
        maxVisibleRows: 10,
        portal,
        align: 'start',
        side: 'bottom',
      }),
    );
  }

  return SearchableSelect;
}

const fieldStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4 };
const labelStyle: React.CSSProperties = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
const triggerStyle: React.CSSProperties = {
  minWidth: 160,
  width: '100%',
  minHeight: 32,
  height: 32,
  padding: '6px 10px',
  justifyContent: 'flex-start',
  textAlign: 'left',
  color: 'var(--dsw-alias-label-primary)',
  borderRadius: 'var(--dsw-radius-md)',
};
