import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toHijri, fromHijri } from '../extension/lib/hijri.js';
import { dayNumber } from '../extension/lib/backgrounds.js';

test('Umm al-Qura base date', () => {
  assert.deepEqual(toHijri(2026, 11, 7), { hy: 1448, hm: 5, hd: 27 });
});

test('adjust moves the date', () => {
  assert.deepEqual(toHijri(2026, 11, 7, { adjust: -1 }), { hy: 1448, hm: 5, hd: 26 });
});

test('a hijri.json of the wrong shape is ignored', () => {
  const base = toHijri(2026, 11, 7);
  assert.deepEqual(toHijri(2026, 11, 7, { months: {} }), base);
  assert.deepEqual(toHijri(2026, 11, 7, { months: [null, { month: 'x', start: 'y' }] }), base);
});

test('official month start wins', () => {
  const data = { months: [{ month: '1448-06', start: '2026-11-11' }, { month: '1448-07', start: '2026-12-10' }] };
  assert.deepEqual(toHijri(2026, 11, 11, data), { hy: 1448, hm: 6, hd: 1 });
  assert.deepEqual(toHijri(2026, 12, 9, data), { hy: 1448, hm: 6, hd: 29 });
  assert.deepEqual(toHijri(2026, 12, 10, data), { hy: 1448, hm: 7, hd: 1 });
});

test('fromHijri inverts toHijri for every day from 1950 to 2100', () => {
  const data = { months: [{ month: '1448-06', start: '2026-11-11' }, { month: '1448-07', start: '2026-12-10' }] };
  for (const d of [null, data, { adjust: 1 }]) {
    for (let ms = Date.UTC(1950, 0, 1); ms < Date.UTC(2100, 0, 1); ms += 86400000) {
      const x = new Date(ms);
      const g = { gy: x.getUTCFullYear(), gm: x.getUTCMonth() + 1, gd: x.getUTCDate() };
      const h = toHijri(g.gy, g.gm, g.gd, d);
      const back = fromHijri(h.hy, h.hm, h.hd, d);
      // At the edge of a listed month, two Gregorian days can give the same Hijri date.
      assert.deepEqual(toHijri(back.gy, back.gm, back.gd, d), h, `fromHijri ${JSON.stringify(h)}`);
    }
  }
});

test('fromHijri known dates and invalid dates', () => {
  const data = { months: [{ month: '1448-06', start: '2026-11-11' }, { month: '1448-07', start: '2026-12-10' }] };
  assert.deepEqual(fromHijri(1448, 5, 27), { gy: 2026, gm: 11, gd: 7 });
  assert.deepEqual(fromHijri(1448, 6, 1, data), { gy: 2026, gm: 11, gd: 11 });
  assert.deepEqual(fromHijri(1448, 7, 1, data), { gy: 2026, gm: 12, gd: 10 });
  assert.equal(fromHijri(1448, 6, 30, data), null); // 1448-06 has 29 days
  assert.equal(fromHijri(1448, 13, 1), null);
  assert.equal(fromHijri(1448, 1, 0), null);
  assert.equal(fromHijri(1448.5, 1, 1), null);
});

test('day number is stable for one local day', () => {
  assert.equal(dayNumber(new Date(2026, 10, 7, 0, 1)), dayNumber(new Date(2026, 10, 7, 23, 59)));
  assert.equal(dayNumber(new Date(2026, 10, 8)) - dayNumber(new Date(2026, 10, 7)), 1);
});
