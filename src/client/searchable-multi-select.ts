/**
 * Searchable multi-select field for DSH plugins.
 *
 * Adapted from the dsh-plugin-standards asset. The trigger and clear action use
 * the native Button atom, the search field is the native Input atom and every
 * option is a native Checkbox. Labels come from the caller's dictionary.
 */
import type * as React from 'react';
import type { SearchableMultiSelectDeps, SearchableMultiSelectProps, SelectOption } from './types.js';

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

/** Build the searchable multi-select component from its injected atoms. */
export function createSearchableMultiSelect(deps: SearchableMultiSelectDeps): (
  props: SearchableMultiSelectProps,
) => React.ReactElement {
  const { React, Input, Checkbox, Button } = deps;
  const h = React.createElement;

  /** Render the searchable multi-select field with its trigger, search input and checkbox options. */
  function SearchableMultiSelect({
    label,
    values,
    options,
    onChange,
    summary,
    placeholder,
    searchLabel,
    emptyMessage,
    clearLabel,
    disabled = false,
  }: SearchableMultiSelectProps): React.ReactElement {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const rootRef = React.useRef<HTMLDivElement>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);
    const selectedSet = new Set<string>(values);
    const selectedOptions = options.filter((option) => selectedSet.has(option.value));
    const visible = filterOptions(options, query);

    /** Close the dropdown panel and clear the search query. */
    function close(): void {
      setOpen(false);
      setQuery('');
    }

    React.useEffect(() => {
      if (!open) return undefined;
      /** Close the panel when a pointer press lands outside the field root. */
      function onPointerDown(event: PointerEvent): void {
        if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
          close();
        }
      }
      /** Close the panel when the Escape key is pressed. */
      function onKeyDown(event: KeyboardEvent): void {
        if (event.key === 'Escape') close();
      }
      document.addEventListener('pointerdown', onPointerDown);
      document.addEventListener('keydown', onKeyDown);
      inputRef.current?.focus();
      return () => {
        document.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('keydown', onKeyDown);
      };
    }, [open]);

    /** Toggle one option value in the selection and report the new values. */
    function toggle(optionValue: string): void {
      const next = selectedSet.has(optionValue)
        ? values.filter((item) => item !== optionValue)
        : [...values, optionValue];
      onChange(next);
    }

    const trigger = h(
      Button,
      {
        variant: 'outline',
        'aria-label': label,
        'aria-haspopup': 'true',
        'aria-expanded': open,
        disabled,
        onClick: () => {
          if (open) close();
          else setOpen(true);
        },
        style: triggerStyle,
      },
      selectedOptions.length === 0 ? placeholder : summary(selectedOptions),
    );

    const panel = open
      ? h(
          'div',
          { role: 'group', 'aria-label': label, style: panelStyle },
          h(Input, {
            ref: inputRef,
            value: query,
            onChange: (event: React.ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
            placeholder: searchLabel,
            'aria-label': searchLabel,
          }),
          visible.length === 0
            ? h('p', { role: 'status', style: emptyStyle }, emptyMessage)
            : h(
                'div',
                { style: optionsStyle },
                visible.map((option) =>
                  h(Checkbox, {
                    key: String(option.value),
                    label: option.label,
                    checked: selectedSet.has(option.value),
                    disabled: option.disabled === true,
                    onChange: () => toggle(option.value),
                  }),
                ),
              ),
          h(
            'div',
            { style: footerStyle },
            h(
              Button,
              {
                variant: 'ghost',
                size: 'sm',
                disabled: values.length === 0,
                onClick: () => onChange([]),
                style: clearStyle,
              },
              clearLabel,
            ),
          ),
        )
      : null;

    return h(
      'div',
      {
        ref: rootRef,
        style: fieldStyle,
        'data-searchable-multi-select': true,
      },
      h('span', { style: labelStyle }, label),
      trigger,
      panel,
    );
  }

  return SearchableMultiSelect;
}

const fieldStyle: React.CSSProperties = { position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 };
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
const panelStyle: React.CSSProperties = {
  position: 'absolute',
  top: 'calc(100% + 4px)',
  left: 0,
  zIndex: 100,
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
  width: 'min(360px, calc(100vw - 24px))',
  maxHeight: 320,
  overflow: 'auto',
  padding: 8,
  background: 'var(--dsw-alias-bg-layer-3)',
  border: '1px solid var(--dsw-alias-border-l2)',
  borderRadius: 'var(--dsw-radius-md)',
  boxShadow: 'var(--dsw-elevation-prominent)',
};
const optionsStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, padding: '2px 0' };
const emptyStyle: React.CSSProperties = { margin: 0, padding: '8px 2px', color: 'var(--dsw-alias-label-tertiary)', fontSize: 12.5 };
const footerStyle: React.CSSProperties = { display: 'flex', justifyContent: 'flex-end', paddingTop: 2 };
const clearStyle: React.CSSProperties = {
  color: 'var(--dsw-alias-state-business-primary)',
  height: 'auto',
};
