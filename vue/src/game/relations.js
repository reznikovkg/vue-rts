export const RELATIONS = { ALLY: 'ally', ENEMY: 'enemy', OWN: 'own' };
export const relationKey = (first, second) => JSON.stringify([first, second].sort());

export const relationOf = (relations, first, second) => {
  if (first === second) {
    return RELATIONS.OWN;
  }
  return relations?.[relationKey(first, second)] ?? RELATIONS.ENEMY;
};

export const areEnemies = (relations, first, second) =>
  Boolean(first && second) && relationOf(relations, first, second) === RELATIONS.ENEMY;
