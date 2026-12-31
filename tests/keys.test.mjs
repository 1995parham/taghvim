// Run: node --test 'tests/*.test.mjs'
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, dayForKey } from '../extension/newtab/keys.js';
import { fromG, toG } from '../extension/lib/calendars.js';

const G = (gy, gm, gd) => ({ gy, gm, gd });
const today = G(2026, 12, 31);
const opts = { main: 'gregorian', today };

test('the arrow keys move by a day and by a week, also over the end of a year', () => {
  assert.deepEqual(dayForKey('ArrowLeft', today, opts), G(2026, 12, 30));
  assert.deepEqual(dayForKey('ArrowRight', today, opts), G(2027, 1, 1));
  assert.deepEqual(dayForKey('ArrowUp', today, opts), G(2026, 12, 24));
  assert.deepEqual(dayForKey('ArrowDown', today, opts), G(2027, 1, 7));
});

test('in a right-to-left page the left arrow goes to the next day', () => {
  assert.deepEqual(dayForKey('ArrowLeft', today, { ...opts, rtl: true }), G(2027, 1, 1));
  assert.deepEqual(dayForKey('ArrowRight', today, { ...opts, rtl: true }), G(2026, 12, 30));
  assert.deepEqual(dayForKey('ArrowDown', today, { ...opts, rtl: true }), G(2027, 1, 7));
});

test('Page Up and Page Down keep the day, or use the last day of a shorter month', () => {
  assert.deepEqual(dayForKey('PageDown', today, opts), G(2027, 1, 31));
  assert.deepEqual(dayForKey('PageUp', today, opts), G(2026, 11, 30));
  assert.deepEqual(addMonths('gregorian', G(2027, 1, 31), 1), G(2027, 2, 28));
});

test('Page Up and Page Down use the months of the main calendar', () => {
  // 31 Shahrivar -> 30 Mehr, and 30 Esfand 1403 (a leap year) -> 30 Farvardin 1404.
  assert.deepEqual(fromG('jalali', addMonths('jalali', toG('jalali', 1405, 6, 31), 1)), { y: 1405, m: 7, d: 30 });
  assert.deepEqual(fromG('jalali', addMonths('jalali', toG('jalali', 1403, 12, 30), 1)), { y: 1404, m: 1, d: 30 });
  assert.deepEqual(fromG('hijri', addMonths('hijri', toG('hijri', 1448, 1, 10), -1)), { y: 1447, m: 12, d: 10 });
});

test('T goes to today, also on a Persian keyboard, and other keys do nothing', () => {
  for (const key of ['t', 'T', 'ف']) assert.deepEqual(dayForKey(key, G(2020, 1, 1), opts), today);
  for (const key of ['Enter', ' ', 'Tab', 'a', 'Home']) assert.equal(dayForKey(key, today, opts), null);
});
