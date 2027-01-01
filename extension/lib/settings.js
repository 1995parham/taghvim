export const api = globalThis.browser ?? globalThis.chrome;

// Used only if the build has no data/source.json. The build sets the real default:
// the data repository that it copied (see scripts/sync-data.sh).
export const DEFAULTS = Object.freeze({
  owner: '1995parham',
  repo: 'taghvim-data',
  branch: 'main',
  lang: 'fa', // 'fa', 'en' or 'es'
  calendar: 'auto', // the main calendar: 'jalali', 'gregorian', 'hijri', or 'auto' (see mainCalendar)
  events: 'auto', // the event sets: 'iran', 'spain', 'both', or 'auto' (see eventSets)
  search: true, // show the search box (see search.js)
  topSites: false, // show the most visited sites (needs the optional topSites permission)
  clock: '24', // '24' or '12' hours
  digits: 'auto', // 'auto' (Persian digits in Persian), 'persian' or 'latin'
  showJalali: true, // the calendars beside the main calendar
  showGregorian: true,
  showHijri: true,
  showPhoto: true, // the daily photo; without it the page has a plain gradient
});

let defaults = null;

/** The defaults, with owner, repo, and branch from the data repository of the build. */
export async function loadDefaults() {
  if (defaults) return defaults;
  defaults = { ...DEFAULTS };
  try {
    const res = await fetch(api.runtime.getURL('data/source.json'));
    const src = await res.json();
    const [owner, repo] = String(src.repository).split('/');
    const source = { owner, repo, branch: src.branch || 'main' };
    if (isValidSource(source)) Object.assign(defaults, source);
  } catch {
    // No source.json: keep DEFAULTS.
  }
  return defaults;
}

// The data source. The settings page uses the same patterns (the pattern attributes in options.html).
// A branch can have "/" but no "." or ".." part.
const NAME = /^[A-Za-z0-9_.-]+$/;
const BRANCH = /^(?!.*(?:^|\/)\.{1,2}(?:\/|$))[A-Za-z0-9_./-]+$/;

/** True if owner, repo and branch are valid names for a GitHub URL. */
export function isValidSource({ owner, repo, branch }) {
  return [owner, repo].every((v) => NAME.test(v ?? '') && v !== '.' && v !== '..')
    && BRANCH.test(branch ?? '');
}

export async function loadSettings() {
  const base = await loadDefaults();
  const stored = await api.storage.sync.get(Object.keys(DEFAULTS));
  const s = { ...base, ...stored };
  // Before 1.12.1 this was the name of a search engine, or 'none' for no search box.
  if (typeof s.search !== 'boolean') s.search = s.search !== 'none';
  // A data source that is not valid (an old version saved the branch without a check): use the default.
  if (!isValidSource(s)) Object.assign(s, { owner: base.owner, repo: base.repo, branch: base.branch });
  return s;
}

export async function saveSettings(values) {
  await api.storage.sync.set(values);
}

const SHOW = { jalali: 'showJalali', gregorian: 'showGregorian', hijri: 'showHijri' };

/** The main calendar of the month view and of today's date. 'auto': Jalali in Persian, else Gregorian. */
export function mainCalendar(s) {
  if (s.calendar in SHOW) return s.calendar;
  return s.lang === 'fa' ? 'jalali' : 'gregorian';
}

/** The calendars that the page shows beside the main calendar, in a fixed order. */
export function otherCalendars(s) {
  const main = mainCalendar(s);
  return Object.keys(SHOW).filter((cal) => cal !== main && s[SHOW[cal]]);
}

/** The event sets (folders of the data repository). 'auto': Spain in Spanish, else Iran. */
export function eventSets(s) {
  if (s.events === 'iran' || s.events === 'spain') return [s.events];
  if (s.events === 'both') return ['iran', 'spain'];
  return s.lang === 'es' ? ['spain'] : ['iran'];
}

/**
 * The week of the event set (Sunday = 0): the Iranian week starts on Saturday and rests on
 * Friday, the Spanish week starts on Monday and rests on Sunday. With both sets, the language decides.
 */
export function weekOf(s) {
  const sets = eventSets(s);
  const iran = sets.length === 1 ? sets[0] === 'iran' : s.lang === 'fa';
  return iran ? { first: 6, rest: 5 } : { first: 1, rest: 0 };
}
