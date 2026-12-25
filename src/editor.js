import { fromEntityConfig, toEntityConfig } from './entities.js';
import { entityName } from './entity-name.js';
import { localize, userLanguage } from './localize.js';

// mdi:close
const REMOVE_ICON = 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z';
// mdi:pencil
const EDIT_ICON = 'M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z';
// mdi:chevron-left
const BACK_ICON = 'M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z';

const ENTITY_DOMAIN = 'sensor';
const ENTITY_SELECTOR = { entity: { filter: { domain: ENTITY_DOMAIN } } };
const ENTITY_FIELD = { name: 'entity', required: true, selector: ENTITY_SELECTOR };

// `label` and `helper` are translation keys. Rows in the list have no label, their heading says it.
const MAIN_SCHEMA = [
  { name: 'title', label: 'editor.title', helper: 'editor.title_helper', selector: { text: {} } },
];
const ROW_SCHEMA = [ENTITY_FIELD];
const SETTINGS_SCHEMA = [
  { ...ENTITY_FIELD, label: 'editor.entity' },
  { name: 'name', label: 'editor.name', selector: { entity_name: {} }, context: { entity: 'entity' } },
];
const ADD_SCHEMA = [{ name: 'add_entity', label: 'editor.add_entity', selector: ENTITY_SELECTOR }];

// The name field shows Home Assistant's default, device and entity, when it has no value.
// The card's default is the entity alone, so that is what the field gets.
function toSettings(entry) {
  const entityConfig = toEntityConfig(entry);
  return { ...entityConfig, name: entityConfig.name || { type: 'entity' } };
}

// Leaves out a name that is empty or the default.
function fromSettings({ name, ...entityConfig }) {
  const isDefault = !name || (name.type === 'entity' && Object.keys(name).length === 1);
  return fromEntityConfig(isDefault ? entityConfig : { ...entityConfig, name });
}

const isEqual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export class AfvalwijzerCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = null;
    this._hass = null;
    this._language = null;
    // Index of the entity whose settings are open.
    this._editing = null;
  }

  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    const isReady = this._hass && this._config && this._language === userLanguage(hass);
    this._hass = hass;
    if (isReady) this._passHass();
    else this._update();
  }

  get _entities() {
    return Array.isArray(this._config.entities) ? this._config.entities : [];
  }

  _localize(key, values) {
    return localize(this._language, key, values);
  }

  _fire(config) {
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config },
      bubbles: true,
      composed: true,
    }));
  }

  // Existing forms get new values in place, so a field that is being typed in keeps its focus.
  _update() {
    if (!this._hass || !this._config) return;

    if (this._language !== userLanguage(this._hass)) {
      this._language = userLanguage(this._hass);
      this._build();
    }

    this._mainForm.data = { title: this._config.title };

    const entities = this._entities;
    while (this._rows.children.length > entities.length) this._rows.lastElementChild.remove();
    while (this._rows.children.length < entities.length) this._rows.append(this._createRow());
    entities.forEach((entry, i) => {
      this._rows.children[i].querySelector('ha-form').data = toEntityConfig(entry);
    });

    if (this._add.dataset.empty !== String(!entities.length)) this._resetAdd();

    this._updateSettings();
    this._passHass();
  }

  _passHass() {
    this.shadowRoot.querySelectorAll('ha-form, ha-entity-picker').forEach(el => { el.hass = this._hass; });
  }

  // Shows either the list or the settings of one entity.
  _updateSettings() {
    if (this._editing >= this._entities.length) this._editing = null;
    const isOpen = this._editing !== null;
    this._list.hidden = isOpen;
    this._settings.hidden = !isOpen;
    if (!isOpen) {
      this._settings.replaceChildren();
      return;
    }

    const entry = this._entities[this._editing];
    if (!this._settings.children.length) this._settings.append(...this._createSettings());

    const { entity, name } = toEntityConfig(entry);
    this._settings.querySelector('.heading').textContent =
      this._hass.states[entity] ? entityName(this._hass, entity, name) : entity;

    // The form can be ahead of the config, such as an emptied name before a new one is typed.
    const form = this._settings.querySelector('ha-form');
    if (!isEqual(fromSettings(form.data), entry)) form.data = toSettings(entry);
  }

  _createSettings() {
    const back = this._createIconButton(BACK_ICON, 'editor.back', () => this._openSettings(null));

    const heading = document.createElement('div');
    heading.className = 'heading';

    const header = document.createElement('div');
    header.className = 'settings-header';
    header.append(back, heading);

    const form = this._createForm(SETTINGS_SCHEMA, value => {
      this._setEntities(this._entities.with(this._editing, fromSettings(value)));
      // Restoring the default clears the field, so it gets the card's default back.
      if (value.name === undefined) form.data = toSettings(fromSettings(value));
    });
    form.data = toSettings(this._entities[this._editing]);
    return [header, form];
  }

  _openSettings(index) {
    this._editing = index;
    this._updateSettings();
  }

  _build() {
    this.shadowRoot.innerHTML = `
      <style>
        .list, .settings { display: flex; flex-direction: column; gap: 16px; }
        [hidden] { display: none; }
        .heading { font-weight: 500; color: var(--primary-text-color); }
        .rows { display: flex; flex-direction: column; gap: 16px; }
        .rows:empty { display: none; }
        .row { display: flex; align-items: center; }
        .row ha-form { flex: 1; min-width: 0; }
        /* Like the header of Home Assistant's own editors. */
        .settings-header { display: flex; align-items: center; }
        .settings-header .heading { font-size: var(--ha-font-size-l); font-weight: normal; }
      </style>
      <div class="list">
        <div class="main"></div>
        <div class="heading">${this._localize('editor.entities')}</div>
        <div class="rows"></div>
        <div class="add"></div>
      </div>
      <div class="settings" hidden></div>`;

    this._list = this.shadowRoot.querySelector('.list');
    this._settings = this.shadowRoot.querySelector('.settings');
    this._rows = this.shadowRoot.querySelector('.rows');
    this._mainForm = this._createForm(MAIN_SCHEMA, value => this._mainChanged(value));
    this.shadowRoot.querySelector('.main').append(this._mainForm);
    this._add = this.shadowRoot.querySelector('.add');
  }

  _createForm(schema, onChange) {
    const form = document.createElement('ha-form');
    form.hass = this._hass;
    form.schema = schema;
    form.data = {};
    form.computeLabel = field => field.label && this._localize(field.label);
    form.computeHelper = field =>
      field.helper && this._localize(field.helper, { title: this._localize('card.default_title') });
    form.addEventListener('value-changed', ev => {
      ev.stopPropagation();
      onChange(ev.detail.value);
    });
    return form;
  }

  _createRow() {
    const row = document.createElement('div');
    row.className = 'row';
    const index = () => [...this._rows.children].indexOf(row);

    row.append(
      this._createForm(ROW_SCHEMA, value =>
        this._setEntities(this._entities.with(index(), fromEntityConfig(value)))
      ),
      this._createIconButton(EDIT_ICON, 'editor.edit_entity', () => this._openSettings(index())),
      this._createIconButton(REMOVE_ICON, 'editor.remove_entity', () =>
        this._setEntities(this._entities.toSpliced(index(), 1))
      ),
    );
    return row;
  }

  _createIconButton(path, label, onClick) {
    const button = document.createElement('ha-icon-button');
    button.path = path;
    button.label = this._localize(label);
    button.addEventListener('click', onClick);
    return button;
  }

  // Like Home Assistant's own entity list: a field for the first entity, then an "Add entity" button.
  // A picker can keep showing what was picked, so each addition starts with a new one.
  _resetAdd() {
    const empty = !this._entities.length;
    this._add.dataset.empty = empty;
    this._add.replaceChildren(
      empty
        ? this._createForm(ADD_SCHEMA, value => this._addEntity(value.add_entity))
        : this._createAddButton()
    );
  }

  // The button is part of Home Assistant's entity picker, which also translates its text.
  // Versions before 2025.11 show a regular field instead.
  _createAddButton() {
    const picker = document.createElement('ha-entity-picker');
    picker.hass = this._hass;
    picker.includeDomains = [ENTITY_DOMAIN];
    picker.addButton = true;
    picker.addEventListener('value-changed', ev => {
      ev.stopPropagation();
      if (ev.detail.value) this._addEntity(ev.detail.value);
    });
    return picker;
  }

  _addEntity(entity) {
    this._resetAdd();
    this._setEntities([...this._entities, entity]);
  }

  _mainChanged(value) {
    const config = { ...this._config, ...value };
    if (!config.title) delete config.title;
    this._fire(config);
  }

  _setEntities(entities) {
    this._fire({ ...this._config, entities });
  }
}
