import { api, loadSettings, mainCalendar, otherCalendars, weekOf } from '../lib/settings.js';
import { todayG, addDays, fromG, toG, monthLength, shiftMonth, dayDiff, weekday, gKey } from '../lib/calendars.js';
import { loadIndex, loadHijri, syncFromGitHub, filesFor, eventFiles, imageUrl, bundledUrl, repoUrl, pick } from '../lib/data.js';
import { setupConverter } from './converter.js';
import { setupCopy } from './copy.js';
import { dayForKey } from './keys.js';
import { t, num, setDigits, isRtl, capitalize, dateLabel, monthLabel, monthRangeLabel, relativeDays, weekdayName } from '../lib/i18n.js';

const $ = (id) => document.getElementById(id);

// newtab.js checks GitHub for the files of the next year; the month view checks other months itself.
const NEAR_DAYS = 366;

const state = {
  settings: null,
  main: 'jalali', // the main calendar
  others: [], // the calendars shown beside it
  week: null, // { first, rest } from weekOf()
  today: todayG(),
  view: null, // { y, m } in the main calendar
  selected: null, // a Gregorian day
  index: new Map(),
  hijri: null, // hijri.json from the repo, or null
  indexMonth: null,
  error: null,
  token: 0,
};

/** The first and the last day of the month in view, as Gregorian days. */
function monthDays() {
  const { y, m } = state.view;
  const first = toG(state.main, y, m, 1, state.hijri);
  return { first, last: addDays(first, monthLength(state.main, y, m, state.hijri) - 1) };
}

async function ensureIndex(force = false) {
  const key = `${state.view.y}-${state.view.m}`;
  if (!force && state.indexMonth === key) return;
  const { first, last } = monthDays();
  try {
    state.index = await loadIndex(state.settings, first, last);
    state.error = null;
  } catch (err) {
    state.index = new Map();
    state.error = err.message;
  }
  state.indexMonth = key;

  // A month far from today (the user moved the calendar): check GitHub for its files in the background.
  const near = new Set(eventFiles(state.settings, state.today, addDays(state.today, NEAR_DAYS)));
  const far = eventFiles(state.settings, first, last).filter((f) => !near.has(f));
  if (far.length) {
    syncFromGitHub(state.settings, far).then((changed) => {
      if (changed && state.indexMonth === key) render(true);
    });
  }
}

function renderHeader() {
  const { lang } = state.settings;
  const { y, m } = state.view;
  $('month-main').textContent = capitalize(monthLabel(state.main, y, m, lang));
  const { first, last } = monthDays();
  ['month-2', 'month-3'].forEach((id, i) => {
    const cal = state.others[i];
    $(id).hidden = !cal;
    $(id).textContent = cal ? monthRangeLabel(cal, fromG(cal, first, state.hijri), fromG(cal, last, state.hijri), lang) : '';
  });
}

function renderGrid() {
  const { lang } = state.settings;
  const [second] = state.others;
  const days = $('days');
  days.replaceChildren();

  const { first } = monthDays();
  for (let i = 0; i < (weekday(first) - state.week.first + 7) % 7; i += 1) {
    days.append(document.createElement('div'));
  }

  const length = monthLength(state.main, state.view.y, state.view.m, state.hijri);
  for (let d = 1; d <= length; d += 1) {
    const g = addDays(first, d - 1);
    const events = state.index.get(gKey(g)) ?? [];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day';
    if (weekday(g) === state.week.rest) btn.classList.add('rest');
    if (events.some((e) => e.holiday)) btn.classList.add('holiday');
    if (events.length) btn.classList.add('has-event');
    if (dayDiff(state.today, g) === 0) {
      btn.classList.add('today');
      btn.setAttribute('aria-current', 'date');
    }
    // Tab stops only at the selected day; the arrow keys go to the others.
    const selected = dayDiff(state.selected, g) === 0;
    btn.classList.toggle('selected', selected);
    btn.setAttribute('aria-pressed', String(selected));
    btn.tabIndex = selected ? 0 : -1;
    btn.setAttribute('aria-label', [
      `${weekdayName(weekday(g), lang)} ${dateLabel(state.main, fromG(state.main, g, state.hijri), lang)}`,
      ...events.map((e) => pick(e.title, lang)),
    ].join(', '));

    const mainSpan = document.createElement('span');
    mainSpan.className = 'main';
    mainSpan.textContent = num(d, lang);
    btn.append(mainSpan);
    if (second) {
      const subSpan = document.createElement('span');
      subSpan.className = 'sub';
      subSpan.textContent = num(fromG(second, g, state.hijri).d, lang);
      btn.append(subSpan);
    }

    btn.title = [
      ...state.others.map((cal) => dateLabel(cal, fromG(cal, g, state.hijri), lang)),
      ...events.map((e) => pick(e.title, lang)),
    ].join('\n');
    btn.addEventListener('click', () => {
      state.selected = g;
      renderGrid();
      renderDetails();
      focusSelected(); // the new grid has new buttons
    });
    days.append(btn);
  }
}

function focusSelected() {
  $('days').querySelector('.selected')?.focus();
}

function renderDetails() {
  const { lang } = state.settings;
  const g = state.selected;

  $('sel-main').textContent = `${weekdayName(weekday(g), lang)} ${dateLabel(state.main, fromG(state.main, g, state.hijri), lang)}`;
  ['sel-2', 'sel-3'].forEach((id, i) => {
    const cal = state.others[i];
    $(id).hidden = !cal;
    $(id).textContent = cal ? dateLabel(cal, fromG(cal, g, state.hijri), lang) : '';
  });
  const diff = dayDiff(state.today, g);
  $('sel-rel').hidden = diff === 0;
  $('sel-rel').textContent = diff === 0 ? '' : relativeDays(diff, lang);

  const box = $('events');
  box.replaceChildren();
  const events = state.index.get(gKey(g)) ?? [];
  if (!events.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = t(lang, 'noEvents');
    box.append(p);
    return;
  }

  const tpl = $('event-tpl');
  for (const ev of events) {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const img = node.querySelector('.event-img');
    const src = imageUrl(state.settings, ev.image);
    if (src) {
      // The copy inside the extension first (fast, offline); a new image comes from GitHub.
      const local = bundledUrl(ev.image);
      img.addEventListener('error', () => {
        if (img.src !== src) img.src = src;
        else img.remove();
      });
      img.src = local ?? src;
    } else {
      img.remove();
    }
    node.querySelector('.event-title').textContent = pick(ev.title, lang);
    const desc = pick(ev.description, lang);
    node.querySelector('.event-desc').textContent = desc;
    node.querySelector('.event-desc').title = desc;
    if (ev.holiday) {
      const tag = node.querySelector('.tag');
      tag.textContent = t(lang, 'holiday');
      tag.hidden = false;
    }
    box.append(node);
  }
}

function renderError() {
  const el = $('error');
  el.hidden = !state.error;
  el.textContent = state.error ? `${t(state.settings.lang, 'loadError')} ${state.error}` : '';
}

async function render(force = false) {
  const token = ++state.token;
  await ensureIndex(force);
  if (token !== state.token) return; // a newer render started
  renderHeader();
  renderGrid();
  renderDetails();
  renderError();
}

function moveMonth(delta) {
  state.view = shiftMonth(state.view, delta);
  state.selected = toG(state.main, state.view.y, state.view.m, 1, state.hijri);
  render();
}

/** Shows the Gregorian day g in the month view and selects it. */
function showDay(g) {
  const { y, m } = fromG(state.main, g, state.hijri);
  state.view = { y, m };
  state.selected = g;
  return render();
}

/** The keys work when the focus is on the page itself or on a day, so they never take a key from a field. */
async function onKey(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target !== document.body && !$('days').contains(e.target)) return;
  const g = dayForKey(e.key, state.selected, {
    main: state.main,
    today: state.today,
    rtl: isRtl(state.settings.lang),
    hijri: state.hijri,
  });
  if (!g) return;
  e.preventDefault(); // no scroll
  await showDay(g);
  focusSelected();
}

function applyLanguage() {
  const { lang } = state.settings;
  const root = document.documentElement;
  root.lang = lang;
  root.dir = isRtl(lang) ? 'rtl' : 'ltr';
  $('weekdays').replaceChildren(...Array.from({ length: 7 }, (_, i) => {
    const el = document.createElement('div');
    el.textContent = weekdayName((state.week.first + i) % 7, lang, true);
    return el;
  }));
  $('today').textContent = t(lang, 'today');
  $('today').title = `${t(lang, 'today')} (T)`;
  $('prev').title = `${t(lang, 'prev')} (Page Up)`;
  $('next').title = `${t(lang, 'next')} (Page Down)`;
  for (const id of ['sel-main', 'sel-2', 'sel-3']) $(id).title = t(lang, 'copy');
  $('refresh').title = t(lang, 'refresh');
  $('settings').title = t(lang, 'settings');
  const { owner, repo } = state.settings;
  $('source').textContent = `${owner}/${repo}`;
  $('source').title = t(lang, 'source');
  $('source').href = repoUrl(state.settings);
}

async function main() {
  state.settings = await loadSettings();
  setDigits(state.settings.digits);
  state.main = mainCalendar(state.settings);
  state.others = otherCalendars(state.settings);
  state.week = weekOf(state.settings);
  state.hijri = await loadHijri(state.settings);
  const { y, m } = fromG(state.main, state.today, state.hijri);
  state.view = { y, m };
  state.selected = state.today;
  applyLanguage();

  // In RTL the "previous" button sits on the right, so its arrow points right.
  $('prev').addEventListener('click', () => moveMonth(-1));
  $('next').addEventListener('click', () => moveMonth(1));
  $('today').addEventListener('click', () => showDay(state.today));
  document.addEventListener('keydown', onKey);
  setupCopy(document.querySelector('.card'), $('copy-status'), state.settings.lang);
  setupConverter({
    lang: state.settings.lang,
    main: state.main,
    getHijri: () => state.hijri,
    today: state.today,
    onGo: showDay,
  });
  $('refresh').addEventListener('click', async () => {
    const btn = $('refresh');
    btn.disabled = true;
    const { first, last } = monthDays();
    const files = new Set([
      ...filesFor(state.settings, state.today, addDays(state.today, NEAR_DAYS)),
      ...eventFiles(state.settings, first, last),
    ]);
    await syncFromGitHub(state.settings, [...files], { force: true });
    location.reload(); // newtab.js renders its parts again too
  });
  $('settings').addEventListener('click', () => api.runtime.openOptionsPage());

  // newtab.js checks GitHub after the first render; render again if the data changed.
  window.addEventListener('taghvim:data-changed', async () => {
    state.hijri = await loadHijri(state.settings);
    render(true);
  });

  await render();
}

main();
