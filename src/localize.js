import en from './translations/en.json';
import nl from './translations/nl.json';

export const TRANSLATIONS = { en, nl };

// The language of the user who is looking at the dashboard.
export function userLanguage(hass) {
  return hass.locale?.language || hass.language;
}

// The language Home Assistant sets on the page, for texts needed without a hass object.
export function pageLanguage() {
  return document.documentElement.lang;
}

// Region codes use their base language (nl-BE → nl); languages without a translation use English.
export function localize(language, key, values = {}) {
  const base = (language || '').toLowerCase().split('-')[0];
  const texts = Object.hasOwn(TRANSLATIONS, base) ? TRANSLATIONS[base] : en;
  return texts[key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}
