import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { AfvalwijzerCard } from '../src/card.js';
import { createHass, deviceSensor, sensor } from './helpers.js';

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

describe('names', () => {
  const PAPER = 'sensor.papier';
  const names = (entry, hass) =>
    texts(render({ [PAPER]: deviceSensor('Papier', 1) }, { ...hass, config: { entities: [entry] } }), '.title');

  test('leave out the device by default', () => {
    expect(names(PAPER)).toEqual(['Papier']);
  });

  test.each([
    ['Blauwe bak', 'Blauwe bak'],
    [{ type: 'device' }, 'Afvalwijzer 1234AB 1'],
    [[{ type: 'device' }, { type: 'entity' }], 'Afvalwijzer 1234AB 1 Papier'],
    [[{ type: 'entity' }, { type: 'text', text: 'thuis' }], 'Papier thuis'],
    ['', 'Papier'],
  ])('can be set per entity: %j', (name, expected) => {
    expect(names({ entity: PAPER, name })).toEqual([expected]);
  });

  test('use the full name when Home Assistant has no short one', () => {
    expect(texts(render({ 'sensor.x': sensor('Papier thuis', 1) }), '.title')).toEqual(['Papier thuis']);
  });

  test('use the full name when Home Assistant has no name function', () => {
    const card = document.createElement('afvalwijzer-card');
    card.setConfig({ entities: [PAPER, { entity: 'sensor.gft', name: 'Groene bak' }] });
    const states = { [PAPER]: deviceSensor('Papier', 1), 'sensor.gft': deviceSensor('GFT', 2) };
    card.hass = { ...createHass({ states }), formatEntityName: undefined };
    expect(texts(card.shadowRoot, '.title')).toEqual(['Afvalwijzer 1234AB 1 Papier', 'Groene bak']);
  });
});

describe('icon and color', () => {
  const style = (state, name) =>
    render({ 'sensor.x': state }, { config: { entities: [{ entity: 'sensor.x', name }] } })
      .querySelector('.acard').getAttribute('style');

  test('do not follow a name set on the card', () => {
    expect(style(deviceSensor('Papier', 1), 'Groene bak')).toContain('#2B7FC7');
  });

  test('do not follow the name of the device', () => {
    expect(style(deviceSensor('Papier', 1, 'Groenstraat'))).toContain('#2B7FC7');
  });
});

describe('duo containers, chosen waste types and own colors', () => {
  const REST = '#E5E5E2';
  const GFT = '#DDEFC9';
  const LEAF = 'M5 21c';
  const TRASH = 'M4 7l16';

  // The circle of one entity, called "Restafval/GFT".
  function icon(settings, wasteTypes) {
    const states = { 'sensor.x': sensor('Restafval/GFT', 1, wasteTypes && { waste_types: wasteTypes }) };
    const root = render(states, { config: { entities: [{ entity: 'sensor.x', ...settings }] } });
    const el = root.querySelector('.icon');
    return {
      background: el.getAttribute('style'),
      svgs: [...el.querySelectorAll('svg')].map(svg => svg.outerHTML),
      isDuo: el.classList.contains('duo'),
      row: root.querySelector('.acard').getAttribute('style'),
      root,
    };
  }

  const has = (svgs, paths) => {
    expect(svgs).toHaveLength(paths.length);
    paths.forEach((path, i) => expect(svgs[i]).toContain(path));
  };

  test('split the icon for two waste types, in their order', () => {
    const { background, svgs, row } = icon({}, ['rest', 'gfte']);
    expect(background).toBe(`background:linear-gradient(90deg, ${REST} 50%, ${GFT} 50%)`);
    has(svgs, [TRASH, LEAF]);
    expect(row).toContain('border-left:4px solid #888780');

    const reversed = icon({}, ['gfte', 'rest']);
    expect(reversed.background).toBe(`background:linear-gradient(90deg, ${GFT} 50%, ${REST} 50%)`);
    has(reversed.svgs, [LEAF, TRASH]);
  });

  test.each([[undefined], [[]], [['rest']], [['rest', 'gfte', 'pmd']], ['rest']])(
    'keep one icon with other waste types: %j', wasteTypes => {
      const { background, svgs } = icon({}, wasteTypes);
      expect(background).toBe(`background:${GFT}`);
      has(svgs, [LEAF]);
    },
  );

  test('one color replaces the color of the icon', () => {
    const { background, svgs, row } = icon({ colors: ['#476447'] });
    expect(background).toBe('background:color-mix(in srgb, #476447 25%, white)');
    has(svgs, [LEAF]);
    expect(svgs[0]).toContain('stroke:color-mix(in srgb, #476447 70%, black)');
    expect(row).toContain('border-left:4px solid #476447');
  });

  test('two colors split the circle behind the general icon', () => {
    const { background, svgs } = icon({ colors: ['#476447', '#5d5d5d'] });
    expect(background).toMatch(/^background:linear-gradient\(90deg, .*#476447.* 50%, .*#5d5d5d.* 50%\)$/);
    has(svgs, [TRASH]);
  });

  test('two colors replace those of the waste types', () => {
    const { background, svgs } = icon({ colors: ['#111111', '#222222'] }, ['gfte', 'rest']);
    expect(background).toMatch(/#111111.*#222222/);
    has(svgs, [LEAF, TRASH]);
  });

  test('one color covers both waste types', () => {
    const { background, svgs } = icon({ colors: ['#111111'] }, ['gfte', 'rest']);
    expect(background).toMatch(/#111111.*#111111/);
    has(svgs, [LEAF, TRASH]);
  });

  test("accept the names of Home Assistant's theme colors", () => {
    expect(icon({ colors: ['deep-purple'] }).background).toContain('var(--deep-purple-color, deep-purple)');
  });

  test.each([[undefined], [null], [[]], [[null, 5, '']]])('ignore colors that are not set: %j', colors => {
    expect(icon({ colors }).background).toBe(`background:${GFT}`);
  });

  test('a chosen waste type sets the icon and color', () => {
    const { background, svgs, isDuo } = icon({ waste_types: ['rest'] });
    expect(background).toBe(`background:${REST}`);
    has(svgs, [TRASH]);
    expect(isDuo).toBe(false);
  });

  test('two chosen waste types split the icon', () => {
    const { background, svgs, isDuo } = icon({ waste_types: ['gft', 'rest'] });
    expect(background).toBe(`background:linear-gradient(90deg, ${GFT} 50%, ${REST} 50%)`);
    has(svgs, [LEAF, TRASH]);
    expect(isDuo).toBe(true);
  });

  test('chosen waste types with own colors', () => {
    const { background, svgs } = icon({ waste_types: ['gft', 'rest'], colors: ['#111111', '#222222'] });
    expect(background).toMatch(/#111111.*#222222/);
    has(svgs, [LEAF, TRASH]);
    expect(svgs[0]).toContain('#111111');
    expect(svgs[1]).toContain('#222222');
  });

  test('one chosen waste type over two colors', () => {
    const { svgs, isDuo } = icon({ waste_types: ['gft'], colors: ['#111111', '#222222'] });
    has(svgs, [LEAF]);
    expect(isDuo).toBe(false);
  });

  test('chosen waste types go before those of the sensor', () => {
    has(icon({ waste_types: ['gft', 'rest'] }, ['rest', 'gfte']).svgs, [LEAF, TRASH]);
    has(icon({ waste_types: ['gft'] }, ['rest', 'rest2']).svgs, [LEAF, TRASH]);
  });

  test('do not turn HTML characters in a color into elements', () => {
    const { root } = icon({ colors: ['"><img src=x>'] });
    expect(root.querySelector('img')).toBeNull();
  });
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
