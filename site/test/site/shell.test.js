import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');

test('home page has both navbar rows', () => {
  assert.match(html, /<header class="r1"/);
  assert.match(html, /<nav class="r2"[^>]*data-r2/);
});

test('tasks panel links all six task pages', () => {
  const panel = html.slice(html.indexOf('id="tasks-panel"'), html.indexOf('</nav>', html.indexOf('id="tasks-panel"')));
  for (const slug of ['dtm', 'mantiq', 'tarjima', 'korsatma', 'topishmoq', 'topishmoq-tanlov']) {
    assert.ok(panel.includes(`href="/matn/${slug}/"`), `missing ${slug}`);
  }
});

test('language switch points at the English home', () => {
  assert.match(html, /<a href="\/en\/" hreflang="en"/);
});

test('theme toggle and the before-paint theme script are present', () => {
  assert.match(html, /data-theme-toggle/);
  assert.match(html, /localStorage\.getItem\("theme"\)|localStorage\.getItem\('theme'\)/);
  assert.match(html, /<html lang="uz" data-theme="light"/);
});

