import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  escapeRegex,
  parsePagination,
  buildPaginationMeta,
  paginateArray,
  matchesSearchTerms,
} = require('../dist/utils/query.js');

test('escapeRegex escapes all regex metacharacters', () => {
  const raw = 'a.b+c*d?^e$f(g)[h]{i}|j\\k';
  const escaped = escapeRegex(raw);
  const rx = new RegExp(escaped);
  assert.equal(rx.test(raw), true);
  assert.equal(rx.test('axbxcxd'), false);
});

test('parsePagination parses valid bounds and clamps maxLimit', () => {
  const defaults = parsePagination({});
  assert.deepEqual(defaults, { page: 1, limit: 25, skip: 0, hasPaginationParams: false });

  const custom = parsePagination({ page: '3', limit: '500' }, { defaultLimit: 20, maxLimit: 100 });
  assert.deepEqual(custom, { page: 3, limit: 100, skip: 200, hasPaginationParams: true });

  const invalid = parsePagination({ page: '-2', limit: '0' });
  assert.deepEqual(invalid, { page: 1, limit: 25, skip: 0, hasPaginationParams: true });
});

test('buildPaginationMeta and paginateArray return consistent slices and metadata', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  const paged = paginateArray(items, 2, 3);
  assert.deepEqual(paged.items, [4, 5, 6]);
  assert.deepEqual(paged.meta, { total: 7, page: 2, limit: 3, totalPages: 3, pages: 3 });

  const emptyMeta = buildPaginationMeta(0, 1, 25);
  assert.equal(emptyMeta.totalPages, 1);
  assert.equal(emptyMeta.pages, 1);
});

test('matchesSearchTerms matches scalar and array fields case-insensitively', () => {
  assert.equal(matchesSearchTerms(['Shop Alpha', ['Electronics', 'Audio']], 'audio'), true);
  assert.equal(matchesSearchTerms(['Shop Alpha', null, undefined], 'beta'), false);
  assert.equal(matchesSearchTerms(['Shop Alpha'], '   '), true);
});
