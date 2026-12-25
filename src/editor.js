import { fromEntityConfig, toEntityConfig } from './entities.js';
import { localize, userLanguage } from './localize.js';

// mdi:close
const REMOVE_ICON = 'M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z';

const ENTITY_DOMAIN = 'sensor';
const ENTITY_SELECTOR = { entity: { filter: { domain: ENTITY_DOMAIN } } };
const MAIN_SCHEMA = [{ name: 'title', selector: { text: {} } }];
const ROW_SCHEMA = [{ name: 'entity', required: true, selector: ENTITY_SELECTOR }];
const ADD_SCHEMA = [{ name: 'add_entity', selector: ENTITY_SELECTOR }];

export class AfvalwijzerCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = null;
    this._hass = null;
    this._language = null;
  }

  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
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

    this.shadowRoot.querySelectorAll('ha-form, ha-entity-picker').forEach(el => { el.hass = this._hass; });
  }

  _build() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: flex; flex-direction: column; gap: 16px; }
        .heading { font-weight: 500; color: var(--primary-text-color); }
        .rows { display: flex; flex-direction: column; gap: 16px; }
        .rows:empty { display: none; }
        .row { display: flex; align-items: center; gap: 4px; }
        .row ha-form { flex: 1; min-width: 0; }
      </style>
      <div class="main"></div>
      <div class="heading">${this._localize('editor.entities')}</div>
      <div class="rows"></div>
      <div class="add"></div>`;

    this._rows = this.shadowRoot.querySelector('.rows');
    this._mainForm = this._createForm(MAIN_SCHEMA, value => this._mainChanged(value));
    this.shadowRoot.querySelector('.main').append(this._mainForm);
    this._add = this.shadowRoot.querySelector('.add');
  }

  _createForm(schema, onChange) {
    const labels = {
      title: this._localize('editor.title'),
      add_entity: this._localize('editor.add_entity'),
    };
    const helpers = {
      title: this._localize('editor.title_helper', { title: this._localize('card.default_title') }),
    };
    const form = document.createElement('ha-form');
    form.hass = this._hass;
    form.schema = schema;
    form.data = {};
    form.computeLabel = field => labels[field.name];
    form.computeHelper = field => helpers[field.name];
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

    const remove = document.createElement('ha-icon-button');
    remove.path = REMOVE_ICON;
    remove.label = this._localize('editor.remove_entity');
    remove.addEventListener('click', () => this._setEntities(this._entities.toSpliced(index(), 1)));

    row.append(
      this._createForm(ROW_SCHEMA, value =>
        this._setEntities(this._entities.with(index(), fromEntityConfig(value)))
      ),
      remove,
    );
    return row;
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
