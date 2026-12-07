// The countdown to the next holiday, under today's date in the hero.
import { toGregorian, toJalali, jKey } from '../lib/jalali.js';
import { hasYearData, pick } from '../lib/data.js';
import { num } from '../lib/i18n.js';

const DAY_MS = 86400000;
const LOOK_AHEAD_DAYS = 366;

/**
 * The first day after j with a holiday in the index, at most one year ahead and only in the
 * Jalali years of the list (the years that have data). Returns { days, events } or null.
 */
export function nextHoliday(index, j, years) {
  const start = toGregorian(j.jy, j.jm, j.jd);
  const base = Date.UTC(start.gy, start.gm - 1, start.gd);
  for (let i = 1; i <= LOOK_AHEAD_DAYS; i += 1) {
    const d = new Date(base + i * DAY_MS);
    const dj = toJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    if (!years.includes(dj.jy)) break;
    const events = (index.get(jKey(dj.jy, dj.jm, dj.jd)) ?? []).filter((ev) => ev.holiday);
    if (events.length) return { days: i, events };
  }
  return null;
}

function countdownLabel(days, title, lang) {
  if (lang === 'fa') return days === 1 ? `فردا: ${title}` : `${num(days, lang)} روز تا ${title}`;
  return days === 1 ? `Tomorrow: ${title}` : `${days} days until ${title}`;
}

/** Shows "12 days until Nowruz". index holds the events of the Jalali years j.jy and j.jy + 1. */
export async function renderCountdown(s, j, index) {
  const { lang } = s;
  // Without years/<jy>.json the lunar holidays of that year are unknown: do not look into it.
  const years = [];
  for (const y of [j.jy, j.jy + 1]) {
    if (!(await hasYearData(s, y))) break;
    years.push(y);
  }
  const next = nextHoliday(index, j, years);
  const el = document.getElementById('hero-countdown');
  el.hidden = !next;
  if (!next) return;
  el.textContent = countdownLabel(next.days, next.events.map((ev) => pick(ev.title, lang)).join(' · '), lang);
  el.title = next.events.map((ev) => pick(ev.description, lang)).filter(Boolean).join('\n');
}
