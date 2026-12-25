// An entity in the config is a plain ID or an object `{ entity, ...settings }`.
export function toEntityConfig(entry) {
  return typeof entry === 'string' ? { entity: entry } : entry;
}

// The shortest form for the config: a plain ID when there are no other settings.
export function fromEntityConfig(entityConfig) {
  return Object.keys(entityConfig).length === 1 ? entityConfig.entity : entityConfig;
}
