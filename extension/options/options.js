import { api, DEFAULTS, loadDefaults, loadSettings, saveSettings, mainCalendar, isValidSource } from '../lib/settings.js';
import { rawUrl, clearCache, eventFiles } from '../lib/data.js';
import { todayG, addDays } from '../lib/calendars.js';
import { LANGS, isRtl } from '../lib/i18n.js';
import { canSearch } from '../lib/search.js';

const $ = (id) => document.getElementById(id);
const form = $('form');

// The texts of the page, in the language that the form shows. data-i18n names a key.
const TEXT = {
  fa: {
    title: 'تنظیمات تقویم',
    subtitle: 'تنظیمات زبانه‌ی جدید. هر تغییر بی‌درنگ ذخیره می‌شود.',
    general: 'عمومی',
    lang: 'زبان',
    digits: 'ارقام',
    digitsHint: '«خودکار»: ارقام فارسی در رابط فارسی',
    auto: 'خودکار',
    clock: 'ساعت',
    h24: '۲۴ ساعته',
    h12: '۱۲ ساعته',
    calendars: 'تقویم‌ها و رویدادها',
    main: 'تقویم اصلی',
    mainHint: 'تقویم نمای ماه و تاریخ امروز. «خودکار»: شمسی در رابط فارسی، میلادی در زبان‌های دیگر',
    jalali: 'هجری شمسی',
    gregorian: 'میلادی',
    hijri: 'هجری قمری',
    jalaliShort: 'شمسی',
    gregorianShort: 'میلادی',
    hijriShort: 'قمری',
    events: 'رویدادها و تعطیلات',
    eventsHint: '«خودکار»: اسپانیا در رابط اسپانیایی، ایران در زبان‌های دیگر. هفته‌ی ایران از شنبه و هفته‌ی اسپانیا از دوشنبه آغاز می‌شود',
    iran: 'ایران',
    spain: 'اسپانیا',
    both: 'هر دو',
    newtab: 'زبانه‌ی جدید',
    photo: 'عکس روز',
    photoHint: 'بدون آن، پس‌زمینه یک رنگ‌مایه‌ی ساده است',
    search: 'کادر جستجو',
    searchHint: 'با موتور جستجوی پیش‌فرض مرورگر',
    topSites: 'سایت‌های پربازدید',
    topSitesHint: 'مرورگر برای این گزینه اجازه می‌خواهد',
    source: 'منبع داده',
    sourceHint: 'مخزن باید عمومی باشد. افزونه این پرونده‌ها را از آن می‌خواند: iran/ و spain/ (هر کدام با recurring.json و years/<سال>.json)، hijri.json، backgrounds.json، images/ و backgrounds/.',
    owner: 'مالک در گیت‌هاب',
    repo: 'مخزن',
    branch: 'شاخه',
    save: 'ذخیره',
    test: 'آزمایش اتصال',
    reset: 'بازگشت به پیش‌فرض',
    saved: 'ذخیره شد',
    resetDone: 'تنظیمات پیش‌فرض برگشت',
    invalid: 'نام مالک یا مخزن درست نیست',
    noTopSites: 'مرورگر اجازه‌ی دسترسی به سایت‌های پربازدید را نداد',
    eventCount: 'رویداد',
  },
  en: {
    title: 'Taghvim settings',
    subtitle: 'Settings of the new tab page. Each change is saved at once.',
    general: 'General',
    lang: 'Language',
    digits: 'Digits',
    digitsHint: '“Auto”: Persian digits in the Persian interface',
    auto: 'Auto',
    clock: 'Clock',
    h24: '24-hour',
    h12: '12-hour',
    calendars: 'Calendars and events',
    main: 'Main calendar',
    mainHint: 'The calendar of the month view and of today\'s date. “Auto”: Jalali in Persian, Gregorian in the other languages',
    jalali: 'Jalali (Solar Hijri)',
    gregorian: 'Gregorian',
    hijri: 'Hijri (lunar)',
    jalaliShort: 'Jalali',
    gregorianShort: 'Gregorian',
    hijriShort: 'Hijri',
    events: 'Events and holidays',
    eventsHint: '“Auto”: Spain in Spanish, Iran in the other languages. The Iranian week starts on Saturday, the Spanish week on Monday',
    iran: 'Iran',
    spain: 'Spain',
    both: 'Both',
    newtab: 'New tab',
    photo: 'Daily photo',
    photoHint: 'Without it, the background is a plain gradient',
    search: 'Search box',
    searchHint: 'With the default search engine of the browser',
    topSites: 'Most visited sites',
    topSitesHint: 'The browser asks for a permission',
    source: 'Data source',
    sourceHint: 'The repository must be public. The extension reads iran/ and spain/ (each with recurring.json and years/<year>.json), hijri.json, backgrounds.json, images/ and backgrounds/ from it.',
    owner: 'GitHub owner',
    repo: 'Repository',
    branch: 'Branch',
    save: 'Save',
    test: 'Test connection',
    reset: 'Reset to defaults',
    saved: 'Saved',
    resetDone: 'Defaults restored',
    invalid: 'The owner or the repository is not valid',
    noTopSites: 'The browser did not allow access to the most visited sites',
    eventCount: 'events',
  },
  es: {
    title: 'Ajustes de Taghvim',
    subtitle: 'Ajustes de la nueva pestaña. Cada cambio se guarda al momento.',
    general: 'General',
    lang: 'Idioma',
    digits: 'Cifras',
    digitsHint: '«Auto»: cifras persas en la interfaz en persa',
    auto: 'Auto',
    clock: 'Reloj',
    h24: '24 horas',
    h12: '12 horas',
    calendars: 'Calendarios y eventos',
    main: 'Calendario principal',
    mainHint: 'El calendario de la vista del mes y de la fecha de hoy. «Auto»: persa en persa, gregoriano en los demás idiomas',
    jalali: 'Persa (Jalali)',
    gregorian: 'Gregoriano',
    hijri: 'Islámico (Hégira lunar)',
    jalaliShort: 'Persa',
    gregorianShort: 'Gregoriano',
    hijriShort: 'Islámico',
    events: 'Eventos y festivos',
    eventsHint: '«Auto»: España en español, Irán en los demás idiomas. La semana iraní empieza el sábado; la española, el lunes',
    iran: 'Irán',
    spain: 'España',
    both: 'Ambos',
    newtab: 'Nueva pestaña',
    photo: 'Foto del día',
    photoHint: 'Sin ella, el fondo es un degradado sencillo',
    search: 'Cuadro de búsqueda',
    searchHint: 'Con el buscador predeterminado del navegador',
    topSites: 'Sitios más visitados',
    topSitesHint: 'El navegador pide un permiso',
    source: 'Origen de los datos',
    sourceHint: 'El repositorio debe ser público. La extensión lee de él iran/ y spain/ (cada uno con recurring.json y years/<año>.json), hijri.json, backgrounds.json, images/ y backgrounds/.',
    owner: 'Propietario en GitHub',
    repo: 'Repositorio',
    branch: 'Rama',
    save: 'Guardar',
    test: 'Probar la conexión',
    reset: 'Restablecer',
    saved: 'Guardado',
    resetDone: 'Ajustes restablecidos',
    invalid: 'El propietario o el repositorio no es válido',
    noTopSites: 'El navegador no permitió el acceso a los sitios más visitados',
    eventCount: 'eventos',
  },
};

// Saved at once on each change; the data source waits for the Save button.
const SOURCE = ['owner', 'repo', 'branch'];

const lang = () => (LANGS.includes(form.elements.lang.value) ? form.elements.lang.value : 'fa');
const text = (key) => TEXT[lang()][key];

function applyLanguage() {
  const l = lang();
  document.documentElement.lang = l;
  document.documentElement.dir = isRtl(l) ? 'rtl' : 'ltr';
  document.title = text('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = text(el.dataset.i18n);
}

// The page always shows the main calendar: its switch shows on and does not change. The
// switch keeps its saved value in data-saved, so it comes back when the main calendar changes.
const switches = [...form.querySelectorAll('input[data-calendar]')];

function applyMainCalendar() {
  const main = mainCalendar({ lang: lang(), calendar: form.elements.calendar.value });
  for (const box of switches) {
    const isMain = box.dataset.calendar === main;
    if (isMain && !box.disabled) box.dataset.saved = String(box.checked);
    if (!isMain && box.disabled) box.checked = box.dataset.saved === 'true';
    box.disabled = isMain;
    if (isMain) box.checked = true;
  }
}

let toastTimer = 0;
function toast(message, ok = true) {
  const el = $('toast');
  el.textContent = message;
  el.classList.toggle('bad', !ok);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function checked(el) {
  return el.disabled && el.dataset.saved != null ? el.dataset.saved === 'true' : el.checked;
}

function read() {
  const fd = new FormData(form);
  return Object.fromEntries(Object.keys(DEFAULTS).map((k) => [
    k,
    typeof DEFAULTS[k] === 'boolean' ? checked(form.elements[k]) : String(fd.get(k) ?? '').trim(),
  ]));
}

function fill(values) {
  for (const box of switches) {
    box.disabled = false;
    delete box.dataset.saved;
  }
  for (const [k, v] of Object.entries(values)) {
    const el = form.elements[k];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = Boolean(v);
    else el.value = v; // also a group of radio buttons (RadioNodeList)
  }
  applyMainCalendar();
}

/** Saves the settings that do not need the Save button. */
async function saveDisplay() {
  const values = read();
  for (const k of SOURCE) delete values[k];
  await saveSettings(values);
  toast(text('saved'));
}

if (!canSearch()) $('search-box').hidden = true;

// The most visited sites need the optional topSites permission. Ask for it when the box
// is checked (this must happen in the click handler). In Safari, which has no topSites API,
// the request fails and the box stays unchecked. When the box is unchecked, give the permission back.
const topSitesBox = form.elements.topSites;
if (!api.permissions?.request) $('top-sites').hidden = true;

async function removeTopSites() {
  try {
    await api.permissions?.remove?.({ permissions: ['topSites'] });
  } catch {
    // Not granted, or no permissions API: nothing to remove.
  }
}

topSitesBox.addEventListener('change', async (e) => {
  if (!topSitesBox.checked) {
    await removeTopSites(); // the form's change handler then saves the setting
    return;
  }
  e.stopImmediatePropagation(); // save after the answer of the browser
  try {
    topSitesBox.checked = await api.permissions.request({ permissions: ['topSites'] });
  } catch {
    topSitesBox.checked = false;
  }
  if (topSitesBox.checked) await saveDisplay();
  else toast(text('noTopSites'), false);
});

form.addEventListener('change', async (e) => {
  if (SOURCE.includes(e.target.name)) return;
  if (e.target.name === 'lang') applyLanguage();
  if (e.target.name === 'lang' || e.target.name === 'calendar') applyMainCalendar();
  await saveDisplay();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!SOURCE.every((k) => form.elements[k].checkValidity()) || !isValidSource(read())) {
    form.reportValidity();
    toast(text('invalid'), false);
    return;
  }
  await saveSettings(read());
  await clearCache();
  toast(text('saved'));
});

$('reset').addEventListener('click', async () => {
  fill(await loadDefaults());
  topSitesBox.checked = false;
  await removeTopSites();
  applyLanguage();
  await saveSettings(read());
  await clearCache();
  $('test-result').hidden = true;
  toast(text('resetDone'));
});

$('test').addEventListener('click', async () => {
  const button = $('test');
  const box = $('test-result');
  button.disabled = true;
  const s = read();
  const today = todayG();
  const rows = [];
  for (const path of eventFiles(s, today, addDays(today, 366))) {
    const row = document.createElement('div');
    const name = document.createElement('code');
    name.textContent = path;
    let detail;
    try {
      const res = await fetch(rawUrl(s, path), { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      detail = `${data.events?.length ?? 0} ${text('eventCount')}`;
    } catch (err) {
      row.className = 'bad';
      detail = err.message;
    }
    row.append(name, `: ${detail}`);
    rows.push(row);
  }
  box.replaceChildren(...rows);
  box.hidden = false;
  button.disabled = false;
});

fill(await loadSettings());
applyLanguage();
requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ready')));
