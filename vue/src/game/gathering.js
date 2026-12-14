import { distanceToTarget } from './combat.js';
import { isBuilt, isResource, isWarehouse, isWorker, typeOf } from './entities.js';
import { advanceUnit, routeUnit } from './pathfinding.js';
import { ORDER_TYPES } from './events.js';

const EPS = 1e-9;
const inReach = (unit, target, point = unit) =>
  distanceToTarget(point, target) <= typeOf(unit).size / 2 + 0.85;
const distance = (unit, target) => Math.hypot(target.x - unit.x, target.y - unit.y);
const findResource = (entities, targetId) => entities.find(entity =>
  entity.id === targetId && isResource(entity) && entity.remaining > 0
);

export const stopWorkMovement = unit => {
  unit.target = null;
  unit.path = [];
  unit.routeGoal = null;
  unit.repathDelay = 0;
  unit.workTargetId = null;
};

// Возвращает время, оставшееся после подхода к объекту. Без пути не добываем.
export const approach = (map, entities, unit, target, dt) => {
  if (inReach(unit, target)) {
    stopWorkMovement(unit);
    return dt;
  }
  if (!map) {
    return 0;
  }
  if (unit.workTargetId !== target.id) {
    stopWorkMovement(unit);
  }
  if (!unit.target) {
    unit.repathDelay = Math.max(0, unit.repathDelay - dt);
    if (unit.repathDelay > 0) {
      return 0;
    }
    routeUnit(map, entities, unit, target, [], point => inReach(unit, target, point));
    unit.workTargetId = target.id;
  }
  const left = advanceUnit(map, entities, unit, dt);
  if (!inReach(unit, target)) {
    return 0;
  }
  stopWorkMovement(unit);
  return left;
};

// Прогресс добычи хранится в событии, груз — в объекте карты.
const collect = (map, entities, unit, event, dt) => {
  const source = findResource(entities, event.targetId);
  if (!isWorker(unit) || !source) {
    return true;
  }
  const { capacity, gatherRate } = typeOf(unit);
  if (unit.cargo.amount >= capacity || unit.cargo.amount && unit.cargo.type !== source.type) {
    return true;
  }
  const time = approach(map, entities, unit, source, dt);
  if (time <= 0) {
    return false;
  }
  const progress = (event.gatherProgress ?? 0) + time * gatherRate;
  const amount = Math.min(
    Math.floor(progress + EPS),
    capacity - unit.cargo.amount,
    source.remaining
  );
  event.gatherProgress = Math.max(0, progress - amount);
  if (amount > 0) {
    unit.cargo = {
      type: source.type,
      amount: unit.cargo.amount + amount
    };
    source.remaining -= amount;
  }
  return unit.cargo.amount >= capacity || source.remaining === 0;
};
export const isWorkOrder = event => event?.type === ORDER_TYPES.GATHER
  || event?.type === ORDER_TYPES.DELIVER;
export const canDeliverTo = (unit, building) => isWorker(unit) && isWarehouse(building)
  && isBuilt(building) && building.hp > 0 && unit.groupId === building.groupId;

// Сначала пробуем указанный склад, затем ближайшие доступные свои склады.
// Если маршрут отсутствует, перебираем альтернативы; повторяем поиск с паузой.
const chooseWarehouse = (map, entities, unit, event, dt) => {
  const candidates = entities
    .filter(entity => canDeliverTo(unit, entity))
    .sort((a, b) => {
      const priority = Number(b.id === event.targetId) - Number(a.id === event.targetId);
      return priority || distance(unit, a) - distance(unit, b);
    });
  const current = candidates.find(e => e.id === event.warehouseId);
  if (current && (inReach(unit, current) || unit.workTargetId === current.id && unit.target)) {
    return current;
  }
  event.retryDelay = Math.max(0, (event.retryDelay ?? 0) - dt);
  if (event.retryDelay > 0) {
    return null;
  }
  stopWorkMovement(unit);
  for (const candidate of candidates) {
    if (inReach(unit, candidate)) {
      event.warehouseId = candidate.id;
      return candidate;
    }
    if (!map) {
      continue;
    }
    const probe = { ...unit };
    routeUnit(map, entities, probe, candidate, [], p => inReach(unit, candidate, p));
    const end = probe.path.at(-1) ?? probe.target;
    if (!end || !inReach(unit, candidate, end)) {
      continue;
    }
    Object.assign(unit, probe, { workTargetId: candidate.id });
    event.warehouseId = candidate.id;
    return candidate;
  }
  event.warehouseId = null;
  event.retryDelay = 0.5;
  return null;
};


export const advanceGathering = (map, entities, unit, event, dt, deliveries) => {
  if (!isWorker(unit)) {
    return true;
  }
  const source = event.type === ORDER_TYPES.GATHER
    ? findResource(entities, event.targetId)
    : null;
  const { capacity } = typeOf(unit);
  const cargo = unit.cargo;
  const mustDeliver = cargo.amount > 0 && (event.delivering || !source || cargo.amount >= capacity
    || cargo.type !== source.type);
  if (mustDeliver) {
    event.delivering = true;
    const warehouse = chooseWarehouse(map, entities, unit, event, dt);
    if (!warehouse) {
      return false;
    }
    approach(map, entities, unit, warehouse, dt);
    if (!inReach(unit, warehouse)) {
      return false;
    }
    deliveries.push({
      groupId: unit.groupId,
      unitId: unit.id,
      warehouseId: warehouse.id,
      delta: { [cargo.type]: cargo.amount }
    });
    unit.cargo = { type: null, amount: 0 };
    stopWorkMovement(unit);
    event.delivering = false;
    event.warehouseId = null;
    event.gatherProgress = 0;
    return !source;
  }
  if (!source) {
    return true;
  }
  const done = collect(map, entities, unit, event, dt);
  if (done) {
    event.delivering = true;
    event.gatherProgress = 0;
    stopWorkMovement(unit);
  }
  return false;
};
