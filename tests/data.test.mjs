// Loads the data through loadYearIndex with a fake fetch and storage.
// "GitHub" and "the copy in the extension" both read extension/data/ (data-repo/ is a separate repository).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const store = {};
let offline = false;
globalThis.chrome = {
  storage: { local: {
    get: async (k) => (k in store ? { [k]: store[k] } : {}),
    set: async (o) => Object.assign(store, o),
    clear: async () => { for (const k in store) delete store[k]; },
  } },
  runtime: { getURL: (p) => `bundle:${p}` },
};
globalThis.fetch = async (url) => {
  if (url.startsWith('bundle:')) {
    // The copy inside the extension.
    const path = new URL('../extension/' + url.slice(7), import.meta.url);
    if (!existsSync(path)) return { ok: false, status: 404 };
    return { ok: true, status: 200, json: async () => JSON.parse(readFileSync(path, 'utf8')) };
  }
  fetches += 1;
  if (offline) throw new TypeError('NetworkError');
  const path = new URL('../extension/data/' + url.split('/main/')[1], import.meta.url);
  if (!existsSync(path)) return { ok: false, status: 404 };
  return { ok: true, status: 200, json: async () => JSON.parse(readFileSync(path, 'utf8')) };
};

const { loadIndex, dataUntil, syncFromGitHub, imageUrl, rawUrl, isValidData, clearCache, loadHijri } = await import('../extension/lib/data.js');
const { toGregorian } = await import('../extension/lib/jalali.js');
const { dayIndex } = await import('../extension/lib/calendars.js');

let fetches = 0;
const s = { owner: 'o', repo: 'r', branch: 'main', lang: 'fa', events: 'iran' };
const j = (jy, jm, jd) => toGregorian(jy, jm, jd);
const key = (jy, jm, jd) => { const g = j(jy, jm, jd); return `${g.gy}-${g.gm}-${g.gd}`; };
// The Jalali year 1405: 2026-03-21 to 2027-03-20.
const y1405 = [j(1405, 1, 1), j(1405, 12, 29)];

test('builds the index of 1405', async () => {
  const idx = await loadIndex(s, ...y1405);
  assert.equal(idx.get('2026-3-21')[0].id, 'nowruz-1');
  assert.equal(idx.get('2026-12-25')[0].id, 'christmas');
  assert.equal(idx.get('2027-1-1')[0].id, 'new-year');
  assert.equal(idx.get('2026-7-19')[0].id, 'world-cup-final-2026');
  assert.equal(idx.get(key(1405, 9, 30))[0].id, 'yalda');
  assert.equal(idx.get('2027-3-21'), undefined); // after the range
});

test('missing year file is not an error', async () => {
  const idx = await loadIndex(s, j(1410, 1, 1), j(1410, 1, 31));
  assert.ok(idx.get(key(1410, 1, 13)));
});

test('the Spanish events, and both sets without a duplicate', async () => {
  const es = await loadIndex({ ...s, events: 'spain' }, { gy: 2026, gm: 1, gd: 1 }, { gy: 2026, gm: 12, gd: 31 });
  const christmas = es.get('2026-12-25').find((ev) => ev.id === 'christmas');
  assert.equal(christmas.holiday, true);
  assert.equal(es.get('2026-3-21'), undefined); // no Nowruz in the Spanish set

  const both = await loadIndex({ ...s, events: 'both' }, { gy: 2026, gm: 12, gd: 25 }, { gy: 2026, gm: 12, gd: 25 });
  const list = both.get('2026-12-25').filter((ev) => ev.id === 'christmas');
  assert.equal(list.length, 1);
  assert.equal(list[0].holiday, true); // a holiday in Spain
});

test('next holiday: within the years that have data', async () => {
  const { nextHoliday } = await import('../extension/newtab/countdown.js');
  const index = await loadIndex(s, j(1405, 1, 1), j(1406, 12, 29));
  const end1405 = dayIndex(j(1405, 12, 29));
  const end1406 = dayIndex(j(1406, 12, 29));
  assert.equal(await dataUntil(s, j(1405, 9, 16)), end1406); // 1405 and 1406 have files
  assert.equal(await dataUntil(s, j(1407, 1, 1)), null);

  const next = nextHoliday(index, j(1405, 9, 16), end1405);
  assert.equal(next.days, 16); // 1405-10-02
  assert.equal(next.events[0].holiday, true);
  // Today is a holiday: the next one, the day after.
  assert.equal(nextHoliday(index, j(1405, 1, 1), end1405).days, 1);
  // The last day of 1405: when only 1405 has data, there is no next holiday.
  assert.equal(nextHoliday(index, j(1405, 12, 29), end1405), null);
  assert.equal(nextHoliday(index, j(1405, 12, 29), end1406).days, 1);
});

test('image urls: only paths in the data repository', () => {
  assert.equal(imageUrl(s, 'images/a.svg'), 'https://raw.githubusercontent.com/o/r/main/images/a.svg');
  assert.equal(imageUrl(s, 'javascript:alert(1)'), null);
  assert.equal(imageUrl(s, 'https://tracker.example/pixel.gif'), null); // another host (PRIVACY.md)
  assert.equal(imageUrl(s, '//tracker.example/pixel.gif'), null);
  assert.equal(imageUrl(s, '../../other/repo/main/a.svg'), null);
  assert.equal(imageUrl(s, { src: 'a.svg' }), null);
});

test('raw urls encode each part', () => {
  assert.equal(rawUrl({ ...s, branch: 'feature/x' }, 'iran/recurring.json'),
    'https://raw.githubusercontent.com/o/r/feature/x/iran/recurring.json');
  assert.equal(rawUrl({ ...s, branch: 'a?b#c' }, 'hijri.json'),
    'https://raw.githubusercontent.com/o/r/a%3Fb%23c/hijri.json');
});

test('the shape of the data files', () => {
  assert.ok(isValidData('hijri.json', { adjust: 0, months: [{ month: '1448-06', start: '2026-11-22' }] }));
  assert.ok(isValidData('hijri.json', null)); // the file does not exist
  assert.ok(!isValidData('hijri.json', { months: {} }));
  assert.ok(!isValidData('hijri.json', { adjust: 'x' }));
  assert.ok(!isValidData('hijri.json', { months: [null] }));
  assert.ok(isValidData('backgrounds.json', { backgrounds: [{ image: 'backgrounds/a.webp' }] }));
  assert.ok(!isValidData('backgrounds.json', { backgrounds: [{}] }));
  assert.ok(isValidData('iran/recurring.json', { events: [] }));
  assert.ok(!isValidData('iran/recurring.json', { events: {} }));
  assert.ok(!isValidData('iran/recurring.json', []));
});

test('loadIndex never uses the network', async () => {
  await clearCache();
  const before = fetches;
  const idx = await loadIndex(s, ...y1405); // first run: the copy inside the extension
  assert.equal(idx.get('2026-3-21')[0].id, 'nowruz-1');
  assert.equal(fetches, before);
});

test('offline: sync fails quietly and the local copy stays', async () => {
  await clearCache();
  offline = true;
  try {
    assert.equal(await syncFromGitHub(s, ['iran/recurring.json']), false);
    const idx = await loadIndex(s, ...y1405);
    assert.equal(idx.get('2026-7-19')[0].id, 'world-cup-final-2026');
  } finally {
    offline = false;
  }
});

test('sync saves GitHub data, then skips files checked recently', async () => {
  await clearCache();
  assert.equal(await syncFromGitHub(s, ['iran/recurring.json']), true); // new data
  const before = fetches;
  assert.equal(await syncFromGitHub(s, ['iran/recurring.json']), false); // checked recently
  assert.equal(fetches, before);
  assert.equal(await syncFromGitHub(s, ['iran/recurring.json'], { force: true }), false); // same data
  assert.equal(fetches, before + 1);
});

test('sync keeps the saved copy when GitHub sends a file of the wrong shape', async () => {
  await clearCache();
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => (url.startsWith('bundle:') ? realFetch(url)
    : { ok: true, status: 200, json: async () => ({ months: {} }) });
  try {
    assert.equal(await syncFromGitHub(s, ['hijri.json']), false);
    assert.equal(Object.keys(store).some((k) => k.endsWith(':hijri.json')), false);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('a saved copy of the wrong shape: the copy inside the extension is used', async () => {
  await clearCache();
  await syncFromGitHub(s, ['hijri.json']);
  const storeKey = Object.keys(store).find((k) => k.endsWith(':hijri.json'));
  store[storeKey] = { at: Date.now(), data: { months: {} } }; // saved by an older version
  const hijri = await loadHijri(s);
  assert.ok(Array.isArray(hijri.months));
});

test('a full storage: sync fails quietly', async () => {
  await clearCache();
  const set = globalThis.chrome.storage.local.set;
  globalThis.chrome.storage.local.set = async () => { throw new Error('QUOTA_BYTES quota exceeded'); };
  try {
    assert.equal(await syncFromGitHub(s, ['iran/recurring.json']), false);
  } finally {
    globalThis.chrome.storage.local.set = set;
  }
});

test('the saved copy wins over the copy inside the extension', async () => {
  await clearCache();
  await syncFromGitHub(s, ['iran/recurring.json']);
  const storeKey = Object.keys(store).find((k) => k.endsWith(':iran/recurring.json'));
  store[storeKey] = { at: Date.now(), data: { events: [{ id: 'saved', jalali: '02-02', title: 'x' }] } };
  const idx = await loadIndex(s, ...y1405);
  assert.equal(idx.get(key(1405, 2, 2))[0].id, 'saved');
});

test('background: a photo from the build shows at once; a newer photo waits for the download', async () => {
  const { localBackground, dayNumber } = await import('../extension/lib/backgrounds.js');
  const list = JSON.parse(readFileSync(new URL('../extension/data/backgrounds.json', import.meta.url), 'utf8')).backgrounds;
  const day = dayNumber(new Date(2026, 10, 7));

  const first = await localBackground(s, list, day);
  assert.equal(first.isToday, true);
  assert.equal(first.src, `bundle:data/${first.entry.image}`);

  // Today's photo was added to GitHub after the build: show the closest earlier photo now.
  const today = list[((day % list.length) + list.length) % list.length];
  const newer = list.map((e) => (e === today ? { ...e, id: 'new', image: 'backgrounds/new.jpg' } : e));
  const fallback = await localBackground(s, newer, day);
  assert.equal(fallback.isToday, false);
  assert.notEqual(fallback.entry.id, 'new');
});
