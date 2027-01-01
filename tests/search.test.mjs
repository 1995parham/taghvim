// The search box must use the default search engine of the browser (a rule of the Chrome Web Store).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const queries = [];
globalThis.chrome = { search: { query: async (q) => { queries.push(q); } } };

const { canSearch, search } = await import('../extension/lib/search.js');

test('a search goes to the search API of the browser, in the same tab', async () => {
  assert.ok(canSearch());
  await search('نوروز & nowruz');
  assert.deepEqual(queries, [{ text: 'نوروز & nowruz', disposition: 'CURRENT_TAB' }]);
});

test('without the search API (Safari, Firefox for Android) there is no search', () => {
  const { search: saved } = globalThis.chrome;
  delete globalThis.chrome.search;
  assert.ok(!canSearch());
  globalThis.chrome.search = saved;
});

test('the manifest asks for the search permission and does not change the search engine', () => {
  const manifest = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url), 'utf8'));
  assert.ok(manifest.permissions.includes('search'));
  assert.equal(manifest.chrome_settings_overrides, undefined);
});
