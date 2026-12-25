import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { AfvalwijzerCard } from '../src/card.js';
import { createHass, sensor } from './helpers.js';

beforeAll(() => customElements.define('afvalwijzer-card', AfvalwijzerCard));

// A Wednesday.
beforeEach(() => vi.useFakeTimers({ now: new Date(2026, 5, 10, 12) }));
afterEach(() => vi.useRealTimers());

function render(states, { config = {}, ...hass } = {}) {
  const card = document.createElement('afvalwijzer-card');
  card.setConfig({ entities: Object.keys(states), ...config });
  card.hass = createHass({ states, ...hass });
  return card.shadowRoot;
}

const texts = (root, selector) => [...root.querySelectorAll(selector)].map(el => el.textContent.trim());

describe('list', () => {
  test('sorts by days, then past dates, then unknown ones', () => {
    const root = render({
      'sensor.unknown': { state: 'unavailable', attributes: { friendly_name: 'Unknown' } },
      'sensor.past': sensor('Past', -1),
      'sensor.later': sensor('Later', 20),
      'sensor.today': sensor('Today', 0),
    });
    expect(texts(root, '.title')).toEqual(['Today', 'Later', 'Past', 'Unknown']);
  });

  test('leaves out entities that do not exist', () => {
    const root = render({ 'sensor.gft': sensor('GFT', 1) }, { config: { entities: ['sensor.gone', 'sensor.gft'] } });
    expect(texts(root, '.title')).toEqual(['GFT']);
  });

  test('accepts plain IDs and objects', () => {
    const root = render(
      { 'sensor.gft': sensor('GFT', 1), 'sensor.papier': sensor('Papier', 2) },
      { config: { entities: ['sensor.gft', { entity: 'sensor.papier', other: 1 }] } },
    );
    expect(texts(root, '.title')).toEqual(['GFT', 'Papier']);
  });

  test('uses the entity ID without a friendly name', () => {
    const root = render({ 'sensor.gft': { state: '2026-06-11', attributes: {} } });
    expect(texts(root, '.title')).toEqual(['sensor.gft']);
  });

  test('counts the days from the date without the days attribute', () => {
    const root = render({ 'sensor.gft': { state: '2026-06-14T00:00:00', attributes: { friendly_name: 'GFT' } } });
    expect(texts(root, '.badge')).toEqual(['4 dagen']);
  });

  test('shows an unavailable sensor as unknown', () => {
    const root = render({ 'sensor.gft': { state: 'unavailable', attributes: { friendly_name: 'GFT' } } });
    expect(texts(root, '.badge')).toEqual(['Onbekend']);
    expect(texts(root, '.sub')).toEqual(['Geen data']);
    expect(texts(root, '.date')).toEqual(['—']);
  });

  test('says how to add entities when there are none', () => {
    expect(texts(render({}), '.empty')).toEqual(['Voeg entiteiten toe via de editor.']);
  });
});

test.each([
  [-1, 'Verlopen', 'Datum is voorbij', 'Verlopen'],
  [0, 'Vandaag!', 'Zet container nu buiten', 'Vandaag'],
  [1, 'Morgen!', 'Vanavond buiten zetten', 'Morgen'],
  [2, '2 dagen', 'Nog 2 dagen', 'Deze week'],
  [6, '6 dagen', 'Nog 6 dagen', 'Volgende week'],
  [14, '14 dagen', 'Nog 14 dagen', 'Later'],
  [15, '15 dagen', 'Nog 15 dagen', 'Later'],
])('%i days: badge, subtitle and section', (days, badge, subtitle, section) => {
  const root = render({ 'sensor.gft': sensor('GFT', days) });
  expect(texts(root, '.badge')).toEqual([badge]);
  expect(texts(root, '.sub')).toEqual([subtitle]);
  expect(texts(root, '.sec-label')).toEqual([section]);
});

test('groups rows of the same section under one header', () => {
  const root = render({ 'sensor.a': sensor('A', 2), 'sensor.b': sensor('B', 3), 'sensor.c': sensor('C', 8) });
  expect(texts(root, '.sec-label')).toEqual(['Deze week', 'Volgende week']);
});

// Sunday 14 June is 4 days away.
test.each([
  ['monday', 'Deze week'],
  ['sunday', 'Volgende week'],
])('a week that starts on %s in the profile', (firstWeekday, section) => {
  const root = render({ 'sensor.gft': sensor('GFT', 4) }, { firstWeekday });
  expect(texts(root, '.sec-label')).toEqual([section]);
});

test('ignores week_starts_on in the config', () => {
  const root = render({ 'sensor.gft': sensor('GFT', 4) }, { config: { week_starts_on: 'sunday' } });
  expect(texts(root, '.sec-label')).toEqual(['Deze week']);
});

test.each([
  ['Plastic', '#E8793A'],
  ['PMD', '#E8793A'],
  ['GFT', '#5D9B2A'],
  ['Papier', '#2B7FC7'],
  ['Restafval', '#888780'],
  ['Container reiniging', '#7C3AED'],
  ['Kerstbomen', '#888780'],
])('%s has its own accent color', (name, accent) => {
  const row = render({ 'sensor.x': sensor(name, 1) }).querySelector('.acard');
  expect(row.getAttribute('style')).toContain(`border-left:4px solid ${accent}`);
});

describe('language', () => {
  const states = () => ({ 'sensor.gft': sensor('GFT', 1) });

  test.each([
    ['nl', 'Afvalkalender', 'Morgen!'],
    ['nl-BE', 'Afvalkalender', 'Morgen!'],
    ['en', 'Waste calendar', 'Tomorrow!'],
    ['de', 'Waste calendar', 'Tomorrow!'],
  ])('%s', (language, title, badge) => {
    const root = render(states(), { language });
    expect(texts(root, '.header')).toEqual([title]);
    expect(texts(root, '.badge')).toEqual([badge]);
  });

  test.each(['nl', 'en', 'en-GB', 'de'])('formats dates for %s', language => {
    const expected = new Date(2026, 5, 11).toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'short' });
    expect(texts(render(states(), { language }), '.date')).toEqual([expected]);
  });

  test('a configured title is not translated', () => {
    const root = render(states(), { language: 'en', config: { title: 'Afvalkalender' } });
    expect(texts(root, '.header')).toEqual(['Afvalkalender']);
  });
});

test('shows HTML in names and titles as text', () => {
  const html = '<img src=x> & "co"';
  const root = render({ 'sensor.x': sensor(html, 1) }, { config: { title: html } });
  expect(root.querySelector('img')).toBeNull();
  expect(texts(root, '.title')).toEqual([html]);
  expect(texts(root, '.header')).toEqual([html]);
});

test('a new card has no title or entities in its config', () => {
  expect(AfvalwijzerCard.getStubConfig()).toEqual({ entities: [] });
});

test('a missing config is an error in the page language', () => {
  document.documentElement.lang = 'nl';
  expect(() => document.createElement('afvalwijzer-card').setConfig()).toThrow('Geen configuratie opgegeven');
});
