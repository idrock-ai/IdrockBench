import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { page, region, slugRows, text, DIST } from './helpers.js';

const visible = (html) => text(html
  .replace(/<script\b[\s\S]*?<\/script>/g, ' ')
  .replace(/<style\b[\s\S]*?<\/style>/g, ' ')
  .replace(/<template\b[\s\S]*?<\/template>/g, ' '));

/** Every built HTML page, as site paths. */
function allPages(dir = DIST, base = '/') {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...allPages(new URL(`${e.name}/`, dir), `${base}${e.name}/`));
    else if (e.name === 'index.html') out.push(base);
  }
  return out;
}

const board = (lang = '') => page(`${lang}/`);
const rows = slugRows(region(board(), '<table class="lb"', '</table>'));
const row = (slug) => rows.find((r) => r.slug === slug);
const cell = (slug, task) => (row(slug).body.match(new RegExp(`<td\\b[^>]*data-task="${task}"[^>]*>[\\s\\S]*?</td>`)) || [''])[0];

test('the overall index takes all six tasks: no task is set apart', () => {
  for (const p of ['/', '/en/', '/matn/topshiriqlar/', '/en/matn/topshiriqlar/', '/matn/topishmoq-tanlov/', '/en/matn/topishmoq-tanlov/', '/metodologiya/', '/en/metodologiya/']) {
    assert.doesNotMatch(page(p), /Indeksdan ta|Not in the index|not in the overall index|indeksga kirmaydi/i, p);
  }
  assert.doesNotMatch(region(board(), '<table class="lb"', '</table>'), /xcol/);
  assert.match(text(row('alloma-8b').body), /5\/6/);
});

test('ranks are shared only by equal values', () => {
  const rank = (r) => text(r.body.match(/<td class="rk"[^>]*>[\s\S]*?<\/td>/)[0]);
  assert.deepEqual(rows.map(rank), rows.map((_, i) => String(i + 1)));
  assert.equal(rows[0].slug, 'qwen36-27b');
  assert.doesNotMatch(region(board(), '<table class="lb"', '</table>'), /<td class="rk" title=/);
});

test('the overall index is shown to two decimals, so different ranks never read the same', () => {
  const overall = (slug) => text(cell(slug, 'overall').replace(/<small[\s\S]*?<\/small>/, ''));
  assert.equal(overall('qwen36-27b'), '54,83');
  assert.equal(overall('gemma4-31b'), '54,80');
  const shown = rows.map((r) => text(r.body.match(/<td\b[^>]*data-task="overall"[^>]*>[\s\S]*?<\/td>/)[0].replace(/<small[\s\S]*?<\/small>/, '')));
  assert.equal(new Set(shown).size, shown.length);
  const list = slugRows(region(board(), '<ol class="plist"', '</ol>'), 'li');
  assert.match(list[0].body, /<b class="pv">54,83</);
  assert.match(text(region(page('/matn/modellar/'), '<table', '</table>')), /54,83/);
});

test('board cells carry no hover text', () => {
  const table = region(board(), '<table class="lb"', '</table>');
  assert.doesNotMatch(table, /<td\b[^>]*\btitle=/);
  for (const p of ['/', '/en/']) assert.doesNotMatch(page(p), /95% (oraliq|interval)/, p);
});

test('a cell without a published result shows a dash', () => {
  for (const slug of ['alloma-1b', 'alloma-3b', 'alloma-8b']) assert.equal(text(cell(slug, 'reasoning_uz')), '—');
  for (const p of ['/', '/en/', '/matn/model/alloma-8b/', '/en/matn/model/alloma-8b/', '/matn/mantiq/']) {
    assert.doesNotMatch(visible(page(p)), /chop etilmagan|çop etilmagan|withheld/i, p);
  }
  assert.doesNotMatch(page('/matn/mantiq/'), /class="whd"/);
});

test('the board header has no counts, downloads or link buttons', () => {
  for (const p of ['/', '/en/', '/matn/grafiklar/', '/matn/modellar/', '/matn/solishtirish/']) {
    const html = page(p);
    assert.doesNotMatch(html, /data-copy-link|data-chart-link|download>JSON|>CSV</, p);
    assert.doesNotMatch(visible(region(html, '<main', '</main>')), /\b18 model|18 models/, p);
  }
});

test('quantisation is written without underscores', () => {
  for (const p of ['/', '/en/', '/matn/modellar/', '/matn/model/gemma4-31b/', '/matn/model/alloma-8b/']) {
    assert.doesNotMatch(page(p), /Q4_K_M|Q8_0|q4_k_m/, p);
  }
  const models = slugRows(region(page('/matn/modellar/'), '<table', '</table>'));
  assert.match(text(models.find((r) => r.slug === 'gemma4-31b').body), /\bQ4\b/);
  assert.match(text(row('alloma-8b').body), /F16/);
});

test('no page mentions a hash, commit, harness or version', () => {
  for (const p of allPages()) {
    assert.doesNotMatch(visible(page(p)), /\b(hash|xesh|xeş|commit|kommit|harness|versiya|versiyasi|version|versions)\b/i, p);
  }
});

test('model pages have no run panel', () => {
  for (const p of ['/matn/model/gemma4-31b/', '/en/matn/model/gemma4-31b/', '/matn/model/alloma-8b/']) {
    const main = region(page(p), '<main', '</main>');
    assert.doesNotMatch(main, /class="spec run"/, p);
    assert.doesNotMatch(visible(main), /Sinov şaroiti|Kvantlaş|Fikrlaş|Quantisation|Thinking/, p);
  }
});

test('a model without a family panel gets the full width, not an empty column', () => {
  const solo = region(page('/matn/model/qwen36-27b/'), '<main', '</main>');
  assert.match(solo, /<div class="split solo">/);
  assert.doesNotMatch(solo, /<aside class="side">/);
  const fam = region(page('/matn/model/gemma4-31b/'), '<main', '</main>');
  assert.match(fam, /<div class="split">/);
  assert.match(fam, /<aside class="side">/);
});

test('the task page spec keeps size, metric and DOI only', () => {
  const spec = text(region(page('/en/matn/dtm/'), '<dl class="spec"', '</dl>'));
  assert.doesNotMatch(spec, /Version|Chance|Overall index|Interval/i);
  assert.match(spec, /Size/);
  assert.match(spec, /Metric/);
});

test('the speech synthesis board has no ratings column', () => {
  assert.doesNotMatch(region(page('/tts/'), '<thead', '</thead>'), /Baholar/);
  assert.doesNotMatch(region(page('/en/tts/'), '<thead', '</thead>'), /Ratings/);
});

test('news drops the submission-form and MMLU-Pro entries', () => {
  for (const p of ['/yangiliklar/', '/en/yangiliklar/']) {
    const html = page(p);
    assert.doesNotMatch(html, /id="2026-09-16"|id="2026-09-02"|MMLU-Pro/, p);
  }
});

test('compare shows the plain difference, never a tie word', () => {
  const html = page('/matn/solishtirish/');
  const data = JSON.parse(region(html, '<script type="application/json" data-cmp-data>', '</script>').replace(/^[^>]*>/, '').replace(/<\/script>$/, ''));
  assert.equal(data.s.tied, undefined);
  assert.ok(data.tasks.every((x) => !('composited' in x)));
});

test('the methodology is short and plain', () => {
  for (const p of ['/metodologiya/', '/en/metodologiya/']) {
    const body = visible(region(page(p), '<main', '</main>'));
    assert.ok(body.length < 2600, `${p}: ${body.length} characters`);
    assert.doesNotMatch(body, /idrockbench report|edited by hand|tahrirlanmaydi|most recent run|eng soʻnggi|eng söñgi|eng söngi/i, p);
  }
});

test('chart cards have no copy-link button', () => {
  assert.doesNotMatch(readFileSync(new URL('index.html', DIST), 'utf8'), /data-chart-link/);
});

test('no page names the serving provider', () => {
  for (const p of allPages()) assert.doesNotMatch(visible(page(p)), /\b(ollama|Provayder|Provider)\b/i, p);
});

test('task descriptions are one plain line each', () => {
  const gone = {
    uz: /Özbek tilida yozilgan|tarjima emas|aralaştirilgan|fazoviy|yolğonçilar|qisman ball beriladi|tekşiruvi hali yöq|manbasi bilan|javobni özi topadi/i,
    en: /Written in Uzbek|not translated|shuffled|spatial|liar|earn partial credit|no Uzbek checker|each with its source|names the answer itself/i,
  };
  for (const slug of ['dtm', 'mantiq', 'korsatma', 'topishmoq']) {
    assert.doesNotMatch(visible(page(`/matn/${slug}/`)), gone.uz, slug);
    assert.doesNotMatch(visible(page(`/en/matn/${slug}/`)), gone.en, slug);
    assert.doesNotMatch(page(`/matn/${slug}/`), gone.uz, `${slug} meta`);
  }
  for (const p of ['/matn/topshiriqlar/', '/en/matn/topshiriqlar/']) assert.doesNotMatch(visible(page(p)), p.startsWith('/en') ? gone.en : gone.uz, p);
});
