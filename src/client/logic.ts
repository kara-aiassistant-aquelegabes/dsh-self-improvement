/** Pure state transitions shared by the panel and the Node tests. */
import type { PanelFilter } from './types.js';

export const EMPTY_FILTER: Readonly<PanelFilter> = Object.freeze({
  q: '',
  type: '',
  memory: '',
  status: '',
  judgement: '',
  state: '',
  verdict: '',
  due: false,
});

/** Number of pages for a total under the given page size. */
export function pageCount(total: number | string, pageSize: number | string): number {
  return Math.max(1, Math.ceil(Math.max(0, Number(total) || 0) / Math.max(1, Number(pageSize) || 1)));
}

/** Clamp a page number to the pages that exist. */
export function clampPage(page: number | string, total: number | string, pageSize: number | string): number {
  return Math.min(Math.max(1, Number(page) || 1), pageCount(total, pageSize));
}

/** Row offset of a page under the given page size. */
export function offsetFor(page: number | string, pageSize: number | string): number {
  return (Math.max(1, Number(page) || 1) - 1) * Math.max(1, Number(pageSize) || 1);
}

/** Entries filter with a patch applied over the empty filter. */
export function entriesFilter(patch: Partial<PanelFilter> = {}): PanelFilter {
  return { ...EMPTY_FILTER, ...patch };
}

/** Promotions filter with a patch applied over the empty filter. */
export function promotionsFilter(patch: Partial<PanelFilter> = {}): PanelFilter {
  return { ...EMPTY_FILTER, ...patch };
}

/** Whether the entries table shows every row unfiltered. */
export function isEntriesClean(filter: PanelFilter, tab: string): boolean {
  return tab === 'entries' && !filter.q && !filter.type && !filter.memory && !filter.status && !filter.judgement;
}

/** Whether the promotions table shows every row unfiltered. */
export function isPromotionsClean(filter: PanelFilter, tab: string): boolean {
  return tab === 'promotions' && !filter.q && !filter.state && !filter.verdict && filter.due !== true;
}

/** Whether one entry status is the only active filter. */
export function isStatusActive(filter: PanelFilter, tab: string, status: string): boolean {
  return tab === 'entries' && filter.status === status && !filter.q && !filter.type && !filter.memory && !filter.judgement;
}

/** Whether the due-only filter is the only active promotions filter. */
export function isDueActive(filter: PanelFilter, tab: string): boolean {
  return tab === 'promotions' && filter.due === true && !filter.q && !filter.state && !filter.verdict;
}

/** Whether one verdict is the only active promotions filter. */
export function isVerdictActive(filter: PanelFilter, tab: string, verdict: string): boolean {
  return tab === 'promotions' && filter.verdict === verdict && !filter.q && !filter.state && filter.due !== true;
}
