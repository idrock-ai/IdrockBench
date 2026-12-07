import { test } from 'node:test';
import assert from 'node:assert/strict';
import { t, path, swapLang, LANGS } from '../../src/lib/i18n.js';
import uz from '../../src/i18n/uz.js';
import en from '../../src/i18n/en.js';

test('both dictionaries have the same keys', () => {
  const a = Object.keys(uz).sort();
  const b = Object.keys(en).sort();
  assert.deepEqual(a.filter((k) => !b.includes(k)), [], 'missing in en');
  assert.deepEqual(b.filter((k) => !a.includes(k)), [], 'missing in uz');
});

test('no dictionary value is empty', () => {
  for (const [lang, d] of [['uz', uz], ['en', en]]) {
    for (const [k, v] of Object.entries(d)) assert.ok(String(v).trim(), `${lang}.${k} is empty`);
  }
});

test('Uzbek copy uses ʻ and ʼ, never a typewriter or curly apostrophe', () => {
  for (const [k, v] of Object.entries(uz)) {
    assert.doesNotMatch(String(v), /['‘’`]/, `uz.${k} has an apostrophe: ${v}`);
  }
});

test('t fills placeholders', () => {
  assert.equal(t('en', 'table.partial', { used: 4, total: 5 }), '4/5');
  assert.doesNotMatch(t('uz', 'table.partial', { used: 4, total: 5 }), /[{}]/);
});

test('t throws on an unknown key', () => {
  assert.throws(() => t('uz', 'no.such.key'));
});

test('path prefixes English with /en', () => {
  assert.deepEqual(LANGS, ['uz', 'en']);
  assert.equal(path('uz', '/'), '/');
  assert.equal(path('en', '/'), '/en/');
  assert.equal(path('en', '/matn/dtm/'), '/en/matn/dtm/');
  assert.equal(path('uz', '/matn/dtm/'), '/matn/dtm/');
});

test('swapLang moves a path between languages', () => {
  assert.equal(swapLang('/en/matn/dtm/', 'uz'), '/matn/dtm/');
  assert.equal(swapLang('/matn/dtm/', 'en'), '/en/matn/dtm/');
  assert.equal(swapLang('/en/', 'uz'), '/');
  assert.equal(swapLang('/en', 'uz'), '/');
  assert.equal(swapLang('/', 'en'), '/en/');
});

test('English counts take the singular for one, Uzbek nouns never change', () => {
  assert.equal(t('en', 'tiles.models', { n: 1 }), '1 model');
  assert.equal(t('en', 'tiles.models', { n: 3 }), '3 models');
  assert.equal(t('en', 'tiles.models', { n: 0 }), '0 models');
  assert.equal(t('en', 'chart.models', { n: 1 }), '1 model');
  assert.equal(t('en', 'table.selected', { n: 1 }), '1 model selected');
  assert.equal(t('en', 'table.selected', { n: 2 }), '2 models selected');
  assert.equal(t('uz', 'chart.models', { n: 1 }), '1 model');
});
