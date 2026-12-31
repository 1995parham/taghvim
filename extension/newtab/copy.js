// A click on a date (a button with the class "copy") copies its text to the clipboard.
import { t } from '../lib/i18n.js';

const SHOW_MS = 1500;

/** Handles the copy buttons inside root, also those added later. status is the live region for screen readers. */
export function setupCopy(root, status, lang) {
  const timers = new WeakMap();
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('button.copy');
    if (!btn) return;
    let message = t(lang, 'copied');
    try {
      await navigator.clipboard.writeText(btn.textContent);
    } catch {
      message = t(lang, 'copyFailed');
    }
    btn.dataset.message = message; // calendar.css shows it after the date
    status.textContent = message;
    clearTimeout(timers.get(btn));
    timers.set(btn, setTimeout(() => {
      delete btn.dataset.message;
      status.textContent = '';
    }, SHOW_MS));
  });
}
