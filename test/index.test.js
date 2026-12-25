import { expect, test } from 'vitest';
import '../src/index.js';

test('registers the card and its editor', () => {
  const card = document.createElement('afvalwijzer-card');
  expect(card.constructor.getConfigElement()).toBeInstanceOf(customElements.get('afvalwijzer-card-editor'));
});

test('the card list gets the description in the page language', () => {
  const [entry] = window.customCards;
  document.documentElement.lang = 'nl';
  expect({ ...entry }).toMatchObject({
    type: 'afvalwijzer-card',
    description: 'Ophaaldata per fractie met urgentie-indicatoren',
  });
  document.documentElement.lang = 'en';
  expect(entry.description).toBe('Collection dates per waste type with urgency indicators');
});
