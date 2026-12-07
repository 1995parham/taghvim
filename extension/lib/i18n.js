export const JALALI_MONTHS = {
  fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
  en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
};

export const GREGORIAN_MONTHS = {
  fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

export const HIJRI_MONTHS = {
  fa: ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'],
  en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah'],
};

export function hijriLabel(h, lang) {
  return `${num(h.hd, lang)} ${HIJRI_MONTHS[lang][h.hm - 1]} ${num(h.hy, lang)}`;
}

export function jalaliLabel(j, lang) {
  return `${num(j.jd, lang)} ${JALALI_MONTHS[lang][j.jm - 1]} ${num(j.jy, lang)}`;
}

export function gregorianLabel(g, lang) {
  return `${num(g.gd, lang)} ${GREGORIAN_MONTHS[lang][g.gm - 1]} ${num(g.gy, lang)}`;
}

/** A day n days from today: "Tomorrow", "in 40 days", "12 days ago" (n < 0). */
export function relativeDays(n, lang) {
  if (lang === 'fa') {
    if (n === 0) return 'امروز';
    if (n === 1) return 'فردا';
    if (n === -1) return 'دیروز';
    return n > 0 ? `${num(n, lang)} روز دیگر` : `${num(-n, lang)} روز پیش`;
  }
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

// Saturday first.
export const WEEKDAYS_SHORT = {
  fa: ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'],
  en: ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'],
};

export const WEEKDAYS = {
  fa: ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'],
  en: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
};

const STRINGS = {
  fa: {
    today: 'امروز',
    prev: 'ماه قبل',
    next: 'ماه بعد',
    holiday: 'تعطیل',
    noEvents: 'رویدادی برای این روز ثبت نشده است.',
    loadError: 'دریافت داده از گیت‌هاب ناموفق بود:',
    refresh: 'به‌روزرسانی',
    settings: 'تنظیمات',
    source: 'منبع داده',
    prevPhoto: 'عکس قبلی',
    nextPhoto: 'عکس بعدی',
    searchWith: 'جستجو با',
    am: 'ق.ظ',
    pm: 'ب.ظ',
  },
  en: {
    today: 'Today',
    prev: 'Previous month',
    next: 'Next month',
    holiday: 'Holiday',
    noEvents: 'No events for this day.',
    loadError: 'Could not load data from GitHub:',
    refresh: 'Refresh',
    settings: 'Settings',
    source: 'Data source',
    prevPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
    searchWith: 'Search with',
    am: 'AM',
    pm: 'PM',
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
