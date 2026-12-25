import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { AfvalwijzerCardEditor } from '../src/editor.js';
import { createHass } from './helpers.js';

// ha-form, ha-entity-picker and ha-icon-button only exist inside Home Assistant. These tests check what the
// editor hands to them and how it reacts to their events.
beforeAll(() => customElements.define('afvalwijzer-card-editor', AfvalwijzerCardEditor));

const GFT = 'sensor.afvalwijzer_1234ab_1_gft';
const REST = 'sensor.afvalwijzer_1234ab_1_rest';
const PMD = 'sensor.afvalwijzer_1234ab_1_pmd';
const TYPE = 'custom:afvalwijzer-card';

let editor;
let fired;

// Like Home Assistant, hands each changed config back to the editor.
function open(config, language = 'nl') {
  fired = [];
  editor = document.createElement('afvalwijzer-card-editor');
  editor.addEventListener('config-changed', ev => {
    fired.push(ev.detail.config);
    editor.setConfig(ev.detail.config);
  });
  editor.hass = createHass({ language });
  editor.setConfig({ type: TYPE, ...config });
  document.body.replaceChildren(editor);
}

const mainForm = () => editor.shadowRoot.querySelector('.main ha-form');
const addForm = () => editor.shadowRoot.querySelector('.add ha-form');
const addButton = () => editor.shadowRoot.querySelector('.add ha-entity-picker');
const rows = () => [...editor.shadowRoot.querySelectorAll('.row')];
const rowForms = () => rows().map(row => row.querySelector('ha-form'));
const removeButton = i => rows()[i].querySelector('ha-icon-button');

function change(form, value) {
  form.dispatchEvent(new CustomEvent('value-changed', {
    detail: { value: { ...form.data, ...value } },
    bubbles: true,
    composed: true,
  }));
}

function pick(picker, value) {
  picker.dispatchEvent(new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true }));
}

describe('forms', () => {
  beforeEach(() => open({ title: 'Afval', entities: [GFT, REST] }));

  test('hands the title and entities to the forms', () => {
    expect(mainForm().schema).toEqual([{ name: 'title', selector: { text: {} } }]);
    expect(mainForm().data).toEqual({ title: 'Afval' });
    expect(rowForms().map(form => form.data)).toEqual([{ entity: GFT }, { entity: REST }]);
  });

  test('only offers sensors', () => {
    const selector = { entity: { filter: { domain: 'sensor' } } };
    expect(rowForms()[0].schema[0].selector).toEqual(selector);
    expect(addButton().includeDomains).toEqual(['sensor']);
    open({ entities: [] });
    expect(addForm().schema[0].selector).toEqual(selector);
  });

  test('passes on each new hass', () => {
    const hass = createHass();
    editor.hass = hass;
    for (const form of [mainForm(), ...rowForms(), addButton()]) expect(form.hass).toBe(hass);
  });
});

test.each([
  ['nl', 'Titel', 'Laat leeg voor “Afvalkalender”', 'Entiteiten', 'Entiteit toevoegen', 'Verwijderen'],
  ['en', 'Title', 'Leave empty for “Waste calendar”', 'Entities', 'Add entity', 'Remove'],
])('labels in %s', (language, title, helper, heading, add, remove) => {
  open({ entities: [] }, language);
  const [titleField] = mainForm().schema;
  expect(mainForm().computeLabel(titleField)).toBe(title);
  expect(mainForm().computeHelper(titleField)).toBe(helper);
  expect(editor.shadowRoot.querySelector('.heading').textContent).toBe(heading);
  expect(addForm().computeLabel(addForm().schema[0])).toBe(add);
  change(addForm(), { add_entity: GFT });
  expect(removeButton(0).label).toBe(remove);
});

test('follows a language change', () => {
  open({ entities: [GFT] }, 'nl');
  editor.hass = createHass({ language: 'en' });
  expect(editor.shadowRoot.querySelector('.heading').textContent).toBe('Entities');
  expect(rowForms().map(form => form.data)).toEqual([{ entity: GFT }]);
});

describe('changes', () => {
  test('adds an entity with the button and starts again with a new one', () => {
    open({ entities: [GFT] });
    const before = addButton();
    expect(before.addButton).toBe(true);
    pick(before, REST);
    expect(fired).toEqual([{ type: TYPE, entities: [GFT, REST] }]);
    expect(rows()).toHaveLength(2);
    expect(addButton()).not.toBe(before);
  });

  test('ignores an empty choice', () => {
    open({ entities: [GFT] });
    pick(addButton(), undefined);
    expect(fired).toEqual([]);
  });

  test('shows a field without entities and the button with entities', () => {
    open({ entities: [] });
    expect([addForm(), addButton()].map(Boolean)).toEqual([true, false]);
    change(addForm(), { add_entity: GFT });
    expect([addForm(), addButton()].map(Boolean)).toEqual([false, true]);
    removeButton(0).dispatchEvent(new Event('click'));
    expect([addForm(), addButton()].map(Boolean)).toEqual([true, false]);
    expect(addForm().data).toEqual({});
  });

  test('adds the first entity to a config without entities', () => {
    open({});
    change(addForm(), { add_entity: GFT });
    expect(fired).toEqual([{ type: TYPE, entities: [GFT] }]);
  });

  test('removes an entity', () => {
    open({ entities: [GFT, REST, PMD] });
    removeButton(1).dispatchEvent(new Event('click'));
    expect(fired).toEqual([{ type: TYPE, entities: [GFT, PMD] }]);
    expect(rowForms().map(form => form.data)).toEqual([{ entity: GFT }, { entity: PMD }]);
  });

  test('replaces an entity', () => {
    open({ entities: [GFT, REST] });
    change(rowForms()[1], { entity: PMD });
    expect(fired).toEqual([{ type: TYPE, entities: [GFT, PMD] }]);
  });

  test('keeps other settings of an entity', () => {
    open({ entities: [{ entity: GFT, other: 1 }] });
    change(rowForms()[0], { entity: REST });
    expect(fired[0].entities).toEqual([{ entity: REST, other: 1 }]);
  });

  test('stores an entity without other settings as a plain ID', () => {
    open({ entities: [{ entity: GFT }] });
    change(rowForms()[0], { entity: REST });
    expect(fired[0].entities).toEqual([REST]);
  });

  test('sets the title, and removes it from the config when empty', () => {
    open({ entities: [] });
    change(mainForm(), { title: 'Afval' });
    change(mainForm(), { title: undefined });
    expect(fired).toEqual([{ type: TYPE, title: 'Afval', entities: [] }, { type: TYPE, entities: [] }]);
    expect(Object.hasOwn(fired[1], 'title')).toBe(false);
  });

  test('keeps settings it does not manage', () => {
    const grid_options = { columns: 6 };
    open({ entities: [GFT], grid_options });
    change(mainForm(), { title: 'Afval' });
    pick(addButton(), REST);
    expect(fired.map(config => config.grid_options)).toEqual([grid_options, grid_options]);
  });

  test('does not change the config it was given', () => {
    const entities = Object.freeze([GFT]);
    open(Object.freeze({ entities }));
    pick(addButton(), REST);
    removeButton(0).dispatchEvent(new Event('click'));
    expect(entities).toEqual([GFT]);
  });
});

test('keeps the same fields while typing', () => {
  open({ entities: [GFT] });
  const fields = () => [mainForm(), ...rowForms(), addButton()];
  const before = fields();
  change(mainForm(), { title: 'A' });
  change(mainForm(), { title: 'Af' });
  editor.hass = createHass();
  fields().forEach((field, i) => expect(field).toBe(before[i]));
});

test('value-changed does not leave the editor', () => {
  open({ entities: [GFT] });
  const listener = vi.fn();
  document.body.addEventListener('value-changed', listener);
  change(mainForm(), { title: 'Afval' });
  change(rowForms()[0], { entity: REST });
  pick(addButton(), PMD);
  document.body.removeEventListener('value-changed', listener);
  expect(fired).toHaveLength(3);
  expect(listener).not.toHaveBeenCalled();
});
