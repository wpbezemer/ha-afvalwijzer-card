const DAY = 86400000;

export function createHass({ language = 'nl', firstWeekday = 'monday', states = {} } = {}) {
  return {
    language,
    locale: { language, first_weekday: firstWeekday },
    states,
    // Like Home Assistant's: joins the parts that the entity has. `names` stands in for its registries.
    formatEntityName: (state, name) =>
      [name].flat().map(part => part.text || state.names?.[part.type]).filter(Boolean).join(' '),
  };
}

// The same sensor with a device, which gives it the full name "<device> <entity>".
export function deviceSensor(entity, days, device = 'Afvalwijzer 1234AB 1', attributes) {
  return { ...sensor(`${device} ${entity}`, days, attributes), names: { entity, device } };
}

// A sensor like the integration's: the state is the date, the attribute the days left.
// Call this after setting the fake clock.
export function sensor(name, days, attributes = {}) {
  const now = new Date();
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) + days * DAY);
  return {
    state: date.toISOString().slice(0, 10),
    attributes: { friendly_name: name, days_until_collection_date: days, ...attributes },
  };
}
