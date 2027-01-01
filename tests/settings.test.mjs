// The data source in the settings: the names that go into the URL of GitHub.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const sync = {};
globalThis.chrome = {
  storage: { sync: { get: async (keys) => Object.fromEntries(keys.filter((k) => k in sync).map((k) => [k, sync[k]])) } },
  runtime: { getURL: (p) => `bundle:${p}` },
};
globalThis.fetch = async () => ({ ok: true, json: async () => ({ repository: '1995parham/taghvim-data', branch: 'main' }) });

const { isValidSource, loadSettings } = await import('../extension/lib/settings.js');

test('valid data sources', () => {
  for (const branch of ['main', 'feature/x', 'release-1.2', 'v1.0_rc']) {
    assert.ok(isValidSource({ owner: 'o', repo: 'r', branch }), branch);
  }
});

test('data sources that are not valid', () => {
  for (const branch of ['', '../x', 'x/..', '.', 'a/./b', 'main?x', 'x#y', 'a b', 'x"y']) {
    assert.ok(!isValidSource({ owner: 'o', repo: 'r', branch }), branch);
  }
  assert.ok(!isValidSource({ owner: '..', repo: 'r', branch: 'main' }));
  assert.ok(!isValidSource({ owner: 'o', repo: 'a/b', branch: 'main' }));
  assert.ok(!isValidSource({ owner: 'o', branch: 'main' }));
});

test('a saved data source that is not valid: the default is used', async () => {
  Object.assign(sync, { owner: 'someone', repo: 'data', branch: '../../x', lang: 'en' });
  const s = await loadSettings();
  assert.deepEqual([s.owner, s.repo, s.branch, s.lang], ['1995parham', 'taghvim-data', 'main', 'en']);
});

test('a valid saved data source is kept', async () => {
  Object.assign(sync, { owner: 'someone', repo: 'data', branch: 'feature/x' });
  const s = await loadSettings();
  assert.deepEqual([s.owner, s.repo, s.branch], ['someone', 'data', 'feature/x']);
});

test('the search setting of a version before 1.12.1: only "none" hides the box', async () => {
  for (const [saved, shown] of [['none', false], ['google', true], ['duckduckgo', true], [false, false], [true, true]]) {
    sync.search = saved;
    assert.equal((await loadSettings()).search, shown, String(saved));
  }
  delete sync.search;
  assert.equal((await loadSettings()).search, true);
});
