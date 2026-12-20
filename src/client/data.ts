/** Shared constants, dictionaries, styles and text helpers for the panel. */
import type * as React from 'react';
import { en, pt, es, zh } from './locales.js';

export { dictionaries } from './locales.js';

export const NS = 'self-improvement';
export const PANEL_ID = 'self-improvement';
export const PACKAGE_NAME = 'dsh-self-improvement';
export const BASE = '/self-improvement';

/** Host locale ids served by the plugin's dictionaries. */
export const LOCALE_IDS: readonly string[] = Object.freeze(['en', 'pt', 'es', 'zh']);

export { en, pt, es, zh };

/** One dictionary lookup with `{name}` interpolation. */
export function translate(
  dictionary: Record<string, string>,
  key: string,
  vars?: Record<string, string | number>,
): string {
  let text = dictionary[key] ?? en[key] ?? key;
  if (vars !== undefined && vars !== null && typeof vars === 'object') {
    text = text.replace(/\{(\w+)\}/g, (match: string, name: string) =>
      vars[name] !== undefined ? String(vars[name]) : match,
    );
  }
  return text;
}

export const styles: Record<string, React.CSSProperties> = {
  page: {
    boxSizing: 'border-box',
    height: '100%',
    overflow: 'auto',
    padding: '20px 24px 40px',
    background: 'var(--dsw-alias-bg-base)',
    color: 'var(--dsw-alias-label-primary)',
    fontFamily: 'inherit',
    fontSize: 13.5,
    lineHeight: 1.55,
  },
  head: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 18 },
  title: { margin: 0, fontSize: 19, fontWeight: 600, letterSpacing: '-0.01em' },
  sub: { margin: '4px 0 0', fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)', maxWidth: '78ch' },
  dangerText: { color: 'var(--dsw-alias-state-error-primary)' },
  meters: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 18 },
  meter: {
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'var(--dsw-alias-border-l1)',
    boxShadow: 'none',
    borderRadius: 10,
    padding: '10px 12px',
    background: 'var(--dsw-alias-bg-layer-1)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'center',
    height: 'auto',
    textAlign: 'left',
    color: 'inherit',
  },
  meterLabel: { fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)' },
  meterValue: { fontSize: 20, fontWeight: 600, marginTop: 2 },
  meterActive: { borderColor: 'var(--dsw-alias-brand-primary)', boxShadow: 'inset 0 0 0 1px var(--dsw-alias-brand-primary)' },
  segmented: { marginBottom: 12 },
  pagination: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginTop: 12 },
  banner: {
    border: '1px solid var(--dsw-alias-brand-primary)',
    borderRadius: 8,
    padding: '8px 11px',
    marginBottom: 14,
    fontSize: 12.5,
    color: 'var(--dsw-alias-label-primary)',
    background: 'var(--dsw-alias-bg-layer-1)',
  },
  filters: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'flex-end' },
  searchField: { flex: '1 1 220px', minWidth: 180 },
  switchRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, margin: '8px 0', fontSize: 12.5 },
  toolbarRow: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 12.5 },
  th: {
    textAlign: 'left',
    fontWeight: 500,
    color: 'var(--dsw-alias-label-secondary)',
    borderBottom: '1px solid var(--dsw-alias-border-l1)',
    padding: '6px 8px',
    whiteSpace: 'nowrap',
  },
  td: { borderBottom: '1px solid var(--dsw-alias-border-l1)', padding: '7px 8px', verticalAlign: 'top' },
  row: { cursor: 'pointer' },
  mono: { fontFamily: 'var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)', fontSize: 11.5 },
  pill: {
    display: 'inline-block',
    padding: '1px 7px',
    borderRadius: 999,
    border: '1px solid var(--dsw-alias-border-l1)',
    fontSize: 11,
    color: 'var(--dsw-alias-label-secondary)',
  },
  pillButton: {
    borderRadius: 999,
    border: '1px solid var(--dsw-alias-border-l1)',
    fontSize: 11,
    color: 'inherit',
    padding: '1px 7px',
    height: 'auto',
    minHeight: 0,
  },
  detail: {
    border: '1px solid var(--dsw-alias-border-l1)',
    borderRadius: 8,
    padding: '12px 14px',
    background: 'var(--dsw-alias-bg-layer-1)',
    margin: '2px 0 12px',
  },
  field: { display: 'block', marginBottom: 10 },
  label: { display: 'block', fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)', marginBottom: 3 },
  textarea: {
    width: '100%',
    minHeight: 64,
    border: '1px solid var(--dsw-alias-border-l1)',
    borderRadius: 7,
    background: 'var(--dsw-alias-bg-base)',
    color: 'var(--dsw-alias-label-primary)',
    padding: '6px 9px',
    fontSize: 12.5,
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  actions: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 },
  note: { margin: '14px 0 0', fontSize: 11.5, color: 'var(--dsw-alias-label-secondary)' },
  error: {
    border: '1px solid var(--dsw-alias-state-error-primary)',
    borderRadius: 8,
    padding: '10px 12px',
    color: 'var(--dsw-alias-label-primary)',
    background: 'var(--dsw-alias-bg-layer-1)',
  },
  sectionTitle: { fontSize: 13, fontWeight: 600, margin: '22px 0 8px' },
  judgeCard: {
    border: '1px solid var(--dsw-alias-border-l1)',
    borderRadius: 10,
    padding: '12px 14px',
    marginBottom: 18,
    background: 'var(--dsw-alias-bg-layer-1)',
  },
  judgeBody: { marginTop: 12, borderTop: '1px solid var(--dsw-alias-border-l1)', paddingTop: 12 },
  judgeSubtitle: { fontSize: 12.5, fontWeight: 600, margin: '14px 0 4px' },
  numberField: { width: 150, maxWidth: '100%' },
  settingsRoot: { padding: '4px 0 24px', maxWidth: 760 },
};
