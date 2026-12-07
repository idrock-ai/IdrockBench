import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUBJECTS } from '../../src/lib/chartdata.js';

test('subjects keep the board order and take the series colours in order, each with its own marker', () => {
  assert.deepEqual(SUBJECTS.map((s) => s.id), ['matematika', 'tarix', 'ona_tili', 'fizika']);
  assert.deepEqual(SUBJECTS.map((s) => s.colour), ['--c1', '--c2', '--c3', '--c4']);
  assert.equal(new Set(SUBJECTS.map((s) => s.shape)).size, 4);
});
