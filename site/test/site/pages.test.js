import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, region, text } from './helpers.js';

const TASK_SLUGS = ['dtm', 'mantiq', 'tarjima', 'korsatma', 'topishmoq', 'topishmoq-tanlov'];
const currentTab = (html) => html.match(/class="tab on"[^>]*aria-current="page"[^>]*>([^<]+)/)?.[1]?.trim();

test('charts page carries both chart cards and one interval chart per task', () => {
  const html = page('/matn/grafiklar/');
  assert.equal(currentTab(html), 'Grafiklar');
  assert.match(html, /<figure class="cc" id="chart-size"/);
  assert.match(html, /<figure class="cc" id="chart-subjects"/);
  for (const slug of TASK_SLUGS) {
    const card = region(html, `<figure class="cc dwc" id="dw-${slug}"`, '</figure>');
    assert.ok(card, `no interval chart for ${slug}`);
    assert.ok(card.includes(`href="/matn/${slug}/"`), `${slug} card does not link its task`);
    assert.match(card, /<div class="dw"/);
  }
});

test('methodology has a contents list whose links all land on a section', () => {
  const html = page('/metodologiya/');
  const toc = region(html, '<nav class="toc"', '</nav>');
  const ids = [...toc.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 4, `only ${ids.length} contents links`);
  for (const id of ids) assert.match(html, new RegExp(`<section[^>]*id="${id}"`), `no section #${id}`);
});

test('methodology states the composite formula and a chance level per task', () => {
  const html = page('/metodologiya/');
  assert.ok(text(html).includes('max(0, (raw − chance) / (1 − chance)) × 100'));
  const table = region(html, '<table class="mt chance"', '</table>');
  for (const slug of TASK_SLUGS) assert.ok(table.includes(`href="/matn/${slug}/"`), `chance table misses ${slug}`);
  assert.ok(text(table).includes('25 %') || text(table).includes('25%'));
});

test('news lists dated entries newest first', () => {
  const html = page('/yangiliklar/');
  const dates = [...html.matchAll(/<article class="nw" id="(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]);
  assert.ok(dates.length >= 4, `only ${dates.length} entries`);
  assert.deepEqual(dates, dates.slice().sort().reverse());
  for (const d of dates) assert.match(html, new RegExp(`<time datetime="${d}"`));
  assert.ok(dates.includes('2026-08-25') && dates.includes('2026-08-21'));
});

test('speech recognition page is its own board with columns and no results yet', () => {
  const html = page('/stt/');
  assert.match(html, /<a class="seg on" href="\/stt\/" aria-current="page"/);
  assert.match(html, /<nav class="r2" aria-label="Nutqni taniş"/);
  const head = region(html, '<thead', '</thead>');
  for (const col of ['WER', 'CER', 'RTFx']) assert.ok(head.includes(col), `missing ${col}`);
  assert.match(html, /class="empty-row"/);
  assert.ok(!html.includes('data-board'), 'the text board script must not run here');
  assert.ok(!html.includes('class="ver"'), 'the text results version belongs to the text board');
});

test('speech synthesis page is its own board with columns and no results yet', () => {
  const html = page('/tts/');
  assert.match(html, /<a class="seg on" href="\/tts\/" aria-current="page"/);
  const head = region(html, '<thead', '</thead>');
  for (const col of ['CER', 'MOS']) assert.ok(head.includes(col), `missing ${col}`);
  assert.match(html, /class="empty-row"/);
});

test('privacy notice names the theme setting and the contact address', () => {
  const html = page('/maxfiylik/');
  const body = text(region(html, '<main', '</main>'));
  assert.ok(body.includes('localStorage'), 'storage not named');
  assert.match(body, /köriniş/i);
  assert.match(html, /href="mailto:idrock@newuu\.uz"/);
  assert.match(page('/'), /href="\/maxfiylik\/"/);
});
