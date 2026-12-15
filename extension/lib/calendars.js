// The three calendars of the page. Inside the code a day is a Gregorian { gy, gm, gd };
// a calendar turns it into its own { y, m, d } and back.
import { toJalali, toGregorian, jalaliMonthLength, isValidJalali, isValidGregorian } from './jalali.js';
import { toHijri, fromHijri } from './hijri.js';

const DAY_MS = 86400000;

export const CALENDARS = ['jalali', 'gregorian', 'hijri'];

/** The day g in the calendar cal, as { y, m, d }. hijri is hijri.json (the official month starts). */
export function fromG(cal, g, hijri = null) {
  if (cal === 'jalali') {
    const j = toJalali(g.gy, g.gm, g.gd);
    return { y: j.jy, m: j.jm, d: j.jd };
  }
  if (cal === 'hijri') {
    const h = toHijri(g.gy, g.gm, g.gd, hijri);
    return { y: h.hy, m: h.hm, d: h.hd };
  }
  return { y: g.gy, m: g.gm, d: g.gd };
}

/** The day y/m/d of the calendar cal as a Gregorian day, or null if it does not exist. */
export function toG(cal, y, m, d, hijri = null) {
  if (cal === 'jalali') return isValidJalali(y, m, d) ? toGregorian(y, m, d) : null;
  if (cal === 'hijri') return fromHijri(y, m, d, hijri);
  return isValidGregorian(y, m, d) ? { gy: y, gm: m, gd: d } : null;
}

export function monthLength(cal, y, m, hijri = null) {
  if (cal === 'jalali') return jalaliMonthLength(y, m);
  if (cal === 'hijri') return fromHijri(y, m, 30, hijri) ? 30 : 29;
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** The month m of year y moved by delta months: { y, m }. */
export function shiftMonth({ y, m }, delta) {
  const n = y * 12 + (m - 1) + delta;
  return { y: Math.floor(n / 12), m: (n % 12) + 1 };
}

/** The number of the day since 1970-01-01, to compare and subtract days. */
export function dayIndex(g) {
  return Math.round(Date.UTC(g.gy, g.gm - 1, g.gd) / DAY_MS);
}

export function fromDayIndex(n) {
  const d = new Date(n * DAY_MS);
  return { gy: d.getUTCFullYear(), gm: d.getUTCMonth() + 1, gd: d.getUTCDate() };
}

export function addDays(g, n) {
  return fromDayIndex(dayIndex(g) + n);
}

/** The number of days from a to b (negative if b is before a). */
export function dayDiff(a, b) {
  return dayIndex(b) - dayIndex(a);
}

/** Day of the week, Sunday = 0 ... Saturday = 6. */
export function weekday(g) {
  return new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay();
}

export function todayG(now = new Date()) {
  return { gy: now.getFullYear(), gm: now.getMonth() + 1, gd: now.getDate() };
}

export const gKey = (g) => `${g.gy}-${g.gm}-${g.gd}`;
