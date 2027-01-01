// The languages of the interface: Persian (fa, right to left), English (en) and Spanish (es).
export const LANGS = ['fa', 'en', 'es'];

export const isRtl = (lang) => lang === 'fa';

// The month names of each calendar. Spanish writes the Gregorian months in lowercase.
const MONTHS = {
  jalali: {
    fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
    en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
    es: ['Farvardín', 'Ordibehesht', 'Jordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Abán', 'Azar', 'Dey', 'Bahmán', 'Esfand'],
  },
  gregorian: {
    fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  },
  hijri: {
    fa: ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'],
    en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah'],
    es: ['Muharram', 'Safar', 'Rabi al-Awal', 'Rabi al-Thani', 'Yumada al-Ula', 'Yumada al-Thania', 'Rayab', 'Shabán', 'Ramadán', 'Shawwal', 'Dhu al-Qada', 'Dhu al-Hiyya'],
  },
};

// The names of the calendars, short (the converter and the settings).
export const CALENDAR_NAMES = {
  jalali: { fa: 'شمسی', en: 'Jalali', es: 'Persa' },
  gregorian: { fa: 'میلادی', en: 'Gregorian', es: 'Gregoriano' },
  hijri: { fa: 'قمری', en: 'Hijri', es: 'Islámico' },
};

const lng = (lang) => (LANGS.includes(lang) ? lang : 'en');

export function monthName(cal, m, lang) {
  return MONTHS[cal][lng(lang)][m - 1];
}

/** The first letter in uppercase, for a Spanish month name at the start of a heading. */
export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "16 Azar 1405", "16 de diciembre de 2026". p is { y, m, d } of the calendar cal. */
export function dateLabel(cal, p, lang) {
  const month = monthName(cal, p.m, lang);
  if (lang === 'es') return `${num(p.d, lang)} de ${month} de ${num(p.y, lang)}`;
  return `${num(p.d, lang)} ${month} ${num(p.y, lang)}`;
}

/** The date without the year: "16 Azar", "16 de diciembre". */
export function dayMonthLabel(cal, p, lang) {
  const month = monthName(cal, p.m, lang);
  return lang === 'es' ? `${num(p.d, lang)} de ${month}` : `${num(p.d, lang)} ${month}`;
}

/** "Azar 1405", "diciembre de 2026". */
export function monthLabel(cal, y, m, lang) {
  const month = monthName(cal, m, lang);
  return lang === 'es' ? `${month} de ${num(y, lang)}` : `${month} ${num(y, lang)}`;
}

/** The months from a to b ({ y, m } each): "November – December 2026", "Dey 1405". */
export function monthRangeLabel(cal, a, b, lang) {
  if (a.y === b.y && a.m === b.m) return monthLabel(cal, a.y, a.m, lang);
  if (a.y !== b.y) return `${monthLabel(cal, a.y, a.m, lang)} – ${monthLabel(cal, b.y, b.m, lang)}`;
  return `${monthName(cal, a.m, lang)} – ${monthLabel(cal, b.y, b.m, lang)}`;
}

/** A day n days from today: "Tomorrow", "in 40 days", "12 days ago" (n < 0). */
export function relativeDays(n, lang) {
  if (lang === 'fa') {
    if (n === 0) return 'امروز';
    if (n === 1) return 'فردا';
    if (n === -1) return 'دیروز';
    return n > 0 ? `${num(n, lang)} روز دیگر` : `${num(-n, lang)} روز پیش`;
  }
  if (lang === 'es') {
    if (n === 0) return 'Hoy';
    if (n === 1) return 'Mañana';
    if (n === -1) return 'Ayer';
    return n > 0 ? `dentro de ${n} días` : `hace ${-n} días`;
  }
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

/** The countdown under today's date: "12 days until Nowruz". */
export function countdownLabel(days, title, lang) {
  if (lang === 'fa') return days === 1 ? `فردا: ${title}` : `${num(days, lang)} روز تا ${title}`;
  if (lang === 'es') return days === 1 ? `Mañana: ${title}` : `${days} días para ${title}`;
  return days === 1 ? `Tomorrow: ${title}` : `${days} days until ${title}`;
}

// Sunday first, in the order of Date.getUTCDay(). The page starts the week on the day that
// the event set uses (see weekOf in settings.js).
const WEEKDAYS_SHORT = {
  fa: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'],
  en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
  es: ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'],
};

const WEEKDAYS = {
  fa: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
};

/** The name of the weekday wd (Sunday = 0). */
export function weekdayName(wd, lang, short = false) {
  return (short ? WEEKDAYS_SHORT : WEEKDAYS)[lng(lang)][wd];
}

const STRINGS = {
  fa: {
    newTab: 'زبانه جدید',
    today: 'امروز',
    prev: 'ماه قبل',
    next: 'ماه بعد',
    holiday: 'تعطیل',
    noEvents: 'رویدادی برای این روز ثبت نشده است.',
    upcoming: 'رویدادهای پیش رو',
    noUpcoming: 'رویدادی در ۶۰ روز آینده ثبت نشده است.',
    loadError: 'دریافت داده از گیت‌هاب ناموفق بود:',
    refresh: 'به‌روزرسانی',
    settings: 'تنظیمات',
    source: 'منبع داده',
    copy: 'کپی تاریخ',
    copied: 'کپی شد',
    copyFailed: 'کپی نشد',
    prevPhoto: 'عکس قبلی',
    nextPhoto: 'عکس بعدی',
    searchWeb: 'جستجو در وب',
    am: 'ق.ظ',
    pm: 'ب.ظ',
  },
  en: {
    newTab: 'New Tab',
    today: 'Today',
    prev: 'Previous month',
    next: 'Next month',
    holiday: 'Holiday',
    noEvents: 'No events for this day.',
    upcoming: 'Upcoming',
    noUpcoming: 'No events in the next 60 days.',
    loadError: 'Could not load data from GitHub:',
    refresh: 'Refresh',
    settings: 'Settings',
    source: 'Data source',
    copy: 'Copy the date',
    copied: 'Copied',
    copyFailed: 'Could not copy',
    prevPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
    searchWeb: 'Search the web',
    am: 'AM',
    pm: 'PM',
  },
  es: {
    newTab: 'Nueva pestaña',
    today: 'Hoy',
    prev: 'Mes anterior',
    next: 'Mes siguiente',
    holiday: 'Festivo',
    noEvents: 'No hay eventos este día.',
    upcoming: 'Próximos eventos',
    noUpcoming: 'No hay eventos en los próximos 60 días.',
    loadError: 'No se pudieron cargar los datos de GitHub:',
    refresh: 'Actualizar',
    settings: 'Ajustes',
    source: 'Origen de los datos',
    copy: 'Copiar la fecha',
    copied: 'Copiada',
    copyFailed: 'No se pudo copiar',
    prevPhoto: 'Foto anterior',
    nextPhoto: 'Foto siguiente',
    searchWeb: 'Buscar en la web',
    am: 'a. m.',
    pm: 'p. m.',
  },
};

export function t(lang, key) {
  return (STRINGS[lang] ?? STRINGS.en)[key] ?? key;
}

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

let digits = 'auto';

/** Sets the digits of num(): 'auto' (Persian digits in Persian), 'persian' or 'latin'. */
export function setDigits(mode) {
  digits = mode;
}

export function num(n, lang) {
  const s = String(n);
  const persian = digits === 'auto' ? lang === 'fa' : digits === 'persian';
  return persian ? s.replace(/\d/g, (d) => FA_DIGITS[d]) : s;
}
