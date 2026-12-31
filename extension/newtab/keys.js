// The keys of the month view: which day a key press goes to.
import { addDays, fromG, toG, monthLength, shiftMonth } from '../lib/calendars.js';

/** The day g moved by delta months of the calendar cal; a shorter month gives its last day. */
export function addMonths(cal, g, delta, hijri = null) {
  const p = fromG(cal, g, hijri);
  const { y, m } = shiftMonth(p, delta);
  return toG(cal, y, m, Math.min(p.d, monthLength(cal, y, m, hijri)), hijri) ?? g;
}

/**
 * The Gregorian day that a key goes to from the day g, or null for any other key.
 * In a right-to-left page the next day is on the left, so the left arrow goes to it.
 */
export function dayForKey(key, g, { main, today, rtl = false, hijri = null }) {
  switch (key) {
    case 'ArrowLeft': return addDays(g, rtl ? 1 : -1);
    case 'ArrowRight': return addDays(g, rtl ? -1 : 1);
    case 'ArrowUp': return addDays(g, -7);
    case 'ArrowDown': return addDays(g, 7);
    case 'PageUp': return addMonths(main, g, -1, hijri);
    case 'PageDown': return addMonths(main, g, 1, hijri);
    case 't':
    case 'T':
    case 'ف': // the T key of a Persian keyboard
      return today;
    default: return null;
  }
}
