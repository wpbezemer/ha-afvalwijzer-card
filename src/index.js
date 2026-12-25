import { AfvalwijzerCard } from './card.js';
import { AfvalwijzerCardEditor } from './editor.js';
import { localize, pageLanguage } from './localize.js';

const AFVALWIJZER_CARD_VERSION = '1.1.0';
console.info(`%c AFVALWIJZER-CARD %c v${AFVALWIJZER_CARD_VERSION} `, 'background:#9333ea;color:#fff;padding:2px 4px;border-radius:3px', 'background:#333;color:#fff;padding:2px 4px;border-radius:3px');

customElements.define('afvalwijzer-card-editor', AfvalwijzerCardEditor);
customElements.define('afvalwijzer-card', AfvalwijzerCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'afvalwijzer-card',
  name: 'Afvalwijzer Card',
  // Read each time Home Assistant builds the card list, when the page language is known.
  get description() {
    return localize(pageLanguage(), 'card.description');
  },
  preview: true,
});
