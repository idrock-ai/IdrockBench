import { test } from 'node:test';
import assert from 'node:assert/strict';
import { legacyTarget } from '../../src/lib/legacy.js';

test('old one-page anchors move to the pages that replaced them', () => {
  assert.equal(legacyTarget('#methodology', 'uz'), '/metodologiya/');
  assert.equal(legacyTarget('#about', 'uz'), '/metodologiya/');
  assert.equal(legacyTarget('#benchmarks', 'uz'), '/matn/topshiriqlar/');
  assert.equal(legacyTarget('#benchmarks', 'en'), '/en/matn/topshiriqlar/');
});

test('anchors that still mean the home page, or nothing, stay put', () => {
  for (const h of ['', '#', '#leaderboard', '#hero', '#chart-size']) assert.equal(legacyTarget(h, 'uz'), null, h);
});
