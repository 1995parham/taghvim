// Hijri (lunar) date. Works offline.
//
// The base is the Umm al-Qura calendar from the browser (ICU). Iran sets the official
// month starts by moon sighting, so they can differ by one day. hijri.json in the data
// repository corrects this:
//   { "adjust": 0, "months": [{ "month": "1448-06", "start": "2026-11-22" }] }
// - "months": official month starts (Gregorian date of day 1). List them in sequence.
// - "adjust": days to add to the Umm al-Qura date when no listed month matches.

const DAY_MS = 86400000;
const UNIX_EPOCH_JDN = 2440588; // the Julian day number of 1970-01-01

const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC',
});

function fromIntl(ms) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { hy: Number.parseInt(p.year, 10), hm: Number(p.month), hd: Number(p.day) };
}

export function toHijri(gy, gm, gd, data = null) {
  const t = Date.UTC(gy, gm - 1, gd);

  // An official month start wins if the date is in the first 30 days after it.
  let best = null;
  for (const m of Array.isArray(data?.months) ? data.months : []) {
    if (m == null || typeof m !== 'object') continue;
    const [hy, hm] = String(m.month).split('-').map(Number);
    const [sy, sm, sd] = String(m.start).split('-').map(Number);
    if (![hy, hm, sy, sm, sd].every(Number.isInteger)) continue;
    const start = Date.UTC(sy, sm - 1, sd);
    const diff = Math.round((t - start) / DAY_MS);
    if (diff >= 0 && diff < 30 && (!best || start > best.start)) best = { start, hy, hm, hd: diff + 1 };
  }
  if (best) return { hy: best.hy, hm: best.hm, hd: best.hd };

  const adjust = Number.isInteger(data?.adjust) ? data.adjust : 0;
  return fromIntl(t + adjust * DAY_MS);
}

/**
 * Hijri -> Gregorian, the inverse of toHijri() with the same corrections (data).
 * Returns null if the date does not exist, for example day 30 of a month of 29 days.
 */
export function fromHijri(hy, hm, hd, data = null) {
  if (![hy, hm, hd].every(Number.isInteger) || hm < 1 || hm > 12 || hd < 1 || hd > 30) return null;
  // The arithmetic Islamic calendar is at most a few days from Umm al-Qura and the official
  // month starts: start there and look at the days around it with toHijri().
  const jdn = hd + Math.ceil(29.5 * (hm - 1)) + (hy - 1) * 354 + Math.floor((3 + 11 * hy) / 30) + 1948439;
  const guess = (jdn - UNIX_EPOCH_JDN) * DAY_MS;
  for (let i = 0; i <= 30; i += 1) {
    const off = i % 2 ? (i + 1) / 2 : -i / 2; // 0, 1, -1, 2, -2, ...
    const d = new Date(guess + off * DAY_MS);
    const g = { gy: d.getUTCFullYear(), gm: d.getUTCMonth() + 1, gd: d.getUTCDate() };
    const h = toHijri(g.gy, g.gm, g.gd, data);
    if (h.hy === hy && h.hm === hm && h.hd === hd) return g;
  }
  return null;
}
