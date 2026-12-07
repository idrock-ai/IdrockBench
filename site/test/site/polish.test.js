import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { page, region, slugRows, text, DIST } from './helpers.js';

const home = page('/');
const table = region(home, '<table class="lb"', '</table>');
const thead = region(table, '<thead', '</thead>');
const tbody = region(table, '<tbody', '</tbody>');
const list = slugRows(region(home, '<ol class="plist"', '</ol>'), 'li');
const li = (slug) => list.find((r) => r.slug === slug);

test('board header has one row', () => {
  assert.doesNotMatch(thead, /class="grp"/);
  assert.equal((thead.match(/<tr\b/g) || []).length, 1);
});

test('board rows are one line: no organisation line, no interval strips', () => {
  const rows = slugRows(table);
  for (const r of rows) {
    assert.doesNotMatch(r.body, /<small>/, `${r.slug} has a second line`);
    assert.doesNotMatch(r.body, /class="st"/, `${r.slug} has strips`);
  }
});

test('no legend under the board', () => {
  assert.doesNotMatch(home, /class="lgd"/);
});

test('row details keep the subject and riddle bars only', () => {
  const exp = [...tbody.matchAll(/<tr class="exp"[\s\S]*?<\/tr>/g)].map((m) => m[0]);
  assert.equal(exp.length, 18);
  for (const e of exp) {
    assert.equal((e.match(/<h3>/g) || []).length, 2);
    assert.doesNotMatch(e, /harness|class="lnk"/);
  }
});

test('no results version in page headers, navbar or footer', () => {
  for (const path of ['/', '/en/', '/matn/grafiklar/', '/stt/', '/metodologiya/', '/yangiliklar/']) {
    const html = page(path);
    assert.doesNotMatch(html, /class="ver"|menu-ver|class="ft-line"|ver-chip/, path);
    assert.doesNotMatch(text(region(html, '<header class="phd"', '</header>')), /\bcore\b/, path);
    assert.doesNotMatch(text(region(html, '<footer', '</footer>')), /harness|MIT/, path);
  }
});

test('tasks panel and task cards give the size only', () => {
  const panel = region(home, 'id="tasks-panel"', '</nav>');
  const smalls = [...panel.matchAll(/<small>([\s\S]*?)<\/small>/g)].map((m) => text(m[1]));
  assert.equal(smalls.length, 6);
  for (const s of smalls) assert.doesNotMatch(s, /·|%|chrF|aniqlik|ball/, s);
  assert.doesNotMatch(panel, /<p class="small">/);
  const cards = [...home.matchAll(/<div class="f">([\s\S]*?)<\/div>/g)].map((m) => text(m[1]));
  assert.equal(cards.length, 6);
  for (const s of cards) assert.doesNotMatch(s, /·|%|chrF/, s);
});

test('chart cards show no source footer; the PNG export keeps the source', () => {
  assert.doesNotMatch(home, /class="ccf"/);
  assert.match(home, /<figure class="cc" id="chart-size" data-chart-card data-source="eval\.idrock\.uz/);
});

test('phone list carries the partial mark and flag classes for every metric', () => {
  assert.match(li('alloma-8b').attrs, /data-x-overall="5\/6"/);
  assert.match(li('alloma-8b').body, /<b class="pv">14,39<small>5\/6<\/small><\/b>/);
  assert.match(li('qwen36-27b').attrs, /data-k-reasoning_uz="p"/);
  assert.match(li('qwen35-0.8b').attrs, /data-k-reasoning_uz="c"/);
  assert.match(li('gemma4-31b').attrs, /\sdata-k-dtm(="")?(\s|$)/);
});

test('speech boards show their columns and the empty state, nothing more', () => {
  for (const path of ['/stt/', '/tts/', '/en/stt/', '/en/tts/']) {
    const html = page(path);
    const nav = region(html, '<nav class="r2"', '</nav>');
    assert.equal((nav.match(/class="tab(?: [^"]*)?"/g) || []).length, 1, `${path}: more than one tab`);
    assert.doesNotMatch(nav, /aria-disabled/, path);
    assert.doesNotMatch(html, /class="spg"|class="defs"|class="meta"/, path);
    assert.match(html, /<div class="lbx">[\s\S]*<thead[\s\S]*class="empty-row"[\s\S]*<\/div>/, path);
  }
});

test('subject chart key names the subjects with their markers, no item counts', () => {
  const key = region(region(home, 'id="chart-subjects"', '</figure>'), '<div class="key">', '</div>');
  assert.doesNotMatch(key, /class="muted"|\d{3}/);
  for (const shape of ['circle', 'square', 'diamond', 'triangle']) assert.match(key, new RegExp(`<i class="mk ${shape}"`));
});

test('site links ride at the end of the second row, leaving the first row to boards, search and settings', () => {
  for (const path of ['/', '/en/', '/stt/']) {
    const html = page(path);
    assert.doesNotMatch(region(html, '<header class="r1"', '</header>'), /class="links"/, path);
    assert.match(region(html, '<nav class="r2"', '<div class="mega"') || region(html, '<nav class="r2"', '</main>'), /<nav class="links"/, path);
  }
});

test('model page: no explanatory note, no ± column, no repeated run chips, coverage line only when a task is missing', () => {
  const html = page('/en/matn/model/gemma4-31b/');
  assert.doesNotMatch(html, /class="small note"/);
  assert.doesNotMatch(region(html, '<div class="prof"', '</section>'), /±/);
  const chips = text(region(html, '<div class="chips"', '</div>'));
  assert.doesNotMatch(chips, /Q4_K_M|thinking/i);
  const tiles = region(html, '<div class="tiles', '</dl>');
  assert.doesNotMatch(text(tiles), /scored/);
  const partial = text(region(page('/en/matn/model/alloma-8b/'), '<div class="tiles', '</dl>'));
  assert.match(partial, /5 \/ 6/);
  assert.match(partial, /Reasoning/);
});

test('task page: three tiles, a size chip, a short about panel', () => {
  const html = page('/en/matn/dtm/');
  assert.equal((region(html, '<div class="tiles', '</dl>').match(/<dt>/g) || []).length, 3);
  const chips = text(region(html, '<div class="chips"', '</div>'));
  assert.doesNotMatch(chips, /accuracy|chance|index/i);
  assert.match(chips, /2,062 questions/);
  const spec = text(region(html, '<dl class="spec"', '</dl>'));
  assert.doesNotMatch(spec, /Wilson|hash/i);
});

test('compare page hands the browser what it needs to mark a partial overall, and no footnote', () => {
  const html = page('/matn/solishtirish/');
  const data = JSON.parse(region(html, '<script type="application/json" data-cmp-data>', '</script>').replace(/^[^>]*>/, '').replace(/<\/script>$/, ''));
  assert.equal(data.tasks.length, 6);
  assert.match(data.s.partialTitle, /#u/);
  assert.match(data.s.partialTitle, /#t/);
  assert.doesNotMatch(html, /class="small note"/);
});

test('the old privacy page forwards to the new one', () => {
  const file = new URL('privacy.html', DIST);
  assert.ok(existsSync(file), 'privacy.html not built');
  const html = readFileSync(file, 'utf8');
  assert.match(html, /<meta http-equiv="refresh" content="0; url=\/maxfiylik\/">/);
  assert.match(html, /<link rel="canonical" href="\/maxfiylik\/">/);
  assert.match(html, /<a href="\/maxfiylik\/">/);
});

test('methodology says what the code does about ties, n, provenance and option order', () => {
  const en = text(region(page('/en/metodologiya/'), '<main', '</main>'));
  assert.doesNotMatch(en, /Models whose intervals overlap share a rank|every cell carries n|Each model page shows these/);
  assert.match(en, /equal/);
  const uz = text(region(page('/metodologiya/'), '<main', '</main>'));
  assert.doesNotMatch(uz, /Oraliqlari kesishgan modellar bitta|har bir katak yonida n|Har bir model sahifasi shu/);
  assert.doesNotMatch(text(region(page('/en/matn/dtm/'), '<main', '</main>')), /shuffled on every run/);
  assert.doesNotMatch(text(region(page('/matn/dtm/'), '<main', '</main>')), /har yurgizishda aralashtiriladi/);
});

test('changelog model counts match the commits of those days', () => {
  const en = text(region(page('/en/yangiliklar/'), '<main', '</main>'));
  assert.doesNotMatch(en, /Fourteen models\.|all fourteen models/);
  assert.match(en, /all fifteen models/);
});

const uzPages = ['/', '/matn/topshiriqlar/', '/matn/mantiq/', '/matn/model/alloma-8b/', '/matn/modellar/', '/matn/solishtirish/', '/matn/grafiklar/', '/metodologiya/', '/yangiliklar/', '/maxfiylik/', '/stt/', '/tts/'];
const outsideCode = (html) => text(html.replace(/<code\b[\s\S]*?<\/code>/g, ' ').replace(/<script\b[\s\S]*?<\/script>/g, ' '));

test('Uzbek pages are written in the reform letters', () => {
  for (const p of uzPages) {
    const body = outsideCode(page(p));
    assert.doesNotMatch(body, /[ʻ‘]|[oOgG]['’`]/, `${p} still has oʻ/gʻ`);
    assert.doesNotMatch(body, /\b(uchun|barcha|boshqa|shu|hech|chop|topshiriq\w*)\b/i, `${p} still has sh/ch`);
  }
  const nav = page('/');
  for (const w of ['Topşiriqlar', 'Yangiliklar', 'Özbekça', 'Grafiklar', 'Soliştiriş']) assert.ok(nav.includes(w), w);
  assert.doesNotMatch(outsideCode(nav), /[ōḡñŌḠÑ]/);
  assert.doesNotMatch(outsideCode(nav), /\b(Topshiriq|Solishtirish|Oʻzbekcha|tushunarli)/);
  assert.match(outsideCode(page('/matn/mantiq/')), /töplamidan/);
});

test('English pages keep plain English letters', () => {
  for (const p of uzPages.map((x) => `/en${x}`)) {
    const body = text(page(p).replace(/<div class="langs"[\s\S]*?<\/div>/g, ' ').replace(/<a [^>]*lang="uz"[^>]*>[\s\S]*?<\/a>/g, ' '));
    assert.doesNotMatch(body, /[öğşçÖĞŞÇōḡñ]/, p);
  }
});
