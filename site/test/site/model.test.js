import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { page, region, slugRows, text, DIST } from './helpers.js';

test('one page per model', () => {
  const dirs = readdirSync(new URL('matn/model/', DIST));
  assert.equal(dirs.length, 18);
  assert.ok(dirs.includes('gemma4-31b'));
});

test('Gemma 4 31B: overall rank 2 / 18 and Mantiq rank 4 / 15', () => {
  const html = page('/matn/model/gemma4-31b/');
  assert.match(text(region(html, '<div class="tiles', '</dl>')), /2 \/ 18/);
  const mantiq = slugRows(region(html, '<div class="prof"', '</section>'), 'div').find((r) => r.slug === 'reasoning_uz');
  assert.ok(mantiq, 'no Mantiq row');
  assert.match(text(region(html, 'data-slug="reasoning_uz"', '<div class="pr"')), /4 \/ 15/);
});

test('family panel lists the five Gemma 4 models', () => {
  const fam = region(page('/matn/model/gemma4-31b/'), '<ol class="fam"', '</ol>');
  assert.equal((fam.match(/<li/g) || []).length, 5);
  assert.match(fam, /class="me"/);
});

test('a task without a published result shows a dash on the model page', () => {
  const html = page('/matn/model/alloma-8b/');
  assert.match(text(region(html, 'data-slug="reasoning_uz"', '<div class="pr"')), /—/);
});

test('models index lists every model with a link', () => {
  const html = page('/matn/modellar/');
  const rows = slugRows(region(html, '<table class="mt mi"', '</table>'));
  assert.equal(rows.length, 18);
  assert.ok(html.includes('href="/matn/model/gemma4-31b/"'));
});
