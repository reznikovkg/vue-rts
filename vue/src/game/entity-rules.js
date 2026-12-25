import { BUILDING_TYPES, KINDS, RESOURCE_NODES, UNIT_TYPES } from './entity-types.js';
import { areEnemies } from './relations.js';

export const isResource = entity => entity?.kind === KINDS.RESOURCE;

export const recruitableTypes = buildingType => {
  const types = buildingType?.spawns;
  if (!types) {
    return [];
  }
  return Array.isArray(types) ? types : [types];
};

export const typeOf = entity => {
  if (isResource(entity)) {
    return RESOURCE_NODES[entity.type];
  }
  return isUnit(entity) ? UNIT_TYPES[entity.type] : BUILDING_TYPES[entity.type];
};

export const isUnit = entity => entity.kind === KINDS.UNIT;
export const isBuilding = entity => entity.kind === KINDS.BUILDING;

export const isMarket = entity => !!entity && isBuilding(entity)
  && !!BUILDING_TYPES[entity.type].market;
export const isWarehouse = entity => !!entity && isBuilding(entity)
  && !!BUILDING_TYPES[entity.type].storage;
export const isBuilt = entity => (entity.progress ?? 1) >= 1;
export const isWorker = entity => !!entity && isUnit(entity) && !!UNIT_TYPES[entity.type].capacity;

export const canAttack = (unit, target, relations) => !!unit && isUnit(unit) && unit.hp > 0
  && typeOf(unit).attack > 0 && !!target && !isResource(target) && target.hp > 0
  && areEnemies(relations, unit.groupId, target.groupId);
