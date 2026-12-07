import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bestOf, isTop, normalise, overallIndex, rankByIndex, taskRank, median, overlaps } from '../../src/lib/stats.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/results.json', import.meta.url)));
const models = fixture.models.map((m) => ({ ...m, name: m.model }));
const byName = (name) => models.find((m) => m.name === name);

test('bestOf picks the highest score in a column', () => {
  assert.equal(bestOf(models, 'dtm').score, 57.0);
  assert.equal(bestOf(models, 'reasoning_uz').score, 80.0);
  assert.equal(bestOf(models, 'no_such_task'), null);
});

test('isTop shades a cell whose interval reaches the best one', () => {
  const best = bestOf(models, 'dtm');
  assert.equal(isTop(byName('Qwen3.5 27B').scores.dtm, best), true);
  assert.equal(isTop(byName('Qwen3.6 27B').scores.dtm, best), false);
  assert.equal(isTop(best, best), true);
  assert.equal(isTop(undefined, best), false);
  assert.equal(isTop(best, null), false);
});

test('a withheld cell is left out of best, task rank and median', () => {
  assert.equal(byName('Mystery Model 7B').scores.dtm, undefined);
  assert.deepEqual(taskRank(models, byName('Qwen3.6 27B'), 'dtm'), [3, 3]);
  assert.equal(taskRank(models, byName('Mystery Model 7B'), 'dtm'), null);
  assert.equal(median(models.map((m) => m.scores.dtm?.score)), 55.0);
});

test('taskRank counts models above in that column only', () => {
  assert.deepEqual(taskRank(models, byName('Gemma 4 31B'), 'dtm'), [1, 3]);
  assert.deepEqual(taskRank(models, byName('Mystery Model 7B'), 'reasoning_uz'), [3, 4]);
});

test('normalise scales a score between the chance level and 100', () => {
  assert.equal(normalise(57, 25), 42.67);
  assert.equal(normalise(12, 15.6), 0);
  assert.equal(normalise(80, 0), 80);
});

test('overallIndex averages the normalised scores of the index tasks a model has', () => {
  const chance = { dtm: 25, reasoning_uz: 15.6, zarbulmasal_mc: 25 };
  const all = { dtm: { score: 57 }, reasoning_uz: { score: 60 }, zarbulmasal_mc: { score: 70 } };
  assert.equal(overallIndex(all, chance), 51.76);
  assert.equal(overallIndex({ reasoning_uz: { score: 30 } }, chance), 17.06);
  assert.equal(overallIndex({ other: { score: 90 } }, chance), null);
  assert.equal(overallIndex({}, chance), null);
});

test('overallIndex rounds an exact half up, in whole hundredths', () => {
  const two = { a: 0, b: 0 };
  assert.equal(overallIndex({ a: { score: 0.37 }, b: { score: 10.02 } }, two), 5.2);
  const six = { a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 };
  const qwen2b = { a: { score: 1.07 }, b: { score: 0 }, c: { score: 30.07 }, d: { score: 34.83 }, e: { score: 0 }, f: { score: 0 } };
  assert.equal(overallIndex(qwen2b, six), 11);
});

test('ranks are shared only by exactly equal index values', () => {
  const ranked = rankByIndex([
    { name: 'a', composite: 55.5 },
    { name: 'b', composite: 60 },
    { name: 'c', composite: 55.49 },
    { name: 'd', composite: null },
    { name: 'e', composite: 55.5 },
  ]);
  assert.deepEqual(ranked.map((m) => m.name), ['b', 'a', 'e', 'c', 'd']);
  assert.deepEqual(ranked.map((m) => m.rank), [1, 2, 2, 4, null]);
  assert.deepEqual(ranked.map((m) => m.rankLabel), ['1', '=2', '=2', '4', '—']);
});

test('median handles odd, even, empty and missing values', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
  assert.equal(median([undefined, null, NaN, 7]), 7);
});

test('overlaps compares two intervals', () => {
  assert.equal(overlaps({ ci_low: 1, ci_high: 5 }, { ci_low: 5, ci_high: 9 }), true);
  assert.equal(overlaps({ ci_low: 1, ci_high: 4 }, { ci_low: 5, ci_high: 9 }), false);
});
