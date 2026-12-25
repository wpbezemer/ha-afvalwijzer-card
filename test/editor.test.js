import { beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { AfvalwijzerCardEditor } from '../src/editor.js';
import { createHass, deviceSensor } from './helpers.js';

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
  const states = { [GFT]: deviceSensor('GFT', 1), [REST]: deviceSensor('Restafval', 2) };
  editor.hass = createHass({ language, states });
  editor.setConfig({ type: TYPE, ...config });
  document.body.replaceChildren(editor);
}

const mainForm = () => editor.shadowRoot.querySelector('.main ha-form');
const addForm = () => editor.shadowRoot.querySelector('.add ha-form');
const addButton = () => editor.shadowRoot.querySelector('.add ha-entity-picker');
const rows = () => [...editor.shadowRoot.querySelectorAll('.row')];
const rowForms = () => rows().map(row => row.querySelector('ha-form'));
const [editButton, removeButton] = [0, 1].map(n => i => rows()[i].querySelectorAll('ha-icon-button')[n]);
const list = () => editor.shadowRoot.querySelector('.list');
const settings = () => editor.shadowRoot.querySelector('.settings');
const settingsForm = () => settings().querySelector('ha-form');
// The fields of the settings, also those next to each other in a row.
const settingsFields = () => settingsForm().schema.flatMap(field => field.schema || field);
const click = button => button.dispatchEvent(new Event('click'));

// Like ha-form, which takes over the new value before it reports it.
function change(form, value) {
  form.data = { ...form.data, ...value };
  form.dispatchEvent(new CustomEvent('value-changed', {
    detail: { value: form.data },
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
    expect(mainForm().schema).toMatchObject([{ name: 'title', selector: { text: {} } }]);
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
    click(removeButton(0));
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
    click(removeButton(1));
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
    click(removeButton(0));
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

describe('settings of an entity', () => {
  const NAME = [{ type: 'device' }, { type: 'entity' }];

  function openSettings(entry, language) {
    open({ entities: [REST, entry] }, language);
    click(editButton(1));
  }

  test('replace the list, and the back button returns to it', () => {
    openSettings(GFT);
    expect([list().hidden, settings().hidden]).toEqual([true, false]);
    expect(settings().querySelector('.heading').textContent).toBe('GFT');
    click(settings().querySelector('ha-icon-button'));
    expect([list().hidden, settings().hidden]).toEqual([false, true]);
    expect(settingsForm()).toBeNull();
    expect(fired).toEqual([]);
  });

  test.each([
    ['nl', 'Bewerken', 'Terug', ['Entiteit', 'Naam', 'Afvalsoort', 'Kleur', 'Tweede afvalsoort', 'Tweede kleur'], 'Voor een container met twee afvalsoorten'],
    ['en', 'Edit', 'Back', ['Entity', 'Name', 'Waste type', 'Color', 'Second waste type', 'Second color'], 'For a container with two waste types'],
  ])('labels in %s', (language, edit, back, fields, helper) => {
    openSettings(GFT, language);
    expect(editButton(1).label).toBe(edit);
    expect(settings().querySelector('ha-icon-button').label).toBe(back);
    expect(settingsFields().map(settingsForm().computeLabel)).toEqual(fields);
    expect(settingsFields().map(settingsForm().computeHelper).filter(Boolean)).toEqual([helper]);
  });

  test("use Home Assistant's name field, for the chosen entity", () => {
    openSettings(GFT);
    expect(settingsForm().schema[1]).toMatchObject({ selector: { entity_name: {} }, context: { entity: 'entity' } });
  });

  test("show the card's default when there is no name", () => {
    openSettings(GFT);
    expect(settingsForm().data).toMatchObject({ entity: GFT, name: { type: 'entity' } });
  });

  test.each([['Groene bak', 'Groene bak'], [NAME, 'Afvalwijzer 1234AB 1 GFT']])('set the name %j', (name, heading) => {
    openSettings(GFT);
    change(settingsForm(), { name });
    expect(fired).toEqual([{ type: TYPE, entities: [REST, { entity: GFT, name }] }]);
    expect(settingsForm().data.name).toEqual(name);
    expect(settings().querySelector('.heading').textContent).toBe(heading);
  });

  test.each([[undefined], [''], [{ type: 'entity' }]])('leave a default name out of the config: %j', name => {
    openSettings({ entity: GFT, name: 'Groene bak' });
    change(settingsForm(), { name });
    expect(fired).toEqual([{ type: TYPE, entities: [REST, GFT] }]);
  });

  test('show the default again after restoring it', () => {
    openSettings({ entity: GFT, name: 'Groene bak' });
    change(settingsForm(), { name: undefined });
    expect(settingsForm().data.name).toEqual({ type: 'entity' });
  });

  test('leave an emptied name empty while typing', () => {
    openSettings({ entity: GFT, name: 'Groene bak' });
    const form = settingsForm();
    change(form, { name: '' });
    editor.hass = createHass();
    expect(settingsForm()).toBe(form);
    expect(form.data.name).toBe('');
  });

  test('replace the entity and keep its other settings', () => {
    openSettings({ entity: GFT, name: 'Bak', other: 1 });
    change(settingsForm(), { entity: PMD });
    expect(fired[0].entities).toEqual([REST, { entity: PMD, other: 1, name: 'Bak' }]);
  });

  test('show the ID of an entity that does not exist', () => {
    openSettings(PMD);
    expect(settings().querySelector('.heading').textContent).toBe(PMD);
  });

  test('follow a change made elsewhere, and close when the entity is gone', () => {
    openSettings(GFT);
    editor.setConfig({ type: TYPE, entities: [REST, { entity: GFT, name: 'Bak' }] });
    expect(settingsForm().data.name).toBe('Bak');
    editor.setConfig({ type: TYPE, entities: [REST] });
    expect([list().hidden, settings().hidden]).toEqual([false, true]);
  });

  test('stay open on a language change', () => {
    openSettings(GFT);
    editor.hass = createHass({ language: 'en' });
    expect(settings().hidden).toBe(false);
    expect(settings().querySelector('ha-icon-button').label).toBe('Back');
  });
});

describe('waste types and colors of an entity', () => {
  const DUO = 'sensor.afvalwijzer_1234ab_1_duo';
  const GREEN = '#5D9B2A';
  const GREY = '#888780';

  function openColors(entry) {
    editor = document.createElement('afvalwijzer-card-editor');
    fired = [];
    editor.addEventListener('config-changed', ev => {
      fired.push(ev.detail.config);
      editor.setConfig(ev.detail.config);
    });
    const states = {
      [GFT]: deviceSensor('GFT', 1),
      [DUO]: deviceSensor('Restafval/GFT', 1, undefined, { waste_types: ['gfte', 'rest'] }),
      'sensor.afvalwijzer_1234ab_1_both': deviceSensor('Restafval/GFT', 1),
    };
    editor.hass = createHass({ states });
    editor.setConfig({ type: TYPE, entities: [entry] });
    click(editButton(0));
  }

  const selector = name => settingsFields().find(field => field.name === name).selector;
  const defaults = () => ['color', 'second_color'].map(name => selector(name).ui_color.default_color);
  const types = () => [settingsForm().data.waste_type, settingsForm().data.second_waste_type];
  const colors = () => [settingsForm().data.color, settingsForm().data.second_color];
  const saved = () => fired.at(-1).entities[0];

  test.each([[GFT, ['gft', undefined]], [DUO, ['gft', 'rest']], [PMD, [undefined, undefined]]])(
    "show the entity's own waste types: %s", (entity, expected) => {
      openColors(entity);
      expect(types()).toEqual(expected);
    },
  );

  test('offer the waste types that the card has an icon for', () => {
    openColors(GFT);
    expect(selector('waste_type').select.options).toEqual([
      { value: 'rest', label: 'Restafval' },
      { value: 'gft', label: 'GFT / Bio' },
      { value: 'papier', label: 'Papier' },
      { value: 'pmd', label: 'Plastic / PMD' },
      { value: 'reiniging', label: 'Containerreiniging' },
    ]);
    expect(selector('second_waste_type')).toEqual(selector('waste_type'));
  });

  test('are in one row per half', () => {
    openColors(GFT);
    const rows = settingsForm().schema.filter(field => field.type === 'grid');
    expect(rows.map(row => row.schema.map(field => field.name)))
      .toEqual([['waste_type', 'color'], ['second_waste_type', 'second_color']]);
  });

  test('save waste types as one list', () => {
    openColors(GFT);
    change(settingsForm(), { waste_type: 'papier' });
    expect(saved()).toEqual({ entity: GFT, waste_types: ['papier'] });
    expect(defaults()[0]).toBe('#2B7FC7');
    change(settingsForm(), { second_waste_type: 'rest' });
    expect(saved()).toEqual({ entity: GFT, waste_types: ['papier', 'rest'] });
    change(settingsForm(), { second_waste_type: undefined });
    expect(saved()).toEqual({ entity: GFT, waste_types: ['papier'] });
    change(settingsForm(), { waste_type: undefined });
    expect(saved()).toBe(GFT);
    expect(types()).toEqual(['gft', undefined]);
  });

  test('keep an unknown first waste type drawn as it was', () => {
    openColors(PMD);
    change(settingsForm(), { second_waste_type: 'gft' });
    expect(saved()).toEqual({ entity: PMD, waste_types: ['rest', 'gft'] });
  });

  test('a default color follows another waste type', () => {
    openColors({ entity: GFT, waste_types: ['gft', 'rest'], colors: [GREEN, 'red'] });
    expect(colors()).toEqual([undefined, 'red']);
    change(settingsForm(), { waste_type: 'papier' });
    expect(saved()).toEqual({ entity: GFT, waste_types: ['papier', 'rest'], colors: ['#2B7FC7', 'red'] });
  });

  test('chosen waste types stay with another entity, those of the entity do not', () => {
    openColors({ entity: GFT, waste_types: ['papier'] });
    change(settingsForm(), { entity: DUO });
    expect(saved()).toEqual({ entity: DUO, waste_types: ['papier', 'rest'] });

    openColors(DUO);
    change(settingsForm(), { entity: GFT });
    expect(saved()).toBe(GFT);
  });

  describe('with two waste types in the name', () => {
    const BOTH = 'sensor.afvalwijzer_1234ab_1_both';

    test('do not propose anything before there is a second waste type or color', () => {
      openColors(BOTH);
      change(settingsForm(), { color: 'red' });
      expect(saved()).toEqual({ entity: BOTH, colors: ['red'] });
    });

    test.each([['gft', ['rest', 'gft']], ['rest', ['gft', 'rest']]])(
      'propose the other one for the first: %s', (second, expected) => {
        openColors(BOTH);
        change(settingsForm(), { second_waste_type: second });
        expect(saved()).toEqual({ entity: BOTH, waste_types: expected });
        expect(types()).toEqual(expected);
      },
    );

    test('propose both with a second color', () => {
      openColors(BOTH);
      change(settingsForm(), { second_color: 'red' });
      expect(saved()).toEqual({ entity: BOTH, waste_types: ['rest', 'gft'], colors: [GREY, 'red'] });
      expect(types()).toEqual(['rest', 'gft']);
      expect(colors()).toEqual([undefined, 'red']);
    });

    test('keep a waste type that was already chosen', () => {
      openColors({ entity: BOTH, waste_types: ['papier'] });
      change(settingsForm(), { second_waste_type: 'gft' });
      expect(saved()).toEqual({ entity: BOTH, waste_types: ['papier', 'gft'] });
    });

    test('take the proposal back without a second waste type', () => {
      openColors(BOTH);
      change(settingsForm(), { second_waste_type: 'gft' });
      change(settingsForm(), { second_waste_type: undefined });
      expect(saved()).toBe(BOTH);
      expect(types()).toEqual(['gft', undefined]);
    });
  });
  test.each([[GFT, [GREEN, undefined]], [DUO, [GREEN, GREY]], [PMD, [GREY, undefined]]])(
    "show the entity's own colors as the default: %s", (entity, expected) => {
      openColors(entity);
      expect(defaults()).toEqual(expected);
      expect(colors()).toEqual([undefined, undefined]);
    },
  );

  test("add the default to Home Assistant's color list", () => {
    openColors(GFT);
    expect(['color', 'second_color'].map(name => selector(name).ui_color.extra_options))
      .toEqual([[{ value: GREEN, label: 'Standaardkleur' }], undefined]);
  });

  test('follow another entity', () => {
    openColors(GFT);
    change(settingsForm(), { entity: DUO });
    expect(defaults()).toEqual([GREEN, GREY]);
    expect(saved()).toBe(DUO);
  });

  test('are saved as one list', () => {
    openColors(GFT);
    change(settingsForm(), { color: 'red' });
    expect(saved()).toEqual({ entity: GFT, colors: ['red'] });
    change(settingsForm(), { second_color: '#476447' });
    expect(saved()).toEqual({ entity: GFT, colors: ['red', '#476447'] });
    change(settingsForm(), { second_color: undefined });
    expect(saved()).toEqual({ entity: GFT, colors: ['red'] });
    change(settingsForm(), { color: undefined });
    expect(saved()).toBe(GFT);
  });

  test('fill the other color with its default', () => {
    openColors(GFT);
    change(settingsForm(), { second_color: 'red' });
    expect(saved()).toEqual({ entity: GFT, colors: [GREEN, 'red'] });

    openColors(DUO);
    change(settingsForm(), { color: 'red' });
    expect(saved()).toEqual({ entity: DUO, colors: ['red', GREY] });
  });

  test('are left out when both are the default', () => {
    openColors({ entity: DUO, colors: ['red', GREY] });
    change(settingsForm(), { color: undefined });
    expect(saved()).toBe(DUO);
  });

  test('stay the same when the name changes', () => {
    openColors({ entity: DUO, colors: ['red'] });
    expect(colors()).toEqual(['red', 'red']);
    change(settingsForm(), { name: 'Bak' });
    expect(saved()).toEqual({ entity: DUO, name: 'Bak', colors: ['red', 'red'] });
  });

  test('do not reset an emptied name', () => {
    openColors({ entity: GFT, colors: ['red'], name: 'Bak' });
    const form = settingsForm();
    change(form, { name: '' });
    editor.setConfig(fired.at(-1));
    expect(form.data.name).toBe('');
  });
});

test('value-changed does not leave the editor', () => {
  open({ entities: [GFT] });
  const listener = vi.fn();
  document.body.addEventListener('value-changed', listener);
  change(mainForm(), { title: 'Afval' });
  change(rowForms()[0], { entity: REST });
  click(editButton(0));
  change(settingsForm(), { name: 'Bak' });
  pick(addButton(), PMD);
  document.body.removeEventListener('value-changed', listener);
  expect(fired).toHaveLength(4);
  expect(listener).not.toHaveBeenCalled();
});
