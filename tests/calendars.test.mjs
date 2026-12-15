import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromG, toG, monthLength, shiftMonth, addDays, dayDiff, weekday } from '../extension/lib/calendars.js';
import { dateLabel, dayMonthLabel, monthRangeLabel, relativeDays, countdownLabel, weekdayName } from '../extension/lib/i18n.js';
import { mainCalendar, otherCalendars, eventSets, weekOf } from '../extension/lib/settings.js';

const g = { gy: 2026, gm: 12, gd: 7 };

test('a day in each calendar and back', () => {
  assert.deepEqual(fromG('jalali', g), { y: 1405, m: 9, d: 16 });
  assert.deepEqual(fromG('gregorian', g), { y: 2026, m: 12, d: 7 });
  assert.deepEqual(fromG('hijri', { gy: 2026, gm: 11, gd: 7 }), { y: 1448, m: 5, d: 27 });
  for (const cal of ['jalali', 'gregorian', 'hijri']) {
    const p = fromG(cal, g);
    assert.deepEqual(toG(cal, p.y, p.m, p.d), g, cal);
  }
  assert.equal(toG('gregorian', 2026, 2, 29), null);
  assert.equal(toG('jalali', 1404, 12, 30), null);
});

test('month lengths and moves', () => {
  assert.equal(monthLength('jalali', 1403, 12), 30);
  assert.equal(monthLength('gregorian', 2028, 2), 29);
  assert.ok([29, 30].includes(monthLength('hijri', 1448, 6)));
  assert.deepEqual(shiftMonth({ y: 1405, m: 12 }, 1), { y: 1406, m: 1 });
  assert.deepEqual(shiftMonth({ y: 2026, m: 1 }, -1), { y: 2025, m: 12 });
});

test('days and weekdays', () => {
  assert.equal(weekday({ gy: 2026, gm: 11, gd: 7 }), 6); // Saturday
  assert.deepEqual(addDays({ gy: 2026, gm: 12, gd: 31 }, 1), { gy: 2027, gm: 1, gd: 1 });
  assert.equal(dayDiff({ gy: 2027, gm: 3, gd: 20 }, { gy: 2027, gm: 3, gd: 21 }), 1);
  assert.equal(dayDiff(g, { gy: 2026, gm: 11, gd: 25 }), -12);
  assert.equal(weekdayName(1, 'es'), 'Lunes');
  assert.equal(weekdayName(5, 'fa'), 'جمعه');
});

test('labels in the three languages', () => {
  assert.equal(dateLabel('gregorian', fromG('gregorian', g), 'es'), '7 de diciembre de 2026');
  assert.equal(dateLabel('jalali', fromG('jalali', g), 'en'), '16 Azar 1405');
  assert.equal(dateLabel('jalali', fromG('jalali', g), 'fa'), '۱۶ آذر ۱۴۰۵');
  assert.equal(dayMonthLabel('gregorian', fromG('gregorian', g), 'es'), '7 de diciembre');
  assert.equal(monthRangeLabel('gregorian', { y: 2026, m: 11 }, { y: 2026, m: 12 }, 'es'), 'noviembre – diciembre de 2026');
  assert.equal(monthRangeLabel('gregorian', { y: 2026, m: 12 }, { y: 2027, m: 1 }, 'en'), 'December 2026 – January 2027');
  assert.equal(relativeDays(1, 'es'), 'Mañana');
  assert.equal(relativeDays(40, 'es'), 'dentro de 40 días');
  assert.equal(relativeDays(-12, 'es'), 'hace 12 días');
  assert.equal(relativeDays(40, 'fa'), '۴۰ روز دیگر');
  assert.equal(relativeDays(-12, 'en'), '12 days ago');
  assert.equal(countdownLabel(12, 'Navidad', 'es'), '12 días para Navidad');
});

test('the settings that follow the language', () => {
  const base = { calendar: 'auto', events: 'auto', showJalali: true, showGregorian: true, showHijri: false };
  assert.equal(mainCalendar({ ...base, lang: 'fa' }), 'jalali');
  assert.equal(mainCalendar({ ...base, lang: 'es' }), 'gregorian');
  assert.equal(mainCalendar({ ...base, lang: 'fa', calendar: 'hijri' }), 'hijri');
  assert.deepEqual(otherCalendars({ ...base, lang: 'es' }), ['jalali']);
  assert.deepEqual(eventSets({ ...base, lang: 'en' }), ['iran']);
  assert.deepEqual(eventSets({ ...base, lang: 'es' }), ['spain']);
  assert.deepEqual(eventSets({ ...base, lang: 'fa', events: 'both' }), ['iran', 'spain']);
  assert.deepEqual(weekOf({ ...base, lang: 'en' }), { first: 6, rest: 5 });
  assert.deepEqual(weekOf({ ...base, lang: 'es' }), { first: 1, rest: 0 });
  assert.deepEqual(weekOf({ ...base, lang: 'fa', events: 'both' }), { first: 6, rest: 5 });
  assert.deepEqual(weekOf({ ...base, lang: 'es', events: 'both' }), { first: 1, rest: 0 });
});
