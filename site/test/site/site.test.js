import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative, sep } from 'node:path';
import { DIST, text } from './helpers.js';

const ROOT = fileURLToPath(DIST);

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return htmlFiles(p);
    return d.name.endsWith('.html') ? [p] : [];
  });
}

const PAGES = htmlFiles(ROOT).map((file) => {
  const rel = relative(ROOT, file).split(sep).join('/');
  return { path: `/${rel.replace(/index\.html$/, '')}`, html: readFileSync(file, 'utf8') };
});
const isEn = (p) => p.path.startsWith('/en/');
const visible = (html) => text(html
  .replace(/<script\b[\s\S]*?<\/script>/g, ' ')
  .replace(/<style\b[\s\S]*?<\/style>/g, ' ')
  .replace(/<div class="langs"[\s\S]*?<\/div>/g, ' '));

test('every Uzbek page has an English mirror', () => {
  const uz = PAGES.filter((p) => !isEn(p) && !/http-equiv="refresh"/.test(p.html));
  assert.ok(uz.length >= 30, `only ${uz.length} Uzbek pages`);
  for (const p of uz) {
    assert.ok(PAGES.some((q) => q.path === `/en${p.path}`), `no English page for ${p.path}`);
  }
});

test('every internal link and asset resolves to a built file', () => {
  const broken = new Set();
  for (const p of PAGES) {
    for (const [, url] of p.html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      const bare = decodeURI(url.replace(/[?#].*$/, ''));
      const file = join(ROOT, bare.endsWith('/') ? `${bare}index.html` : bare);
      if (!existsSync(file)) broken.add(`${p.path} → ${url}`);
    }
  }
  assert.deepEqual([...broken], []);
});

test('English pages show no Uzbek interface words', () => {
  const words = /\b(Reyting|Topshiriqlar|Modellar|Solishtirish|etilmagan|tasodif)\b/;
  const hits = PAGES.filter(isEn).map((p) => [p.path, visible(p.html).match(words)?.[0]]).filter(([, w]) => w);
  assert.deepEqual(hits, []);
});

test('no page shows a raw placeholder', () => {
  const hits = PAGES.map((p) => [p.path, visible(p.html).match(/\{[A-Za-z]+\}/)?.[0]]).filter(([, w]) => w);
  assert.deepEqual(hits, []);
});

test('every page declares the language it is written in', () => {
  for (const p of PAGES) {
    const lang = p.html.match(/<html lang="([a-z]+)"/)?.[1];
    assert.equal(lang, isEn(p) ? 'en' : 'uz', p.path);
  }
});

test('language links name each language in its own language and say so', () => {
  for (const p of PAGES) {
    for (const [a] of p.html.matchAll(/<a [^>]*hreflang="(uz|en)"[^>]*>/g)) {
      const want = a.match(/hreflang="(uz|en)"/)[1];
      assert.match(a, new RegExp(`\\slang="${want}"`), `${p.path}: ${a}`);
    }
  }
});

test('the compare tray has a singular template for one picked model', () => {
  const tray = PAGES.find((p) => p.path === '/en/').html.match(/<strong data-tray-count[^>]*>/)[0];
  assert.match(tray, /data-tpl="# models selected"/);
  assert.match(tray, /data-tpl-one="# model selected"/);
});
