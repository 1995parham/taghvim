// The date converter of the calendar card: a date in one calendar -> the same day in the
// other two, with the weekday. The ⇄ button in the footer opens it.
import { CALENDARS, fromG, toG, monthLength, dayDiff, weekday } from '../lib/calendars.js';
import { t, num, dateLabel, monthLabel, relativeDays, weekdayName, CALENDAR_NAMES } from '../lib/i18n.js';

const $ = (id) => document.getElementById(id);

// The years that the converter accepts. The three ranges cover about the same days.
const YEARS = {
  jalali: [1000, 2000],
  gregorian: [1622, 2621],
  hijri: [1031, 2061],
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
  es: {
    convert: 'Convertir una fecha',
    calendar: 'Calendario de entrada',
    date: 'Fecha (año/mes/día)',
    run: 'Convertir',
    close: 'Cerrar',
    go: 'Ir a este día',
    format: 'Escribe la fecha como año/mes/día, por ejemplo 2026/12/07.',
    year: (lo, hi) => `El año debe estar entre ${lo} y ${hi}.`,
    month: 'El mes debe estar entre 1 y 12.',
    days: (month, n) => `${month.charAt(0).toUpperCase()}${month.slice(1)} tiene ${n} días.`,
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
  const [lo, hi] = YEARS[cal];
  if (y < lo || y > hi) return { error: S.year(lo, hi) };
  if (m < 1 || m > 12) return { error: S.month };
  const g = toG(cal, y, m, d, hijri);
  if (g) return { g };
  return { error: S.days(monthLabel(cal, y, m, lang), monthLength(cal, y, m, hijri)) };
}

/**
 * Sets up the converter. main is the main calendar (the first input calendar), getHijri() returns
 * the current hijri.json, today is a Gregorian day, and onGo(g) shows the day g in the month view.
 */
export function setupConverter({ lang, main, getHijri, today, onGo }) {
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
  cal.replaceChildren(...CALENDARS.map((key) => new Option(CALENDAR_NAMES[key][lang] ?? CALENDAR_NAMES[key].en, key)));
  cal.value = main;
  input.title = S.date;
  input.setAttribute('aria-label', S.date);
  $('conv-run').textContent = S.run;
  $('conv-close').title = S.close;
  $('conv-close').setAttribute('aria-label', S.close);
  $('conv-show').textContent = S.go;
  $('conv-day').title = t(lang, 'copy');

  const text = (g) => {
    const p = fromG(cal.value, g, getHijri());
    return num(`${p.y}/${String(p.m).padStart(2, '0')}/${String(p.d).padStart(2, '0')}`, lang);
  };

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
    const label = (k) => dateLabel(k, fromG(k, g, hijri), lang);
    $('conv-day').textContent = `${weekdayName(weekday(g), lang)} ${label(cal.value)}`;
    $('conv-dates').replaceChildren(...CALENDARS.filter((k) => k !== cal.value).flatMap((k) => {
      const dt = document.createElement('dt');
      dt.textContent = CALENDAR_NAMES[k][lang] ?? CALENDAR_NAMES[k].en;
      const dd = document.createElement('dd');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy';
      btn.title = t(lang, 'copy');
      btn.textContent = label(k);
      dd.append(btn);
      return [dt, dd];
    }));
    $('conv-rel').textContent = relativeDays(dayDiff(today, g), lang);
  }

  function open() {
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    input.placeholder = text(today);
    if (!input.value) {
      input.value = text(today);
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
    input.placeholder = text(today);
    input.value = text(last ?? today);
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
    if (last) onGo(last);
  });
}
