import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_FILTER,
  pageCount,
  clampPage,
  offsetFor,
  entriesFilter,
  promotionsFilter,
  isEntriesClean,
  isPromotionsClean,
  isStatusActive,
  isDueActive,
  isVerdictActive,
} from '../client/src/logic.js';

test('pagination counts, clamps and offsets pages', () => {
  assert.equal(pageCount(0, 25), 1);
  assert.equal(pageCount(76, 25), 4);
  assert.equal(pageCount(76, 50), 2);
  assert.equal(clampPage(9, 76, 25), 4);
  assert.equal(clampPage(0, 76, 25), 1);
  assert.equal(offsetFor(3, 25), 50);
});

test('card filters start from an empty filter and keep their own fields', () => {
  assert.deepEqual(entriesFilter({ status: 'pending' }).status, 'pending');
  assert.equal(entriesFilter({ status: 'pending' }).state, '');
  assert.deepEqual(promotionsFilter({ due: true }).due, true);
  assert.equal(promotionsFilter({ due: true }).status, '');
  assert.equal(EMPTY_FILTER.due, false);
});

test('active cards only match their exact tab and filter', () => {
  const all = { ...EMPTY_FILTER };
  assert.equal(isEntriesClean(all, 'entries'), true);
  assert.equal(isEntriesClean({ ...all, status: 'pending' }, 'entries'), false);
  assert.equal(isStatusActive({ ...all, status: 'pending' }, 'entries', 'pending'), true);
  assert.equal(isStatusActive({ ...all, status: 'pending' }, 'promotions', 'pending'), false);
  assert.equal(isPromotionsClean(all, 'promotions'), true);
  assert.equal(isDueActive({ ...all, due: true }, 'promotions'), true);
  assert.equal(isVerdictActive({ ...all, verdict: 'helped' }, 'promotions', 'helped'), true);
  assert.equal(isVerdictActive({ ...all, verdict: 'helped' }, 'promotions', 'hurt'), false);
});
