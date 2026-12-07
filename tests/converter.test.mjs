import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDate, toDay } from '../extension/newtab/converter.js';

test('parse dates with Latin, Persian and Arabic digits', () => {
  assert.deepEqual(parseDate('1405/09/16'), [1405, 9, 16]);
  assert.deepEqual(parseDate(' ۱۴۰۵/۹/۱۶ '), [1405, 9, 16]);
  assert.deepEqual(parseDate('٢٠٢٦-١٢-٠٧'), [2026, 12, 7]);
  assert.deepEqual(parseDate('2026 12 7'), [2026, 12, 7]);
  assert.equal(parseDate('1405/09'), null);
  assert.equal(parseDate('1405/09/16/1'), null);
  assert.equal(parseDate('tomorrow'), null);
});

test('convert to the Gregorian day', () => {
  assert.deepEqual(toDay('jalali', [1405, 9, 16], null, 'en'), { g: { gy: 2026, gm: 12, gd: 7 } });
  assert.deepEqual(toDay('gregorian', [2026, 12, 7], null, 'en'), { g: { gy: 2026, gm: 12, gd: 7 } });
  assert.deepEqual(toDay('hijri', [1448, 5, 27], null, 'en'), { g: { gy: 2026, gm: 11, gd: 7 } });
});

test('invalid dates give a short error', () => {
  const data = { months: [{ month: '1448-06', start: '2026-11-11' }, { month: '1448-07', start: '2026-12-10' }] };
  assert.equal(toDay('jalali', [1404, 12, 30], null, 'en').error, 'Esfand 1404 has 29 days.');
  assert.equal(toDay('jalali', [1404, 12, 30], null, 'fa').error, 'اسفند ۱۴۰۴ ۲۹ روز دارد.');
  assert.equal(toDay('gregorian', [2026, 2, 29], null, 'en').error, 'February 2026 has 28 days.');
  assert.equal(toDay('hijri', [1448, 6, 30], data, 'en').error, 'Jumada al-Thani 1448 has 29 days.');
  assert.equal(toDay('jalali', [1405, 13, 1], null, 'en').error, 'The month must be from 1 to 12.');
  assert.equal(toDay('jalali', [99, 1, 1], null, 'en').error, 'The year must be from 1000 to 2000.');
});

test('the edges of the year ranges convert', () => {
  for (const [cal, y] of [['jalali', 1000], ['jalali', 2000], ['gregorian', 1622], ['gregorian', 2621], ['hijri', 1031], ['hijri', 2061]]) {
    assert.ok(toDay(cal, [y, 6, 1], null, 'en').g, `${cal} ${y}`);
  }
});
