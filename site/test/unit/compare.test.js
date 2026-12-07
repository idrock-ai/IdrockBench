import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadBoard } from '../../src/lib/board.js';
import { compareRows, pickSlugs, partnerOf } from '../../src/lib/compare.js';

const board = loadBoard({
  resultsPath: fileURLToPath(new URL('../fixtures/results.json', import.meta.url)),
  runsDir: fileURLToPath(new URL('../fixtures/no-runs', import.meta.url)),
});
const M = board.models;
const T = board.tasks;
const row = (res, id) => res.rows.find((r) => r.id === id);

test('no or unknown slugs fall back to ranks 1 and 2', () => {
  assert.deepEqual(pickSlugs(M, []), ['qwen36-27b', 'gemma4-31b']);
  assert.deepEqual(pickSlugs(M, ['nope']), ['qwen36-27b', 'gemma4-31b']);
});

test('slugs are de-duplicated, unknown ones dropped, four at most', () => {
  assert.deepEqual(pickSlugs(M, ['qwen35-27b', 'qwen35-27b', 'x', 'gemma4-31b']), ['qwen35-27b', 'gemma4-31b']);
  const many = ['gemma4-31b', 'qwen36-27b', 'qwen35-27b', 'mystery-model-7b', 'gemma4-31b'];
  assert.equal(pickSlugs([...M, { ...M[0], slug: 'fifth', rank: 5 }], [...many, 'fifth']).length, 4);
});

test('one valid slug keeps that model alone', () => {
  assert.deepEqual(pickSlugs(M, ['qwen35-27b']), ['qwen35-27b']);
});

test('a cell is shaded only when its interval clears every other model', () => {
  const res = compareRows(M, T, ['gemma4-31b', 'qwen36-27b']);
  assert.deepEqual(row(res, 'dtm').cells.map((c) => c.best), [true, false]);
  assert.deepEqual(row(res, 'reasoning_uz').cells.map((c) => c.best), [false, false]);
  const three = compareRows(M, T, ['gemma4-31b', 'qwen36-27b', 'qwen35-27b']);
  assert.deepEqual(row(three, 'dtm').cells.map((c) => c.best), [false, false, false]);
});

test('two models get the plain difference, never a tie', () => {
  const res = compareRows(M, T, ['gemma4-31b', 'qwen36-27b']);
  assert.ok(Math.abs(row(res, 'dtm').diff - -6.7) < 1e-9);
  assert.ok(Math.abs(row(res, 'reasoning_uz').diff - 20) < 1e-9);
  assert.ok(res.rows.every((r) => !('tied' in r)));
  assert.ok(Math.abs(res.overall.diff - 3.26) < 1e-9);
});

test('three models get no difference column', () => {
  const res = compareRows(M, T, ['gemma4-31b', 'qwen36-27b', 'qwen35-27b']);
  assert.equal(res.overall.diff, null);
  assert.equal(row(res, 'dtm').diff, null);
});

test('a cell without a published result is empty, never shaded or differenced', () => {
  const res = compareRows(M, T, ['gemma4-31b', 'mystery-model-7b']);
  const dtm = row(res, 'dtm');
  assert.equal('withheld' in dtm.cells[1], false);
  assert.equal(dtm.cells[1].score, null);
  assert.equal(dtm.cells[0].best, false);
  assert.equal(dtm.diff, null);
});

test('DTM subject rows come with the breakdown when present', () => {
  const res = compareRows(M, T, ['gemma4-31b', 'qwen36-27b']);
  assert.deepEqual(res.subjects.map((s) => s.id), ['tarix']);
  assert.equal(res.subjects[0].cells[0].score, 63.6);
  assert.equal(res.subjects[0].cells[1].score, null);
});

test('the overall cell says how many index tasks it rests on when some are missing', () => {
  const res = compareRows(M, T, ['gemma4-31b', 'mystery-model-7b']);
  assert.deepEqual(res.overall.cells.map((c) => c.partial), [null, { used: 1, total: 3 }]);
});

test('a model is compared with the leader, and a leader with the next ranked model, even in a tie for first', () => {
  const tied = [{ slug: 'a', rank: 1 }, { slug: 'b', rank: 1 }, { slug: 'c', rank: 3 }, { slug: 'd', rank: null }];
  assert.equal(partnerOf(tied, 'a'), 'b');
  assert.equal(partnerOf(tied, 'b'), 'a');
  assert.equal(partnerOf(tied, 'c'), 'a');
  assert.equal(partnerOf(tied, 'd'), 'a');
  assert.equal(partnerOf([{ slug: 'a', rank: 1 }], 'a'), null);
});
