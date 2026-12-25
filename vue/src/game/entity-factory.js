import { BUILDING_TYPES, KINDS, UNIT_TYPES } from './entity-types.js';

let nextId = 1;

export const getNextEntityId = () => nextId;

export const ensureNextEntityId = value => {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error('Некорректный счетчик объектов');
  }
  nextId = Math.max(nextId, value);
};

export const createResource = (type, x, y, remaining = 40) => ({
  id: nextId++,
  kind: KINDS.RESOURCE,
  type,
  groupId: null,
  x,
  y,
  hp: 1,
  remaining
});

export const createUnit = (type, x, y, groupId = 'group1') => ({
  id: nextId++,
  kind: KINDS.UNIT,
  type,
  groupId,
  x,
  y,
  hp: UNIT_TYPES[type].maxHp,
  direction: 'south',
  target: null,
  path: [],
  repathDelay: 0,
  attackTargetId: null,
  attackCooldown: 0,
  ...(UNIT_TYPES[type].capacity ? {
    cargo: { type: null, amount: 0 }
  } : {})
});

export const createBuilding = (type, x, y, groupId = 'group1', direction = 'east') => ({
  id: nextId++,
  kind: KINDS.BUILDING,
  type,
  groupId,
  x,
  y,
  direction,
  hp: BUILDING_TYPES[type].maxHp
});
