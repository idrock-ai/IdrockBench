import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadBoard } from '../../src/lib/board.js';
import { matchesFilters, fold } from '../../src/lib/filters.js';
import { scatterPoints } from '../../src/lib/chartdata.js';

const board = loadBoard({
  resultsPath: fileURLToPath(new URL('../fixtures/results.json', import.meta.url)),
  runsDir: fileURLToPath(new URL('../fixtures/no-runs', import.meta.url)),
});
// What the row's data-* attributes hold once the browser reads them back.
const ds = (m) => ({ name: m.name, org: m.org, family: m.family ?? '', origin: m.origin ?? '', params: m.paramsB == null ? '' : String(m.paramsB) });
const pick = (state) => board.models.filter((m) => matchesFilters(ds(m), { q: '', size: '', family: '', uz: false, ...state })).map((m) => m.slug);

test('no filters keep every model, the unsized mystery model included', () => {
  assert.equal(pick({}).length, 4);
});

test('search reads name, organisation and family', () => {
  assert.deepEqual(pick({ q: 'mystery' }), ['mystery-model-7b']);
  assert.deepEqual(pick({ q: 'NOBODY' }), ['mystery-model-7b']);
  assert.deepEqual(pick({ q: 'qwen3.5' }), ['qwen35-27b']);
});

test('a model of unknown size is in neither size band', () => {
  assert.deepEqual(pick({ size: 'small' }), []);
  assert.deepEqual(pick({ size: 'large' }), ['qwen36-27b', 'gemma4-31b', 'qwen35-27b']);
});

test('family and Uzbek-only filters match exactly', () => {
  assert.deepEqual(pick({ family: 'Qwen3.5' }), ['qwen35-27b']);
  assert.deepEqual(pick({ uz: true }), []);
});

test('fold lets any spelling of the Uzbek letters find the others', () => {
  const same = ['Oʻzbek', "o'zbek", 'o`zbek', 'Özbek', 'özbek', 'ozbek'].map(fold);
  assert.equal(new Set(same).size, 1);
  assert.equal(fold('Ğalaba'), fold('gʻalaba'));
  assert.equal(fold('Şahar'), fold('shahar'));
  assert.equal(fold('Çöl'), fold('choʻl'));
  assert.equal(fold('Sönggi'), fold('soʻnggi'));
  assert.equal(fold('Topşiriq'), 'topshiriq');
  assert.equal(fold('Taʼlim'), fold('talim'));
  assert.equal(fold('ñ'), 'n');
});

test('the size chart plots only models with both a size and an index', () => {
  const pts = scatterPoints(board.models);
  assert.deepEqual(pts.map((p) => p.slug), ['qwen36-27b', 'gemma4-31b', 'qwen35-27b']);
  assert.deepEqual(pts[1], { slug: 'gemma4-31b', name: 'Gemma 4 31B', p: 31, c: 51.76, fam: null, top: false });
});
