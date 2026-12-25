import { describe, expect, test } from 'vitest';
import { firstWeekdayIndex } from '../src/first-weekday.js';
import { localize, TRANSLATIONS, userLanguage } from '../src/localize.js';

const placeholders = text => (text.match(/\{\w+\}/g) || []).sort();

describe.each(Object.keys(TRANSLATIONS))('translation %s', language => {
  test('has the same keys as English', () => {
    expect(Object.keys(TRANSLATIONS[language]).sort()).toEqual(Object.keys(TRANSLATIONS.en).sort());
  });

  test('has the same placeholders as English', () => {
    for (const [key, text] of Object.entries(TRANSLATIONS.en)) {
      expect(placeholders(TRANSLATIONS[language][key]), key).toEqual(placeholders(text));
    }
  });
});

test.each([
  ['nl', 'Morgen'],
  ['nl-BE', 'Morgen'],
  ['en-GB', 'Tomorrow'],
  ['fr', 'Tomorrow'],
  ['', 'Tomorrow'],
  [undefined, 'Tomorrow'],
])('language %s', (language, expected) => {
  expect(localize(language, 'section.tomorrow')).toBe(expected);
});

test('fills in placeholders', () => {
  expect(localize('en', 'badge.days', { days: 4 })).toBe('4 days');
});

test('the locale language comes before the general one', () => {
  expect(userLanguage({ language: 'en', locale: { language: 'nl' } })).toBe('nl');
  expect(userLanguage({ language: 'en' })).toBe('en');
});

test.each([
  ['sunday', 'nl', 0],
  ['monday', 'en', 1],
  ['saturday', 'nl', 6],
  ['language', 'nl', 1],
  ['language', 'en-GB', 1],
  ['language', 'en', 0],
])('first day of the week %s with language %s', (first_weekday, language, index) => {
  expect(firstWeekdayIndex({ first_weekday, language })).toBe(index);
});
