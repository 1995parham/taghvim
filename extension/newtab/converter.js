// The date converter of the calendar card: a date in one calendar -> the same day in the
// other two, with the weekday. The ⇄ button in the footer opens it.
import { toJalali, toGregorian, isValidJalali, isValidGregorian, jalaliMonthLength, weekdaySat, daysBetween } from '../lib/jalali.js';
import { toHijri, fromHijri } from '../lib/hijri.js';
import { num, hijriLabel, jalaliLabel, gregorianLabel, relativeDays, JALALI_MONTHS, GREGORIAN_MONTHS, HIJRI_MONTHS, WEEKDAYS } from '../lib/i18n.js';

const $ = (id) => document.getElementById(id);

// The years that the converter accepts. The three ranges cover about the same days.
const CALENDARS = {
  jalali: { years: [1000, 2000], name: { fa: 'شمسی', en: 'Jalali' } },
  gregorian: { years: [1622, 2621], name: { fa: 'میلادی', en: 'Gregorian' } },
  hijri: { years: [1031, 2061], name: { fa: 'قمری', en: 'Hijri' } },
};

const STRINGS = {
  fa: {
    convert: 'تبدیل تاریخ',
    calendar: 'تقویم ورودی',
    date: 'تاریخ (سال/ماه/روز)',
    run: 'تبدیل',
    close: 'بستن',
    go: 'رفتن به این روز',
    format: 'تاریخ را به شکل سال/ماه/روز بنویسید، مثلاً ۱۴۰۵/۰۹/۱۶.',
    year: (lo, hi) => `سال باید بین ${num(lo, 'fa')} و ${num(hi, 'fa')} باشد.`,
    month: 'ماه باید بین ۱ و ۱۲ باشد.',
    days: (month, n) => `${month} ${num(n, 'fa')} روز دارد.`,
  },
  en: {
    convert: 'Convert a date',
    calendar: 'Input calendar',
    date: 'Date (year/month/day)',
    run: 'Convert',
    close: 'Close',
    go: 'Go to this day',
    format: 'Write the date as year/month/day, for example 2026/12/07.',
    year: (lo, hi) => `The year must be from ${lo} to ${hi}.`,
    month: 'The month must be from 1 to 12.',
    days: (month, n) => `${month} has ${n} days.`,
  },
};

/** "1405/09/16" or "۱۴۰۵-۹-۱۶" (Persian or Arabic digits) -> [1405, 9, 16], else null. */
export function parseDate(text) {
  const latin = String(text)
    .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0)
    .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660);
  if (!/^\s*\d+\s*[/.\-\s]\s*\d+\s*[/.\-\s]\s*\d+\s*$/.test(latin)) return null;
  return latin.trim().split(/\D+/).map(Number);
}

/**
 * A date of the calendar cal -> { g } (the Gregorian day), or { error } with a short message.
 * hijri is hijri.json (the official month starts), as toHijri() takes it.
 */
export function toDay(cal, [y, m, d], hijri, lang) {
  const S = STRINGS[lang] ?? STRINGS.en;
  const [lo, hi] = CALENDARS[cal].years;
  if (y < lo || y > hi) return { error: S.year(lo, hi) };
  if (m < 1 || m > 12) return { error: S.month };
  if (cal === 'jalali') {
    if (isValidJalali(y, m, d)) return { g: toGregorian(y, m, d) };
    return { error: S.days(`${JALALI_MONTHS[lang][m - 1]} ${num(y, lang)}`, jalaliMonthLength(y, m)) };
  }
  if (cal === 'gregorian') {
    if (isValidGregorian(y, m, d)) return { g: { gy: y, gm: m, gd: d } };
    return { error: S.days(`${GREGORIAN_MONTHS[lang][m - 1]} ${num(y, lang)}`, new Date(Date.UTC(y, m, 0)).getUTCDate()) };
  }
  const g = fromHijri(y, m, d, hijri);
  if (g) return { g };
  return { error: S.days(`${HIJRI_MONTHS[lang][m - 1]} ${num(y, lang)}`, fromHijri(y, m, 30, hijri) ? 30 : 29) };
}

/** The day g in the calendar cal, as [year, month, day]. */
function partsIn(cal, g, hijri) {
  if (cal === 'jalali') {
    const j = toJalali(g.gy, g.gm, g.gd);
    return [j.jy, j.jm, j.jd];
  }
  if (cal === 'hijri') {
    const h = toHijri(g.gy, g.gm, g.gd, hijri);
    return [h.hy, h.hm, h.hd];
  }
  return [g.gy, g.gm, g.gd];
}

function labelIn(cal, g, hijri, lang) {
  if (cal === 'jalali') return jalaliLabel(toJalali(g.gy, g.gm, g.gd), lang);
  if (cal === 'hijri') return hijriLabel(toHijri(g.gy, g.gm, g.gd, hijri), lang);
  return gregorianLabel(g, lang);
}

/**
 * Sets up the converter. getHijri() and getToday() return the current hijri.json and today
 * (Jalali); onGo(j) shows the Jalali day j in the month view.
 */
export function setupConverter({ lang, getHijri, getToday, onGo }) {
  const S = STRINGS[lang] ?? STRINGS.en;
  const panel = $('converter');
  const toggle = $('convert');
  const cal = $('conv-cal');
  const input = $('conv-date');
  let last = null; // the Gregorian day of the last result

  toggle.title = S.convert;
  toggle.setAttribute('aria-label', S.convert);
  cal.title = S.calendar;
  cal.setAttribute('aria-label', S.calendar);
  cal.replaceChildren(...Object.entries(CALENDARS).map(([key, c]) => new Option(c.name[lang], key)));
  input.title = S.date;
  input.setAttribute('aria-label', S.date);
  $('conv-run').textContent = S.run;
  $('conv-close').title = S.close;
  $('conv-close').setAttribute('aria-label', S.close);
  $('conv-show').textContent = S.go;

  const today = () => {
    const j = getToday();
    return toGregorian(j.jy, j.jm, j.jd);
  };
  const text = (g) => num(partsIn(cal.value, g, getHijri()).map((x, i) => (i ? String(x).padStart(2, '0') : x)).join('/'), lang);

  function convert() {
    const parts = parseDate(input.value);
    const r = parts ? toDay(cal.value, parts, getHijri(), lang) : { error: S.format };
    $('conv-error').hidden = !r.error;
    $('conv-error').textContent = r.error ?? '';
    $('conv-result').hidden = !!r.error;
    last = r.g ?? null;
    if (!last) return;

    const hijri = getHijri();
    const g = last;
    $('conv-day').textContent = `${WEEKDAYS[lang][weekdaySat(g.gy, g.gm, g.gd)]} ${labelIn(cal.value, g, hijri, lang)}`;
    $('conv-dates').replaceChildren(...Object.keys(CALENDARS).filter((k) => k !== cal.value).flatMap((k) => {
      const dt = document.createElement('dt');
      dt.textContent = CALENDARS[k].name[lang];
      const dd = document.createElement('dd');
      dd.textContent = labelIn(k, g, hijri, lang);
      return [dt, dd];
    }));
    $('conv-rel').textContent = relativeDays(daysBetween(getToday(), toJalali(g.gy, g.gm, g.gd)), lang);
  }

  function open() {
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    input.placeholder = text(today());
    if (!input.value) {
      input.value = text(today());
      convert();
    }
    input.focus();
    input.select();
  }

  function close() {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus();
  }

  toggle.addEventListener('click', () => (panel.hidden ? open() : close()));
  $('conv-close').addEventListener('click', close);
  // A new input calendar: write the same day in it.
  cal.addEventListener('change', () => {
    input.placeholder = text(today());
    input.value = text(last ?? today());
    convert();
  });
  $('conv-form').addEventListener('submit', (e) => {
    e.preventDefault();
    convert();
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Enter' && e.target === cal) {
      e.preventDefault();
      convert();
    }
  });
  $('conv-show').addEventListener('click', () => {
    if (last) onGo(toJalali(last.gy, last.gm, last.gd));
  });
}
