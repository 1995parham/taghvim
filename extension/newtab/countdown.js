// The countdown to the next holiday, under today's date in the hero.
import { addDays, dayIndex, gKey } from '../lib/calendars.js';
import { dataUntil, pick } from '../lib/data.js';
import { countdownLabel } from '../lib/i18n.js';

const LOOK_AHEAD_DAYS = 366;

/**
 * The first day after the Gregorian day g with a holiday in the index, at most one year ahead and
 * not after the day until (a dayIndex: the last day with data). Returns { days, events } or null.
 */
export function nextHoliday(index, g, until) {
  for (let i = 1; i <= LOOK_AHEAD_DAYS && dayIndex(g) + i <= until; i += 1) {
    const events = (index.get(gKey(addDays(g, i))) ?? []).filter((ev) => ev.holiday);
    if (events.length) return { days: i, events };
  }
  return null;
}

/** Shows "12 days until Nowruz". index holds the events of the next LOOK_AHEAD_DAYS days. */
export async function renderCountdown(s, g, index) {
  const { lang } = s;
  // Without a year file the lunar and the Easter holidays of that year are unknown: stop there.
  const until = await dataUntil(s, g);
  const next = until == null ? null : nextHoliday(index, g, until);
  const el = document.getElementById('hero-countdown');
  el.hidden = !next;
  if (!next) return;
  el.textContent = countdownLabel(next.days, next.events.map((ev) => pick(ev.title, lang)).join(' · '), lang);
  el.title = next.events.map((ev) => pick(ev.description, lang)).filter(Boolean).join('\n');
}
