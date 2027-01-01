import { api } from './settings.js';

// The search box uses the default search engine of the browser, never one that Taghvim names:
// the Chrome Web Store removes a new tab page that does not follow the user's engine.
// Safari and Firefox for Android have no search API, so they show no search box.
export const canSearch = () => Boolean(api.search?.query);

export function search(text) {
  return api.search.query({ text, disposition: 'CURRENT_TAB' });
}
