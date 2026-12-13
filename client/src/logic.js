/** Pure state transitions shared by the panel and the Node tests. */
export const EMPTY_FILTER = Object.freeze({
  q: '',
  type: '',
  memory: '',
  status: '',
  judgement: '',
  state: '',
  verdict: '',
  due: false,
});

export function pageCount(total, pageSize) {
  return Math.max(1, Math.ceil(Math.max(0, Number(total) || 0) / Math.max(1, Number(pageSize) || 1)));
}

export function clampPage(page, total, pageSize) {
  return Math.min(Math.max(1, Number(page) || 1), pageCount(total, pageSize));
}

export function offsetFor(page, pageSize) {
  return (Math.max(1, Number(page) || 1) - 1) * Math.max(1, Number(pageSize) || 1);
}

export function entriesFilter(patch = {}) {
  return { ...EMPTY_FILTER, ...patch };
}

export function promotionsFilter(patch = {}) {
  return { ...EMPTY_FILTER, ...patch };
}

export function isEntriesClean(filter, tab) {
  return tab === 'entries' && !filter.q && !filter.type && !filter.memory && !filter.status && !filter.judgement;
}

export function isPromotionsClean(filter, tab) {
  return tab === 'promotions' && !filter.q && !filter.state && !filter.verdict && filter.due !== true;
}

export function isStatusActive(filter, tab, status) {
  return tab === 'entries' && filter.status === status && !filter.q && !filter.type && !filter.memory && !filter.judgement;
}

export function isDueActive(filter, tab) {
  return tab === 'promotions' && filter.due === true && !filter.q && !filter.state && !filter.verdict;
}

export function isVerdictActive(filter, tab, verdict) {
  return tab === 'promotions' && filter.verdict === verdict && !filter.q && !filter.state && filter.due !== true;
}
