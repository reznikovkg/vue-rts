import { canAttack, isUnit, typeOf } from './entities.js';
import { removeOrder, ORDER_TYPES } from './events.js';
import { areEnemies, relationKey, RELATIONS } from './relations.js';

export const nationStrength = (entities, groupId) => entities.reduce((sum, entity) => {
  if (entity.groupId !== groupId || entity.hp <= 0) {
    return sum;
  }

  const type = typeOf(entity);
  const combatPower = isUnit(entity) ? (type.attack ?? 0) * (type.attackSpeed ?? 0) : 0;
  return sum + entity.hp + combatPower;
}, 0);

export const decideAlliance = (entities, groups, relations, requester, recipient) => {
  const strength = nationStrength(entities, recipient);
  const hasStrongerEnemy = groups.some(group =>
    group.id !== requester &&
    areEnemies(relations, recipient, group.id) &&
    nationStrength(entities, group.id) > strength
  );

  return hasStrongerEnemy || strength <= nationStrength(entities, requester);
};

const resetAttack = unit => {
  unit.attackTargetId = null;
  unit.attackCooldown = 0;
  unit.target = null;
  unit.path = [];
  unit.routeGoal = null;
  unit.repathDelay = 0;
  unit.activeEventId = null;
};

const cancelInvalidAttacks = state => {
  const byId = new Map(state.entities.map(entity => [entity.id, entity]));
  const cancelled = state.events.filter(event =>
    event.type === ORDER_TYPES.ATTACK &&
    !canAttack(byId.get(event.unitId), byId.get(event.targetId), state.relations)
  );
  cancelled.forEach(event => {
    state.events = removeOrder(state.events, event.id);
  });

  state.entities.filter(isUnit).forEach(unit => {
    const target = byId.get(unit.attackTargetId);
    if (unit.attackTargetId != null && !canAttack(unit, target, state.relations)) {
      resetAttack(unit);
    }
  });
};

export const changeRelation = (state, requester, recipient, relation) => {
  if (requester === recipient || ![RELATIONS.ALLY, RELATIONS.ENEMY].includes(relation)) {
    return false;
  }
  const validGroups = [requester, recipient].every(id =>
    state.groups.some(group => group.id === id)
  );
  if (!validGroups) {
    return false;
  }

  if (
    relation === RELATIONS.ALLY &&
    !decideAlliance(state.entities, state.groups, state.relations, requester, recipient)
  ) {
    return false;
  }

  state.relations = { ...state.relations, [relationKey(requester, recipient)]: relation };
  cancelInvalidAttacks(state);
  return true;
};
