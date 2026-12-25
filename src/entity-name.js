// The name of an entity on the card, made by Home Assistant's own name function.
// `name` is what the editor's name field stores: a text, or parts such as `{ type: 'device' }`.
// Without one it is the entity's own name, which leaves out the name of its device.
export function entityName(hass, entityId, name) {
  if (name && typeof name === 'string') return name;

  const state = hass.states[entityId];
  // Home Assistant versions without this function, or without the parts, use the full name.
  return hass.formatEntityName?.(state, name || { type: 'entity' })
    || state.attributes.friendly_name
    || entityId;
}
