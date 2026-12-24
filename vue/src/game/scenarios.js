import { canAttack, createBuilding, createUnit, isBuilding, isUnit } from './entities.js';
import { addOrders, ORDER_TYPES } from './events.js';
import { DEFAULT_MAP_SIZE } from './map.js';
import { createGroups } from './groups.js';
import { findBuildingSpot } from './placement.js';
import { findSpawnPoint } from './spawn.js';
import { createResourceNodes } from './resource-nodes.js';

export const DEFAULT_GROUP_COUNT = 2;
const BASE_RADIUS = 28;
const START_UNITS = ['slow', 'slow', 'fast'];

export const createBase = (map, entities, group, index) => {
  const angle = index * 2.4;
  const radiusX = Math.min(BASE_RADIUS, (map.bounds.maxX - map.bounds.minX) * (BASE_RADIUS / DEFAULT_MAP_SIZE));
  const radiusY = Math.min(BASE_RADIUS, (map.bounds.maxY - map.bounds.minY) * (BASE_RADIUS / DEFAULT_MAP_SIZE));
  const near = { x: Math.cos(angle) * radiusX, y: Math.sin(angle) * radiusY };
  const castleSpot = findBuildingSpot(map, entities, 'castle', near);
  if (!castleSpot) {
    return [];
  }
  const base = [createBuilding('castle', castleSpot.x, castleSpot.y, group.id)];
  const houseSpot = findBuildingSpot(map, [...entities, ...base], 'house', {
    x: castleSpot.x - 4,
    y: castleSpot.y
  });
  if (houseSpot) {
    base.push(createBuilding('house', houseSpot.x, houseSpot.y, group.id));
  }
  START_UNITS.forEach(type => {
    const point = findSpawnPoint(map, [...entities, ...base], base[0], type);
    if (point) {
      base.push(createUnit(type, point.x, point.y, group.id));
    }
  });
  return base;
};

const attackTargets = (unit, targets, relations) => {
  const distance = target => Math.hypot(target.x - unit.x, target.y - unit.y);
  return targets
    .filter(target => canAttack(unit, target, relations))
    .sort((a, b) => Number(isBuilding(a)) - Number(isBuilding(b)) || distance(a) - distance(b));
};

export const planAttacks = (events, nextEventId, units, targets, append = true, relations) => {
  let next = { events, nextEventId };
  for (const unit of units) {
    const enemies = attackTargets(unit, targets, relations);
    if (!enemies.length) {
      continue;
    }
    next = addOrders(next.events, next.nextEventId, [unit.id], {
      type: ORDER_TYPES.ATTACK,
      targetId: enemies[0].id,
    }, append);
    let previous = next.events.at(-1);
    for (const target of enemies.slice(1)) {
      const event = {
        type: ORDER_TYPES.ATTACK,
        targetId: target.id,
        id: next.nextEventId++,
        unitId: unit.id,
        nextId: null,
      };
      previous.nextId = event.id;
      next.events.push(event);
      previous = event;
    }
  }
  return next;
};

export const createBattle = (map, groupCount = DEFAULT_GROUP_COUNT) => {
  const groups = createGroups(groupCount);
  const entities = [];
  groups.forEach((group, index) => entities.push(...createBase(map, entities, group, index + 1)));
  entities.push(...createResourceNodes(map, entities, entities.filter(e => e.type === 'castle')));
  const { events, nextEventId } = planAttacks([], 1, entities.filter(isUnit), entities);
  return {
    groups,
    entities,
    events,
    nextEventId
  };
};
