// `bg` is behind the icon, `fg` the icon itself, `accent` the border and `tint` the row.
const standard = (bg, fg, accent) => ({ bg, fg, accent, tint: `${bg}44` });

// The waste types that the card has an icon and color for. The first one with a word in the name counts.
const WASTE_TYPES = [
  { id: 'pmd', words: ['plastic', 'pmd'], color: standard('#FDE8D4', '#C05A1A', '#E8793A') },
  { id: 'gft', words: ['gft', 'bio', 'groen'], color: standard('#DDEFC9', '#3B6D11', '#5D9B2A') },
  { id: 'papier', words: ['papier', 'blauw', 'karton'], color: standard('#D4E8F6', '#185FA5', '#2B7FC7') },
  { id: 'rest', words: ['rest', 'grijs'], color: standard('#E5E5E2', '#444441', '#888780') },
  { id: 'reiniging', words: ['schoon', 'cleaning', 'reinig'], color: standard('#EDE9FE', '#6D28D9', '#7C3AED') },
];
const UNKNOWN = { color: standard('#E5E5E2', '#444441', '#888780') };

export const WASTE_TYPE_IDS = ['rest', 'gft', 'papier', 'pmd', 'reiniging'];

// The waste type in a name. Without an `id` the card doesn't know it.
export function wasteType(name) {
  const text = (name || '').toLowerCase();
  return WASTE_TYPES.find(({ words }) => words.some(word => text.includes(word))) || UNKNOWN;
}

// The IDs of the two waste types in a name such as "Restafval/GFT", in that order, or null.
export function guessDuoTypes(name) {
  const text = (name || '').toLowerCase();
  const found = WASTE_TYPES.flatMap(({ id, words }) => {
    const positions = words.map(word => text.indexOf(word)).filter(position => position >= 0);
    return positions.length ? [{ id, position: Math.min(...positions) }] : [];
  });
  // Cleaning a container is a service, not one of two types in it.
  if (found.length !== 2 || found.some(({ id }) => id === 'reiniging')) return null;
  return found.sort((a, b) => a.position - b.position).map(({ id }) => id);
}

// Lighter and darker shades of a color set on the card.
export function ownColor(color) {
  // Home Assistant's color field stores the name of a theme color, such as `deep-purple`, or a CSS color.
  const accent = /^[a-z-]+$/.test(color) ? `var(--${color}-color, ${color})` : color;
  return {
    bg: `color-mix(in srgb, ${accent} 25%, white)`,
    fg: `color-mix(in srgb, ${accent} 70%, black)`,
    accent,
    tint: `color-mix(in srgb, ${accent} 12%, transparent)`,
  };
}

// The `colors` or `waste_types` of an entity: one, or two for a split icon.
export function toPair(values) {
  return [values].flat().filter(value => value && typeof value === 'string').slice(0, 2);
}

// The names to recognize the waste types of an entity by: one, or two for a duo container.
// For a duo container the integration lists them in `waste_types`.
export function ownWasteTypes(state, name) {
  const types = state?.attributes?.waste_types;
  return Array.isArray(types) && types.length === 2 ? types.map(String) : [name];
}

// The waste types with those chosen on the card in their place.
export function chosenWasteTypes(chosen, own) {
  return [0, 1].filter(i => chosen[i] || i in own).map(i => chosen[i] || own[i]);
}
