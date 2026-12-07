import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/styles/global.css', import.meta.url), 'utf8');
const block = (selector) => {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf('}', start));
};
const tokens = (selector) => Object.fromEntries(
  [...block(selector).matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
);
const dark = tokens("html[data-theme='dark']");

test('dark theme: warm black surfaces, warm text, one gold accent', () => {
  assert.equal(dark.bg, '#0f0e0c');
  assert.equal(dark.card, '#171513');
  assert.equal(dark.ink, '#efebe3');
  assert.equal(dark.lap, '#f2c14e');
  assert.match(dark.bar, /^linear-gradient\(90deg, #[0-9a-f]{6}, #f2c14e\)$/);
});

test('dark chart colours are the validated set, and provisional orange is not the accent gold', () => {
  assert.deepEqual([dark.c1, dark.c2, dark.c3, dark.c4], ['#c2931f', '#1fa3b8', '#9a7af0', '#ec5a86']);
  assert.equal(dark.och, '#ff7650'); // ΔE 17.6 normal, 11.1 deutan from the gold
});

test('light theme keeps its palette and a flat bar', () => {
  const light = tokens(':root');
  assert.equal(light.bg, '#f8f6f1');
  assert.equal(light.lap, '#1f4fa3');
  assert.equal(light.bar, 'var(--lap)');
});
