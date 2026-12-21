// Loads the events and the photos from a public GitHub repository.
//
// Repository layout:
//   <set>/recurring.json     events that repeat every year (fixed Jalali or Gregorian day)
//   <set>/years/<year>.json  events of one year: a Jalali year in iran/, a Gregorian year in spain/
//   hijri.json               the official Hijri month starts
//   backgrounds.json         the daily photos (in backgrounds/)
//   images/...               pictures referenced by events

import { api, eventSets } from './settings.js';
import { toGregorian, isValidJalali, isValidGregorian } from './jalali.js';
import { fromG, toG, dayIndex, gKey } from './calendars.js';

// The event sets: a folder of the data repository, and the calendar of its year files.
export const EVENT_SETS = {
  iran: { calendar: 'jalali' },
  spain: { calendar: 'gregorian' },
};

// The page never waits for GitHub. It renders from the local copy, then checks GitHub
// (at most once in CHECK_INTERVAL_MS), and renders again if the data changed.
const CHECK_INTERVAL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

// Each part of the URL is encoded, so a value cannot add a query, a fragment or another path.
const encodePath = (path) => String(path).split('/').filter(Boolean).map(encodeURIComponent).join('/');

export function rawUrl(s, path) {
  return `https://raw.githubusercontent.com/${encodePath(`${s.owner}/${s.repo}/${s.branch}`)}/${encodePath(path)}`;
}

export function repoUrl(s) {
  return `https://github.com/${s.owner}/${s.repo}`;
}

/** A path in the data repository -> its URL on GitHub. Other hosts are refused (see PRIVACY.md). */
export function imageUrl(s, image) {
  if (!isRepoPath(image)) return null;
  return rawUrl(s, image);
}

/** A relative path inside the data repository: no scheme, no "..", no "." part. */
function isRepoPath(path) {
  if (typeof path !== 'string' || !path || /^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//')) return false;
  return path.split('/').every((part) => part !== '..' && part !== '.');
}

const isObject = (v) => v != null && typeof v === 'object' && !Array.isArray(v);

/**
 * True if data has the shape that the page reads for the file at path. A file from GitHub is not
 * checked by the data repository's validate.mjs before the page reads it, and a file of the wrong
 * shape must not stop the page. null (a file that does not exist) is valid.
 */
export function isValidData(path, data) {
  if (data === null) return true;
  if (!isObject(data)) return false;
  if (path === 'hijri.json') {
    return (data.adjust == null || Number.isInteger(data.adjust))
      && (data.months == null || (Array.isArray(data.months) && data.months.every(
        (m) => isObject(m) && typeof m.month === 'string' && typeof m.start === 'string',
      )));
  }
  if (path === 'backgrounds.json') {
    return Array.isArray(data.backgrounds)
      && data.backgrounds.every((b) => isObject(b) && typeof b.image === 'string');
  }
  return Array.isArray(data.events) && data.events.every(isObject);
}

async function fetchJson(url, optional) {
  // A network that is connected but does not work can hang; stop after FETCH_TIMEOUT_MS.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(url, { cache: 'no-cache', signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 404 && optional) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

/** Repo-relative path -> URL of the copy inside the extension (extension/data/), or null. */
export function bundledUrl(path) {
  if (!isRepoPath(path) || !api?.runtime?.getURL) return null;
  return api.runtime.getURL(`data/${String(path).replace(/^\/+/, '')}`);
}

/** Image paths of the background photos inside the extension. */
export async function bundledBackgroundImages() {
  const data = await bundledJson('backgrounds.json');
  return new Set((data?.backgrounds ?? []).map((b) => b.image));
}

async function bundledJson(path) {
  const url = bundledUrl(path);
  if (!url) return null;
  try {
    const res = await fetch(url);
    const data = res.ok ? await res.json() : null;
    return isValidData(path, data) ? data : null;
  } catch {
    return null;
  }
}

const keyOf = (s, path) => `v2:${prefixOf(s)}:${path}`;

/**
 * Reads one JSON file of the data repository from the computer only (fast, works offline):
 * the copy saved from GitHub, else the copy inside the extension, else null.
 */
async function readLocal(s, path) {
  const key = keyOf(s, path);
  const hit = (await api.storage.local.get(key))[key];
  // A copy saved by an older version is not checked yet: check it here too.
  if (hit?.data != null && isValidData(path, hit.data)) return hit.data;
  return bundledJson(path);
}

/**
 * Downloads files from GitHub and saves them. Files checked less than CHECK_INTERVAL_MS ago
 * are skipped, unless force is true. Errors (offline, timeout, a file of the wrong shape, a full
 * storage) keep the saved copy. Returns true if a saved file changed, so the page can render again.
 */
export async function syncFromGitHub(s, paths, { force = false } = {}) {
  const results = await Promise.all(paths.map(async (path) => {
    const key = keyOf(s, path);
    const hit = (await api.storage.local.get(key))[key];
    if (!force && hit && Date.now() - hit.at < CHECK_INTERVAL_MS) return false;
    try {
      const data = await fetchJson(rawUrl(s, path), true);
      if (!isValidData(path, data)) return false;
      await api.storage.local.set({ [key]: { at: Date.now(), data } });
      return JSON.stringify(data) !== JSON.stringify(hit?.data ?? null);
    } catch {
      return false;
    }
  }));
  return results.some(Boolean);
}

/** The years of the calendar cal (jalali or gregorian) that the days from a to b touch. */
function yearsOf(cal, a, b) {
  const years = [];
  for (let y = fromG(cal, a).y; y <= fromG(cal, b).y; y += 1) years.push(y);
  return years;
}

/** The event files of the sets of s for the days from a to b (Gregorian days). */
export function eventFiles(s, a, b) {
  return eventSets(s).flatMap((set) => [
    `${set}/recurring.json`,
    ...yearsOf(EVENT_SETS[set].calendar, a, b).map((y) => `${set}/years/${y}.json`),
  ]);
}

/** The files that the new tab page uses for the days from a to b. */
export function filesFor(s, a, b) {
  return ['hijri.json', 'backgrounds.json', ...eventFiles(s, a, b)];
}

/** Removes the saved JSON data (the copy inside the extension stays). Saved photos also stay. */
export async function clearCache() {
  await api.storage.local.clear();
}

function parseParts(str) {
  return String(str).split('-').map((p) => Number.parseInt(p, 10));
}

function prefixOf(s) {
  return `${s.owner}/${s.repo}@${s.branch}`;
}

/** hijri.json: official Hijri month starts. Returns null if the file does not exist. */
export async function loadHijri(s) {
  return readLocal(s, 'hijri.json');
}

/** backgrounds.json: the list of daily background photos. Returns [] if the file does not exist. */
export async function loadBackgroundList(s) {
  const data = await readLocal(s, 'backgrounds.json');
  return Array.isArray(data?.backgrounds) ? data.backgrounds : [];
}

/**
 * The last day (a dayIndex) up to which each event set has its year files, from the day a and at
 * most one year after the year of a; null if the year file of a is missing. Without a year file,
 * the lunar holidays and the Easter holidays of that year are unknown.
 */
export async function dataUntil(s, a) {
  let end = Infinity;
  for (const set of eventSets(s)) {
    const cal = EVENT_SETS[set].calendar;
    const first = fromG(cal, a).y;
    let last = null;
    for (const y of [first, first + 1]) {
      if ((await readLocal(s, `${set}/years/${y}.json`)) == null) break;
      last = y;
    }
    if (last == null) return null;
    end = Math.min(end, dayIndex(toG(cal, last + 1, 1, 1)) - 1);
  }
  return end;
}

/**
 * Builds a Map of gKey(day) -> [event] for the Gregorian days from a to b, from the event sets
 * of s. It reads only the local copy; call syncFromGitHub() to update it. An event of the second
 * set with the id of an event on the same day replaces it only if it is a holiday (Christmas is
 * a holiday in Spain, not in Iran).
 */
export async function loadIndex(s, a, b) {
  const lo = dayIndex(a);
  const hi = dayIndex(b);
  const index = new Map();
  const add = (g, ev) => {
    const n = dayIndex(g);
    if (n < lo || n > hi) return;
    const k = gKey(g);
    const list = index.get(k) ?? [];
    const i = list.findIndex((x) => x.id === ev.id);
    if (i < 0) list.push(ev);
    else if (ev.holiday && !list[i].holiday) list[i] = ev;
    index.set(k, list);
  };
  // A date of an event: MM-DD in recurring.json (each year of the range), YYYY-MM-DD in a year file.
  const place = (ev, recurring) => {
    for (const cal of ['jalali', 'gregorian']) {
      if (!ev[cal]) continue;
      const parts = parseParts(ev[cal]);
      const dates = recurring ? yearsOf(cal, a, b).map((y) => [y, ...parts]) : [parts];
      for (const [y, m, d] of dates) {
        if (cal === 'jalali' && isValidJalali(y, m, d)) add(toGregorian(y, m, d), ev);
        if (cal === 'gregorian' && isValidGregorian(y, m, d)) add({ gy: y, gm: m, gd: d }, ev);
      }
      return;
    }
  };

  for (const set of eventSets(s)) {
    const years = yearsOf(EVENT_SETS[set].calendar, a, b);
    const [recurring, ...files] = await Promise.all([
      readLocal(s, `${set}/recurring.json`),
      ...years.map((y) => readLocal(s, `${set}/years/${y}.json`)),
    ]);
    for (const ev of recurring?.events ?? []) place(ev, true);
    for (const file of files) for (const ev of file?.events ?? []) place(ev, false);
  }

  for (const list of index.values()) list.sort((x, y) => Number(!!y.holiday) - Number(!!x.holiday));
  return index;
}

/** Picks the text for the language from a string or a { fa, en, es } object; else English, else Persian. */
export function pick(value, lang) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  return value[lang] ?? value.en ?? value.fa ?? '';
}
