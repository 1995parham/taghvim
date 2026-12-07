// Run: node --test 'tests/*.test.mjs'
// Store limits on the manifest, which the stores check only at upload.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url), 'utf8'));

test('the description fits the Chrome Web Store limit of 132 characters', () => {
  assert.ok(manifest.description.length <= 132, `${manifest.description.length} characters`);
});

test('the name fits the Chrome Web Store limit of 75 characters', () => {
  assert.ok(manifest.name.length <= 75, `${manifest.name.length} characters`);
});
