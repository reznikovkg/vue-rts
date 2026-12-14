// Разреженная симметричная таблица: отсутствие записи означает соперничество.
export const RELATIONS = { ALLY: 'ally', ENEMY: 'enemy', OWN: 'own' };
export const relationKey = (a, b) => JSON.stringify([a, b].sort());
export const relationOf = (relations, a, b) => a === b ? RELATIONS.OWN : relations?.[relationKey(a,
  b)] ?? RELATIONS.ENEMY;
export const areEnemies = (relations, a, b) => !!a && !!b
  && relationOf(relations, a, b) === RELATIONS.ENEMY;
