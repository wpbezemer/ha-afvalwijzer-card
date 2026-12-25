import { toEntityConfig } from './entities.js';
import { entityName } from './entity-name.js';
import { escapeHtml } from './escape-html.js';
import { firstWeekdayIndex } from './first-weekday.js';
import { localize, pageLanguage, userLanguage } from './localize.js';
import { chosenWasteTypes, ownColor, ownWasteTypes, toPair, wasteType } from './waste-types.js';

export class AfvalwijzerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
  }

  static getConfigElement() {
    return document.createElement('afvalwijzer-card-editor');
  }

  static getStubConfig() {
    return { entities: [] };
  }

  setConfig(config) {
    if (!config) throw new Error(localize(pageLanguage(), 'card.no_config'));
    this._config = {
      title: config.title,
      entities: Array.isArray(config.entities) ? config.entities.map(toEntityConfig) : [],
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  getCardSize() {
    return (this._config.entities || []).length + 1;
  }

  _localize(key, values) {
    return localize(userLanguage(this._hass), key, values);
  }

  _getDays(state, attrs) {
    if (attrs.days_until_collection_date !== undefined) {
      const n = parseInt(attrs.days_until_collection_date);
      return isNaN(n) ? null : n;
    }
    if (!state || state === 'unavailable' || state === 'unknown') return null;
    try {
      const d = new Date(state);
      d.setHours(0, 0, 0, 0);
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      return Math.round((d - now) / 86400000);
    } catch { return null; }
  }

  _formatDate(str) {
    if (!str || str === 'unavailable' || str === 'unknown') return '—';
    try {
      return new Date(str).toLocaleDateString(userLanguage(this._hass), {
        weekday: 'short', day: 'numeric', month: 'short'
      });
    } catch { return str; }
  }

  _urgencyLevel(days) {
    if (days === null) return 'unknown';
    if (days < 0)      return 'past';
    if (days === 0)    return 'today';
    if (days === 1)    return 'tomorrow';
    if (days <= 6)     return 'soon';
    if (days <= 14)    return 'week';
    return 'later';
  }

  _urgency(days) {
    const level = this._urgencyLevel(days);
    const text = ['soon', 'week', 'later'].includes(level) ? 'days' : level;
    return {
      level,
      label: this._localize(`badge.${text}`, { days }),
      sub: this._localize(`subtitle.${text}`, { days }),
    };
  }

  // The colors and icons in the circle: one of each, or two next to each other for a duo container.
  _icon(name, state, { colors, waste_types: wasteTypes }) {
    const chosen = toPair(wasteTypes);
    const types = chosenWasteTypes(chosen, ownWasteTypes(state, name));
    const ownColors = toPair(colors).map(color => ownColor(escapeHtml(color)));

    // One color is for both halves.
    const iconColors = [...Array(Math.max(types.length, ownColors.length)).keys()]
      .map(i => ownColors[i] || ownColors[0] || wasteType(types[i]).color);
    // Two colors with one waste type share an icon: the chosen one, or the general one.
    const svgs = types.length < iconColors.length
      ? [this._iconSvg(chosen[0], wasteType().color.fg)]
      : types.map((type, i) => this._iconSvg(type, iconColors[i].fg));
    return { colors: iconColors, svgs };
  }

  _iconSvg(name, color) {
    const n = (name || '').toLowerCase();
    const base = `xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" style="stroke:${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
    // ti-bottle (official tabler path)
    if (n.includes('plastic') || n.includes('pmd'))
      return `<svg ${base}><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M10 5h4v-2a1 1 0 0 0 -1 -1h-2a1 1 0 0 0 -1 1v2z"/><path d="M14 3.5c0 1.626 .507 3.212 1.45 4.537l.05 .07a8.093 8.093 0 0 1 1.5 4.694v6.199a2 2 0 0 1 -2 2h-6a2 2 0 0 1 -2 -2v-6.2c0 -1.682 .524 -3.322 1.5 -4.693l.05 -.07a7.823 7.823 0 0 0 1.45 -4.537"/><path d="M7 14.803a2.4 2.4 0 0 0 1 -.803a2.4 2.4 0 0 1 2 -1a2.4 2.4 0 0 1 2 1a2.4 2.4 0 0 0 2 1a2.4 2.4 0 0 0 2 -1a2.4 2.4 0 0 1 1 -.805"/></svg>`;
    // ti-leaf (official tabler path)
    if (n.includes('gft') || n.includes('bio') || n.includes('groen'))
      return `<svg ${base}><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M5 21c.5 -4.5 2.5 -8 7 -10"/><path d="M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3l.014 0"/></svg>`;
    // ti-file-text (official tabler path)
    if (n.includes('papier') || n.includes('blauw') || n.includes('karton'))
      return `<svg ${base}><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z"/><path d="M9 9l1 0"/><path d="M9 13l6 0"/><path d="M9 17l6 0"/></svg>`;
    if (n.includes('schoon') || n.includes('cleaning') || n.includes('reinig'))
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
        <path d="M12,-2 L12.4,-0.4 L2,0 L0.4,0.4 L0,2 L-0.4,0.4 L-2,0 L-0.4,-0.4 Z" fill="#7c3aed" transform="translate(12,2)"/>
        <path d="M0,-1.4 L0.28,-0.28 L1.4,0 L0.28,0.28 L0,1.4 L-0.28,0.28 L-1.4,0 L-0.28,-0.28 Z" fill="#7c3aed" transform="translate(3,3)"/>
        <path d="M0,-2 L0.4,-0.4 L2,0 L0.4,0.4 L0,2 L-0.4,0.4 L-2,0 L-0.4,-0.4 Z" fill="#7c3aed" transform="translate(21,4)"/>
        <path d="M0,-1.4 L0.28,-0.28 L1.4,0 L0.28,0.28 L0,1.4 L-0.28,0.28 L-1.4,0 L-0.28,-0.28 Z" fill="#7c3aed" transform="translate(1.5,12)"/>
        <path d="M0,-2 L0.4,-0.4 L2,0 L0.4,0.4 L0,2 L-0.4,0.4 L-2,0 L-0.4,-0.4 Z" fill="#7c3aed" transform="translate(22.5,11)"/>
        <path d="M0,-1.4 L0.28,-0.28 L1.4,0 L0.28,0.28 L0,1.4 L-0.28,0.28 L-1.4,0 L-0.28,-0.28 Z" fill="#7c3aed" transform="translate(21,18)"/>
        <rect x="10.5" y="5" width="3" height="2" rx="0.8" fill="#a855f7" stroke="#2e1065" stroke-width="0.9"/>
        <rect x="4" y="7" width="16" height="2.5" rx="1" fill="#a855f7" stroke="#2e1065" stroke-width="0.9"/>
        <path d="M5.5 9.5 L18.5 9.5 L17.5 21 Q17.5 21.5 17 21.5 H7 Q6.5 21.5 6.5 21 Z" fill="#9333ea" stroke="#2e1065" stroke-width="0.9"/>
      </svg>`;
    // ti-trash (official tabler path)
    return `<svg ${base}><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M4 7l16 0"/><path d="M10 11l0 6"/><path d="M14 11l0 6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/></svg>`;
  }

  _getWeekStart(date, weekStartsOn) {
    // weekStartsOn: 0 = sunday, 1 = monday, ...6 = saturday
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay(); // 0=sun, 1=mon, ...6=sat
    const diff = (day - weekStartsOn + 7) % 7;
    d.setDate(d.getDate() - diff);
    return d;
  }

  _section(days, targetDate) {
    if (days === null) return 'unknown';
    if (days < 0)     return 'past';
    if (days === 0)   return 'today';
    if (days === 1)   return 'tomorrow';

    const weekStartsOn = firstWeekdayIndex(this._hass.locale);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(targetDate);
    target.setHours(0, 0, 0, 0);

    const thisWeekStart = this._getWeekStart(now, weekStartsOn);
    const thisWeekEnd = new Date(thisWeekStart);
    thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);

    const nextWeekStart = new Date(thisWeekStart);
    nextWeekStart.setDate(nextWeekStart.getDate() + 7);
    const nextWeekEnd = new Date(nextWeekStart);
    nextWeekEnd.setDate(nextWeekEnd.getDate() + 6);

    if (target >= thisWeekStart && target <= thisWeekEnd) return 'this_week';
    if (target >= nextWeekStart && target <= nextWeekEnd) return 'next_week';
    return 'later';
  }

  _badgeCss(level) {
    if (level === 'today')    return 'background:#FDDCDA;color:#8B1A1A';
    if (level === 'tomorrow') return 'background:#FDE8D4;color:#9B3E10';
    if (level === 'soon')     return 'background:#FEF3D4;color:#7A5000';
    if (level === 'past')     return 'background:#eee;color:#999';
    return 'background:var(--secondary-background-color,#f5f5f5);color:var(--secondary-text-color,#888)';
  }

  _render() {
    if (!this._hass || !this._config) return;

    const items = this._config.entities.map(({ entity: id, name, ...settings }) => {
      const s = this._hass.states[id];
      if (!s) return null;
      const attrs = s.attributes || {};
      // A name set on the card doesn't change the icon and color.
      const ownName = entityName(this._hass, id);
      const days = this._getDays(s.state, attrs);
      return {
        name: entityName(this._hass, id, name),
        days,
        rawDate: s.state,
        urgency: this._urgency(days),
        icon: this._icon(ownName, s, settings),
        date: this._formatDate(s.state),
      };
    }).filter(Boolean).sort((a, b) => {
      const da = a.days === null ? 9999 : a.days < 0 ? 8888 : a.days;
      const db = b.days === null ? 9999 : b.days < 0 ? 8888 : b.days;
      return da - db;
    });

    let cardsHtml = '';
    let lastSection = null;

    items.forEach(item => {
      const section = this._section(item.days, item.rawDate);
      if (section !== lastSection) {
        cardsHtml += `<div class="sec-label">${this._localize(`section.${section}`)}</div>`;
        lastSection = section;
      }
      const { level } = item.urgency;
      const [color, secondColor] = item.icon.colors;
      const hasBorder = level === 'today' || level === 'tomorrow' || level === 'soon';
      const borderColor = level === 'today' ? '#C0392B'
        : level === 'tomorrow' ? color.accent : '#D4A017';
      const cardBg = (level === 'today' || level === 'tomorrow')
        ? color.tint
        : 'var(--card-background-color,#fff)';
      const iconBg = secondColor
        ? `linear-gradient(90deg, ${color.bg} 50%, ${secondColor.bg} 50%)`
        : color.bg;

      cardsHtml += `
        <div class="acard" style="
          background:${cardBg};
          ${hasBorder
            ? `border-left:4px solid ${borderColor};border-top:none;border-right:none;border-bottom:none;`
            : 'border:0.5px solid var(--divider-color,#e0e0e0);'}">
          <div class="icon${item.icon.svgs.length > 1 ? ' duo' : ''}" style="background:${iconBg}">
            ${item.icon.svgs.join('')}
          </div>
          <div class="body">
            <p class="title">${escapeHtml(item.name)}</p>
            <p class="sub">${item.urgency.sub}</p>
          </div>
          <div class="right">
            <p class="date">${escapeHtml(item.date)}</p>
            <span class="badge" style="${this._badgeCss(level)}">${item.urgency.label}</span>
          </div>
        </div>`;
    });

    if (!items.length) {
      cardsHtml = `<p class="empty">${this._localize('card.empty')}</p>`;
    }

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { padding: 16px 16px 8px; }
        .header { font-size: 16px; font-weight: 500; color: var(--primary-text-color); margin: 0 0 14px; }
        .sec-label { font-size: 11px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase;
          color: var(--secondary-text-color,#888); padding: 8px 0 4px; }
        .sec-label:first-child { padding-top: 0; }
        .acard { display: flex; align-items: center; gap: 14px; border-radius: 12px; padding: 12px 14px; margin-bottom: 8px; }
        .icon { width: 44px; height: 44px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .icon.duo svg { width: 16px; height: 16px; margin: 0 2px; }
        .body { flex: 1; min-width: 0; }
        .title { font-size: 14px; font-weight: 500; color: var(--primary-text-color); margin: 0 0 2px;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sub { font-size: 12px; color: var(--secondary-text-color,#888); margin: 0; }
        .right { text-align: right; flex-shrink: 0; }
        .date { font-size: 13px; font-weight: 500; color: var(--primary-text-color); margin: 0 0 4px; }
        .badge { display: inline-block; font-size: 11px; font-weight: 500; padding: 2px 8px; border-radius: 20px; }
        .empty { font-size: 13px; color: var(--secondary-text-color,#888); text-align: center; padding: 16px 0; margin: 0; }
      </style>
      <ha-card>
        <p class="header">${escapeHtml(this._config.title || this._localize('card.default_title'))}</p>
        ${cardsHtml}
      </ha-card>`;
  }
}
