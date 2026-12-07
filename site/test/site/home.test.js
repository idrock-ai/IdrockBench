import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, region, slugRows, text } from './helpers.js';

const html = page('/');
const table = region(html, '<table class="lb"', '</table>');
const rows = slugRows(table);
const list = slugRows(region(html, '<ol class="plist"', '</ol>'), 'li');
const row = (slug) => rows.find((r) => r.slug === slug);
const cell = (slug, task) => {
  const m = row(slug).body.match(new RegExp(`<td\\b[^>]*data-task="${task}"[^>]*>[\\s\\S]*?</td>`));
  return m ? m[0] : '';
};

test('the board lists 18 models in the table and in the phone list', () => {
  assert.equal(rows.length, 18);
  assert.equal(list.length, 18);
});

test('rows carry slug, size, family and origin', () => {
  assert.match(row('gemma4-31b').attrs, /data-params="31"/);
  assert.match(row('gemma4-31b').attrs, /data-family="Gemma 4"/);
  assert.match(row('alloma-8b').attrs, /data-origin="uz"/);
});

test('Gemma 4 31B leads DTM and its cell is shaded', () => {
  assert.match(cell('gemma4-31b', 'dtm'), /class="n top"/);
  assert.doesNotMatch(cell('qwen36-27b', 'dtm'), /class="n top"/);
});

test('a provisional cell is marked p', () => {
  assert.match(cell('qwen36-27b', 'reasoning_uz'), /class="cell p/);
});

test('partial composites show 5/6 and Uzbek models carry the UZ badge', () => {
  assert.match(text(row('alloma-8b').body), /5\/6/);
  assert.match(row('alloma-8b').body, /class="badge uz"/);
  assert.doesNotMatch(row('gemma4-31b').body, /class="badge uz"/);
});

test('quantisation badge only where it differs from the usual Q4', () => {
  assert.match(text(row('alloma-8b').body), /F16/);
  assert.doesNotMatch(text(row('gemma4-31b').body), /Q4_K_M/);
});

test('numbers use Uzbek decimals', () => {
  assert.match(text(row('qwen36-27b').body), /54,8/);
});

test('the page has both chart cards with table views and the six task cards', () => {
  assert.match(html, /id="chart-size"/);
  assert.match(html, /id="chart-subjects"/);
  assert.equal((html.match(/class="chart-table"/g) || []).length, 2);
  assert.equal((html.match(/class="tk"/g) || []).length, 6);
});

