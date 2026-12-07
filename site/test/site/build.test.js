import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const dist = new URL('../../dist/', import.meta.url);

test('the build writes an Uzbek home page', () => {
  const file = new URL('index.html', dist);
  assert.ok(existsSync(file), 'dist/index.html missing');
  assert.match(readFileSync(file, 'utf8'), /<html lang="uz"/);
});
