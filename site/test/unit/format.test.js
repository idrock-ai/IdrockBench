import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fmt, fmtInt, fmtDate, signed, fmtQuant } from '../../src/lib/format.js';

test('fmt uses a comma in Uzbek and a point in English', () => {
  assert.equal(fmt(52.32, 'uz'), '52,3');
  assert.equal(fmt(52.32, 'en'), '52.3');
  assert.equal(fmt(52.32, 'uz', 2), '52,32');
});

test('fmt prints a dash for missing values', () => {
  assert.equal(fmt(null, 'uz'), '—');
  assert.equal(fmt(undefined, 'en'), '—');
  assert.equal(fmt(Number.NaN, 'en'), '—');
});

test('fmt writes negatives with a minus sign', () => {
  assert.equal(fmt(-0.28, 'uz', 2), '−0,28');
});

test('signed adds a plus to positive differences', () => {
  assert.equal(signed(6.66, 'uz'), '+6,7');
  assert.equal(signed(-19.9, 'en'), '−19.9');
  assert.equal(signed(0, 'en'), '0.0');
});

test('fmtInt groups thousands per language', () => {
  assert.equal(fmtInt(2062, 'uz'), '2 062');
  assert.equal(fmtInt(2062, 'en'), '2,062');
  assert.equal(fmtInt(331, 'uz'), '331');
});

test('fmtDate writes Uzbek and English dates', () => {
  assert.equal(fmtDate('2026-09-02', 'uz'), '2026-yil 2-sentabr');
  assert.equal(fmtDate('2026-09-02T07:51:27+00:00', 'en'), '2 September 2026');
});

test('fmtQuant writes the quantisation as its bit width, without underscores', () => {
  assert.equal(fmtQuant('Q4_K_M'), 'Q4');
  assert.equal(fmtQuant('q8_0'), 'Q8');
  assert.equal(fmtQuant('F16'), 'F16');
  assert.equal(fmtQuant('bf16'), 'BF16');
  assert.equal(fmtQuant(''), '');
  assert.equal(fmtQuant(null), '');
});
