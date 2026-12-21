// Extra parts of the new tab page. calendar.js renders the calendar card.
import { api, loadSettings, mainCalendar, otherCalendars } from '../lib/settings.js';
import { ENGINES, searchUrl } from '../lib/search.js';
import { todayG, addDays, fromG, weekday, gKey } from '../lib/calendars.js';
import { loadIndex, loadHijri, loadBackgroundList, syncFromGitHub, filesFor, imageUrl, bundledUrl, pick } from '../lib/data.js';
import { BUILTIN, localBackground, photoAt, prefetchBackgrounds, dayNumber, loadChoice, saveChoice } from '../lib/backgrounds.js';
import { num, t, setDigits, dateLabel, dayMonthLabel, relativeDays, weekdayName } from '../lib/i18n.js';
import { renderCountdown } from './countdown.js';

const $ = (id) => document.getElementById(id);
const UPCOMING_DAYS = 60;
const UPCOMING_MAX = 6;
// The index covers a year: the countdown looks that far for the next holiday.
const INDEX_DAYS = 366;

function tickClock(s) {
  const { lang } = s;
  const now = new Date();
  const h = now.getHours();
  const mm = String(now.getMinutes()).padStart(2, '0');
  if (s.clock === '12') {
    const suffix = document.createElement('span');
    suffix.className = 'clock-ampm';
    suffix.textContent = h < 12 ? t(lang, 'am') : t(lang, 'pm');
    $('clock').replaceChildren(num(`${h % 12 || 12}:${mm}`, lang), suffix);
  } else {
    $('clock').textContent = num(`${String(h).padStart(2, '0')}:${mm}`, lang);
  }
  $('clock-tz').textContent = timeZoneLabel(now, lang);
}

// The system time zone, for example "Europe/Madrid · UTC+1". The offset is read on each
// tick, so it follows daylight saving time and a change of the system time zone.
function timeZoneLabel(now, lang) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  const off = -now.getTimezoneOffset();
  const h = Math.floor(Math.abs(off) / 60);
  const m = Math.abs(off) % 60;
  const utc = `UTC${off < 0 ? '−' : '+'}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
  return num([zone.replaceAll('_', ' '), utc].filter(Boolean).join(' · '), lang);
}

function renderHero(s, g, events, hijri) {
  const { lang } = s;
  const main = mainCalendar(s);
  $('hero-weekday').textContent = weekdayName(weekday(g), lang);
  const label = dateLabel(main, fromG(main, g, hijri), lang);
  $('hero-main').textContent = label;
  // A long date ("15 de diciembre de 2026", a long Hijri month) gets a smaller font to stay on one line.
  $('hero-main').classList.toggle('long', label.length > 20);
  const others = otherCalendars(s);
  ['hero-2', 'hero-3'].forEach((id, i) => {
    const cal = others[i];
    $(id).hidden = !cal;
    $(id).textContent = cal ? dateLabel(cal, fromG(cal, g, hijri), lang) : '';
  });
  $('hero-events').replaceChildren(...events.map((ev) => {
    const chip = document.createElement('span');
    chip.className = ev.holiday ? 'chip holiday' : 'chip';
    chip.textContent = pick(ev.title, lang);
    chip.title = pick(ev.description, lang);
    return chip;
  }));
}

function renderUpcoming(s, today, index, hijri) {
  const { lang } = s;
  const main = mainCalendar(s);
  const [second] = otherCalendars(s);
  $('upcoming-title').textContent = t(lang, 'upcoming');
  const list = $('upcoming');
  list.replaceChildren();

  for (let i = 1; i <= UPCOMING_DAYS && list.children.length < UPCOMING_MAX; i += 1) {
    const g = addDays(today, i);
    const day = fromG(main, g, hijri);
    for (const ev of index.get(gKey(g)) ?? []) {
      if (list.children.length >= UPCOMING_MAX) break;
      const li = document.createElement('li');

      const src = imageUrl(s, ev.image);
      let thumb;
      if (src) {
        thumb = document.createElement('img');
        thumb.alt = '';
        // The copy inside the extension first (fast, offline); a new image comes from GitHub.
        const local = bundledUrl(ev.image);
        const img = thumb;
        img.addEventListener('error', () => {
          if (img.src !== src) img.src = src;
          else img.style.visibility = 'hidden';
        });
        img.src = local ?? src;
      } else {
        thumb = document.createElement('div');
        thumb.className = 'ph';
        thumb.textContent = num(day.d, lang);
      }

      const info = document.createElement('div');
      info.className = 'info';
      const name = document.createElement('div');
      name.className = ev.holiday ? 'name holiday' : 'name';
      name.textContent = pick(ev.title, lang);
      const when = document.createElement('div');
      when.className = 'when';
      when.textContent = `${weekdayName(weekday(g), lang)} ${dayMonthLabel(main, day, lang)}`
        + (second ? ` · ${dayMonthLabel(second, fromG(second, g, hijri), lang)}` : '');
      info.append(name, when);

      const left = document.createElement('div');
      left.className = 'left';
      left.textContent = relativeDays(i, lang);

      li.title = pick(ev.description, lang);
      li.append(thumb, info, left);
      list.append(li);
    }
  }

  if (!list.children.length) {
    const li = document.createElement('li');
    li.textContent = t(lang, 'noUpcoming');
    list.append(li);
  }
}

function renderLocation(s, entry) {
  const { lang } = s;
  $('loc-place').textContent = pick(entry.place, lang);
  $('loc-region').textContent = pick(entry.region, lang);
  const desc = pick(entry.description, lang);
  $('loc-desc').textContent = desc;
  $('loc-desc').hidden = !desc;
  const credit = $('loc-credit');
  credit.textContent = entry.credit ?? '';
  if (/^https:\/\//.test(entry.source ?? '')) credit.href = entry.source;
  else credit.removeAttribute('href');
  document.querySelector('.loc-place').hidden = !pick(entry.place, lang);
}

let latestPhoto = null;

/** Removes a photo, and frees its object URL (a photo from the cache). */
function removePhoto(img) {
  if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
  img.remove();
}

/**
 * Shows a photo. A new photo fades in over the old one, then the old one is removed.
 * Only the most recently requested photo stays, even if an older one loads later.
 */
function showPhoto(s, entry, src) {
  const box = document.querySelector('.bg');
  const img = document.createElement('img');
  img.alt = '';
  img.style.objectPosition = entry.position ?? 'center';
  latestPhoto = img;
  img.addEventListener('load', () => {
    if (img !== latestPhoto) {
      removePhoto(img); // a newer photo was requested
      return;
    }
    img.classList.add('ready');
    renderLocation(s, entry);
    setTimeout(() => {
      for (const old of box.querySelectorAll('img')) if (old !== latestPhoto) removePhoto(old);
    }, 500);
  }, { once: true });
  img.addEventListener('error', () => {
    removePhoto(img);
    // A broken photo: use the photo inside the extension.
    if (img === latestPhoto && entry !== BUILTIN) showPhoto(s, BUILTIN, BUILTIN.src);
  }, { once: true });
  img.src = src;
  box.append(img);
}

async function renderData(s, g) {
  let index = new Map();
  const hijri = await loadHijri(s);
  try {
    index = await loadIndex(s, g, addDays(g, INDEX_DAYS));
  } catch {
    // calendar.js shows the load error.
  }
  renderHero(s, g, index.get(gKey(g)) ?? [], hijri);
  renderUpcoming(s, g, index, hijri);
  await renderCountdown(s, g, index);
}

function renderSearch(s) {
  const engine = ENGINES[s.search];
  if (!engine) return; // 'none' or unknown: keep it hidden
  const form = $('search');
  const input = $('q');
  input.placeholder = `${t(s.lang, 'searchWith')} ${engine.name}`;
  form.hidden = false;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) location.href = searchUrl(s.search, q);
  });
}

/** The most visited sites. Shown only if the setting is on and the browser gave the permission. */
async function renderTopSites(s) {
  if (!s.topSites || !api.permissions) return;
  try {
    if (!(await api.permissions.contains({ permissions: ['topSites'] })) || !api.topSites) return;
    // Firefox accepts options (and gives favicons); Chrome takes no options. Chrome 148+ also
    // has the browser namespace, so look for runtime.getBrowserInfo, which only Firefox has.
    const isFirefox = typeof api.runtime?.getBrowserInfo === 'function';
    const sites = (await (isFirefox ? api.topSites.get({ limit: 8, includeFavicon: true }) : api.topSites.get())).slice(0, 8);
    const nav = $('sites');
    nav.replaceChildren(...sites.filter((x) => /^https?:/.test(x.url)).map((x) => {
      const host = new URL(x.url).hostname.replace(/^www\./, '');
      const a = document.createElement('a');
      a.className = 'site';
      a.href = x.url;
      a.title = x.title || host;
      const icon = document.createElement('span');
      icon.className = 'site-icon';
      if (x.favicon) {
        const img = document.createElement('img');
        img.alt = '';
        img.src = x.favicon;
        icon.append(img);
      } else {
        icon.textContent = host.charAt(0).toUpperCase();
      }
      const name = document.createElement('span');
      name.className = 'site-name';
      name.textContent = host;
      a.append(icon, name);
      return a;
    }));
    nav.hidden = !nav.children.length;
  } catch {
    // No permission or no API (Safari): show nothing.
  }
}

/** The ‹ › buttons. getList() returns the current photo list (it can change after a sync). */
function setupPhotoButtons(s, getList, day, photo) {
  $('bg-prev').title = t(s.lang, 'prevPhoto');
  $('bg-next').title = t(s.lang, 'nextPhoto');
  const buttons = [$('bg-prev'), $('bg-next')];

  async function step(delta) {
    const list = getList();
    if (!list.length) return;
    buttons.forEach((b) => { b.disabled = true; });
    try {
      // Skip photos that are not on the computer and cannot download (offline).
      for (let tries = 0; tries < list.length; tries += 1) {
        photo.offset = (((photo.offset + delta) % list.length) + list.length) % list.length;
        const p = await photoAt(s, list, day + photo.offset);
        if (p) {
          photo.chosen = true;
          showPhoto(s, p.entry, p.src);
          await saveChoice(day, photo.offset);
          return;
        }
      }
    } finally {
      buttons.forEach((b) => { b.disabled = false; });
    }
  }

  $('bg-prev').addEventListener('click', () => step(-1));
  $('bg-next').addEventListener('click', () => step(1));
}

async function main() {
  const s = await loadSettings();
  setDigits(s.digits);
  document.title = t(s.lang, 'newTab');
  tickClock(s);
  setInterval(() => tickClock(s), 1000);
  // Show a change of the settings at once (for example from the settings page in another tab).
  api.storage.onChanged?.addListener((changes, area) => {
    if (area === 'sync') location.reload();
  });

  const today = todayG();
  const day = dayNumber();

  // 1. Render at once from the computer. Nothing here waits for the network.
  // Without the daily photo, newtab.css shows a gradient and hides the location.
  document.documentElement.classList.toggle('no-photo', !s.showPhoto);
  let list = s.showPhoto ? await loadBackgroundList(s) : [];
  const photo = { offset: await loadChoice(day), chosen: false };
  const first = s.showPhoto ? await localBackground(s, list, day + photo.offset) : null;
  if (first) {
    showPhoto(s, first.entry, first.src);
    setupPhotoButtons(s, () => list, day, photo);
  }
  renderSearch(s);
  // An error here must not stop step 2: the next data from GitHub can correct it.
  await renderData(s, today).catch((err) => console.error(err));
  renderTopSites(s);
  document.documentElement.dataset.renderedMs = String(Math.round(performance.now()));

  // 2. Then check GitHub, and render again only if the data changed.
  if (await syncFromGitHub(s, filesFor(s, today, addDays(today, INDEX_DAYS)))) {
    await renderData(s, today).catch((err) => console.error(err));
    window.dispatchEvent(new CustomEvent('taghvim:data-changed'));
    if (s.showPhoto) list = await loadBackgroundList(s);
  }
  if (!first) return;

  // 3. Fade in the photo of today if it was not on the computer (unless the user chose one),
  //    then save the photos of the next days.
  if (!first.isToday && !photo.chosen) {
    const todays = await photoAt(s, list, day + photo.offset);
    if (todays && !photo.chosen) showPhoto(s, todays.entry, todays.src);
  }
  await prefetchBackgrounds(s, list, day + photo.offset);
}

main();
