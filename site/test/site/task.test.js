import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, region, slugRows, text } from './helpers.js';

const SLUGS = ['dtm', 'mantiq', 'tarjima', 'korsatma', 'topishmoq', 'topishmoq-tanlov'];
const tiles = (html) => text(region(html, '<div class="tiles', '</dl>'));
const dotRows = (html) => slugRows(region(html, '<div class="dw"', '<!-- /dw -->'), 'div');

test('all six task pages and the tasks index are built', () => {
  for (const slug of SLUGS) assert.match(page(`/matn/${slug}/`), /<h1/);
  const index = page('/matn/topshiriqlar/');
  for (const slug of SLUGS) assert.ok(index.includes(`href="/matn/${slug}/"`), slug);
});

test('DTM tiles: best, median and model count', () => {
  const t = tiles(page('/matn/dtm/'));
  assert.match(t, /57,0 Gemma 4 31B/);
  assert.match(t, /34,9 18 model/);
});

test('DTM ranking draws 18 rows against a chance line at 25', () => {
  const html = page('/matn/dtm/');
  assert.equal(dotRows(html).length, 18);
  assert.match(html, /class="ch" data-chance="25"/);
  assert.equal(dotRows(html)[0].slug, 'gemma4-31b');
});

test('Mantiq ranks the 15 models with a published result', () => {
  const html = page('/matn/mantiq/');
  assert.equal(dotRows(html).length, 15);
  assert.ok(dotRows(html).every((r) => !r.slug.startsWith('alloma')));
});

test('the DTM page carries the subject chart; others do not', () => {
  assert.match(page('/matn/dtm/'), /data-chart="subjects"/);
  assert.doesNotMatch(page('/matn/tarjima/'), /data-chart="subjects"/);
});

test('task pages mark the Topshiriqlar tab current', () => {
  assert.match(page('/matn/tarjima/'), /class="tab on"[^>]*aria-current="page"[^>]*data-panel-toggle/);
});
