import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadBoard, slugify } from '../../src/lib/board.js';
import { TASKS } from '../../src/lib/tasks.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const FIXTURE = here('../fixtures/results.json');
const NO_RUNS = here('../fixtures/no-runs');

test('TASKS lists the six text tasks with their URL slugs', () => {
  assert.deepEqual(TASKS.map((t) => t.slug),
    ['dtm', 'mantiq', 'tarjima', 'korsatma', 'topishmoq', 'topishmoq-tanlov']);
  assert.deepEqual(TASKS.map((t) => t.id),
    ['dtm', 'reasoning_uz', 'translation_uz', 'ifeval_uz', 'zarbulmasal', 'zarbulmasal_mc']);
});

test('fixture board joins model configs by name', () => {
  const board = loadBoard({ resultsPath: FIXTURE, runsDir: NO_RUNS });
  assert.equal(board.models.length, 4);
  const gemma = board.models.find((m) => m.name === 'Gemma 4 31B');
  assert.equal(gemma.slug, 'gemma4-31b');
  assert.equal(gemma.paramsB, 31);
  assert.equal(gemma.family, 'Gemma 4');
  assert.equal(gemma.origin, 'us');
  assert.equal(gemma.org, 'Google');
  assert.equal(gemma.quant, 'Q4_K_M');
});

test('a model without a config gets a slug from its name and no size', () => {
  const board = loadBoard({ resultsPath: FIXTURE, runsDir: NO_RUNS });
  const mystery = board.models.find((m) => m.name === 'Mystery Model 7B');
  assert.equal(mystery.slug, 'mystery-model-7b');
  assert.equal(mystery.paramsB, null);
  assert.equal(mystery.family, null);
  assert.equal(mystery.origin, null);
});

test('the overall index covers every published task and sets the order', () => {
  const board = loadBoard({ resultsPath: FIXTURE, runsDir: NO_RUNS });
  assert.deepEqual(board.models.map((m) => m.name),
    ['Qwen3.6 27B', 'Gemma 4 31B', 'Qwen3.5 27B', 'Mystery Model 7B']);
  assert.deepEqual(board.models.map((m) => m.rankLabel), ['1', '2', '3', '4']);
  assert.equal(board.models[1].composite, 51.76);
  assert.deepEqual(board.tasks.map((t) => [t.slug, t.chance]),
    [['dtm', 25], ['mantiq', 15.6], ['topishmoq-tanlov', 25]]);
  assert.ok(board.tasks.every((t) => !('composited' in t)));
  assert.equal(board.generatedAt, '2026-09-02T07:51:27+00:00');
});

test('slugify makes a URL-safe slug', () => {
  assert.equal(slugify('Qwen3.6 27B'), 'qwen3-6-27b');
  assert.equal(slugify('  DiffusionGemma 26B-A4B '), 'diffusiongemma-26b-a4b');
});

test('the real board loads all 18 models with sizes from configs', () => {
  const board = loadBoard();
  assert.equal(board.models.length, 18);
  const gemma = board.models.find((m) => m.name === 'Gemma 4 31B');
  assert.equal(gemma.paramsB, 31);
  assert.equal(gemma.rank, 2);
  assert.equal(board.models.filter((m) => m.family === 'Gemma 4').length, 5);
  assert.ok(board.models.every((m) => m.slug && !m.slug.includes(' ')));
  assert.equal(new Set(board.models.map((m) => m.slug)).size, 18);
});

test('the real board ranks all six tasks and shares a rank only on equal values', () => {
  const models = loadBoard().models;
  const at = Object.fromEntries(models.map((m) => [m.name, m]));
  assert.equal(at['Qwen3.6 27B'].composite, 54.83);
  assert.equal(at['Gemma 4 31B'].composite, 54.8);
  assert.equal(at['Nemotron 3.5 Lightning 30B'].rankLabel, '14');
  assert.equal(at['Qwen3.5 2B'].rankLabel, '15');
  assert.equal(at['Alloma 1B Instruct'].composite, 6.52);
  for (const a of models) {
    for (const b of models) {
      if (a !== b && a.rank === b.rank) assert.equal(a.composite, b.composite, `${a.name} / ${b.name}`);
    }
  }
});

test('DTM subjects fall back to run manifests that match the published cell', () => {
  const board = loadBoard();
  const gemma = board.models.find((m) => m.name === 'Gemma 4 31B');
  const subjects = gemma.scores.dtm.breakdown;
  assert.deepEqual(Object.keys(subjects).sort(), ['fizika', 'matematika', 'ona_tili', 'tarix']);
  assert.equal(subjects.tarix.score, 63.58);
  const n = Object.values(subjects).reduce((s, c) => s + c.n, 0);
  assert.equal(n, gemma.scores.dtm.n);
  const weighted = Object.values(subjects).reduce((s, c) => s + c.score * c.n, 0) / n;
  assert.ok(Math.abs(weighted - gemma.scores.dtm.score) < 0.05);
});

test('every published DTM cell gets subjects whose counts add up', () => {
  for (const m of loadBoard().models) {
    const cell = m.scores.dtm;
    if (!cell) continue;
    const subjects = cell.breakdown;
    assert.ok(subjects, `${m.name} has no DTM subjects`);
    const n = Object.values(subjects).reduce((s, c) => s + c.n, 0);
    assert.ok(Math.abs(n - cell.n) <= 1, `${m.name}: ${n} vs ${cell.n}`);
  }
});

test('a breakdown already in results.json wins over the manifests', () => {
  const board = loadBoard({ resultsPath: FIXTURE });
  const gemma = board.models.find((m) => m.name === 'Gemma 4 31B');
  assert.deepEqual(gemma.scores.dtm.breakdown,
    { tarix: { score: 63.6, ci_low: 59.3, ci_high: 67.7, n: 508 } });
});

test('without matching manifests a DTM cell has no subjects', () => {
  const board = loadBoard({ resultsPath: FIXTURE });
  const qwen = board.models.find((m) => m.name === 'Qwen3.6 27B');
  assert.equal(qwen.scores.dtm.breakdown, undefined);
});

test('models carry no run facts: provider, seed, token limits and dates stay off the site', () => {
  for (const m of loadBoard().models) assert.equal('runs' in m, false, m.name);
});
