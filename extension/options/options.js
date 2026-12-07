import { api, DEFAULTS, loadDefaults, loadSettings, saveSettings } from '../lib/settings.js';
import { rawUrl, clearCache } from '../lib/data.js';
import { todayJalali } from '../lib/jalali.js';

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
    calendars: 'تقویم‌ها',
    jalali: 'هجری شمسی',
    jalaliHint: 'تقویم اصلی؛ همیشه نمایش داده می‌شود',
    gregorian: 'میلادی',
    hijri: 'هجری قمری',
    newtab: 'زبانه‌ی جدید',
    photo: 'عکس روز',
    photoHint: 'بدون آن، پس‌زمینه یک رنگ‌مایه‌ی ساده است',
    search: 'جستجو',
    hide: 'پنهان',
    topSites: 'سایت‌های پربازدید',
    topSitesHint: 'مرورگر برای این گزینه اجازه می‌خواهد',
    source: 'منبع داده',
    sourceHint: 'مخزن باید عمومی باشد. افزونه این پرونده‌ها را از آن می‌خواند: recurring.json، years/<سال>.json، hijri.json، backgrounds.json، images/ و backgrounds/.',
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
    events: 'رویداد',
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
    calendars: 'Calendars',
    jalali: 'Jalali (Solar Hijri)',
    jalaliHint: 'The main calendar; always shown',
    gregorian: 'Gregorian',
    hijri: 'Hijri (lunar)',
    newtab: 'New tab',
    photo: 'Daily photo',
    photoHint: 'Without it, the background is a plain gradient',
    search: 'Search box',
    hide: 'Hide',
    topSites: 'Most visited sites',
    topSitesHint: 'The browser asks for a permission',
    source: 'Data source',
    sourceHint: 'The repository must be public. The extension reads recurring.json, years/<year>.json, hijri.json, backgrounds.json, images/ and backgrounds/ from it.',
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
    events: 'events',
  },
};

// Saved at once on each change; the data source waits for the Save button.
const SOURCE = ['owner', 'repo', 'branch'];

const lang = () => (form.elements.lang.value === 'en' ? 'en' : 'fa');
const text = (key) => TEXT[lang()][key];

function applyLanguage() {
  const l = lang();
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'fa' ? 'rtl' : 'ltr';
  document.title = text('title');
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = text(el.dataset.i18n);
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

function read() {
  const fd = new FormData(form);
  return Object.fromEntries(Object.keys(DEFAULTS).map((k) => [
    k,
    typeof DEFAULTS[k] === 'boolean' ? form.elements[k].checked : String(fd.get(k) ?? '').trim(),
  ]));
}

function fill(values) {
  for (const [k, v] of Object.entries(values)) {
    const el = form.elements[k];
    if (!el) continue;
    if (el.type === 'checkbox') el.checked = Boolean(v);
    else el.value = v; // also a group of radio buttons (RadioNodeList)
  }
}

/** Saves the settings that do not need the Save button. */
async function saveDisplay() {
  const values = read();
  for (const k of SOURCE) delete values[k];
  await saveSettings(values);
  toast(text('saved'));
}

// The most visited sites need the optional topSites permission. Ask for it when the box
// is checked (this must happen in the click handler). In Safari, which has no topSites API,
// the request fails and the box stays unchecked.
const topSitesBox = form.elements.topSites;
if (!api.permissions?.request) $('top-sites').hidden = true;
topSitesBox.addEventListener('change', async (e) => {
  if (!topSitesBox.checked) return;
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
  await saveDisplay();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!SOURCE.every((k) => form.elements[k].checkValidity())) {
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
  const { jy } = todayJalali();
  const rows = [];
  for (const path of ['recurring.json', `years/${jy}.json`, `years/${jy + 1}.json`]) {
    const row = document.createElement('div');
    const name = document.createElement('code');
    name.textContent = path;
    let detail;
    try {
      const res = await fetch(rawUrl(s, path), { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      detail = `${data.events?.length ?? 0} ${text('events')}`;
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
