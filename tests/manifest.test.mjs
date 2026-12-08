// Run: node --test 'tests/*.test.mjs'
// Store limits on the manifest and the AMO listing, which the stores check only at upload.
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

// The AMO listing (amo-metadata.json), which the release workflow sends with each code release.
const amo = JSON.parse(readFileSync(new URL('../amo-metadata.json', import.meta.url), 'utf8'));

test('each AMO summary fits the limit of 250 characters', () => {
  for (const [locale, summary] of Object.entries(amo.summary)) {
    assert.ok(summary.length <= 250, `${locale}: ${summary.length} characters`);
  }
});

test('the AMO listing has what a listed version needs', () => {
  assert.ok(amo.summary[amo.default_locale], 'a summary in the default locale');
  assert.ok(amo.categories.length > 0, 'a category');
  assert.ok(amo.version.license, 'a license');
});
