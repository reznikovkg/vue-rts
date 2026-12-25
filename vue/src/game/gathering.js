import { distanceToTarget } from './combat.js';
import { isBuilt, isResource, isWarehouse, isWorker, typeOf } from './entities.js';
import { advanceUnit, routeUnit } from './pathfinding.js';
import { ORDER_TYPES } from './events.js';
import { distance } from './geometry.js';

const GATHERING_EPSILON = 1e-9;
const INTERACTION_RANGE = 0.85;
const WAREHOUSE_RETRY_SECONDS = 0.5;

const inReach = (unit, target, point = unit) =>
  distanceToTarget(point, target) <= typeOf(unit).size / 2 + INTERACTION_RANGE;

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

const collect = (map, entities, unit, source, event, dt) => {
  const { capacity, gatherRate } = typeOf(unit);
  const time = approach(map, entities, unit, source, dt);
  if (time <= 0) {
    return false;
  }
  const progress = (event.gatherProgress ?? 0) + time * gatherRate;
  const amount = Math.min(
    Math.floor(progress + GATHERING_EPSILON),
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

export const canGather = (unit, target) => isWorker(unit) && isResource(target) && target.remaining > 0;

export const canDeliverTo = (unit, building) => isWorker(unit) && isWarehouse(building)
  && isBuilt(building) && building.hp > 0 && unit.groupId === building.groupId;

const warehouseCandidates = (entities, unit, preferredId) =>
  entities
    .filter(entity => canDeliverTo(unit, entity))
    .sort((first, second) => {
      const priority = Number(second.id === preferredId) - Number(first.id === preferredId);
      return priority || distance(unit, first) - distance(unit, second);
    });

const routeToWarehouse = (map, entities, unit, warehouse) => {
  if (inReach(unit, warehouse)) {
    return true;
  }
  if (!map) {
    return false;
  }

  const probe = { ...unit };
  const reached = point => inReach(unit, warehouse, point);
  routeUnit(map, entities, probe, warehouse, [], reached);
  const end = probe.path.at(-1) ?? probe.target;
  if (!end || !reached(end)) {
    return false;
  }

  Object.assign(unit, probe, { workTargetId: warehouse.id });
  return true;
};

const chooseWarehouse = (map, entities, unit, event, dt) => {
  const current = entities.find(entity =>
    entity.id === event.warehouseId && canDeliverTo(unit, entity)
  );
  const approaching = current && unit.workTargetId === current.id && unit.target;
  if (current && (approaching || inReach(unit, current))) {
    return current;
  }

  event.retryDelay = Math.max(0, (event.retryDelay ?? 0) - dt);
  if (event.retryDelay > 0) {
    return null;
  }

  stopWorkMovement(unit);
  const warehouse = warehouseCandidates(entities, unit, event.targetId)
    .find(candidate => routeToWarehouse(map, entities, unit, candidate));
  event.warehouseId = warehouse?.id ?? null;
  if (!warehouse) {
    event.retryDelay = WAREHOUSE_RETRY_SECONDS;
  }
  return warehouse;
};

const shouldDeliver = (unit, event, source) => {
  const { amount, type } = unit.cargo;
  if (!amount) {
    return false;
  }
  return event.delivering || !source || amount >= typeOf(unit).capacity || type !== source.type;
};

const deliverCargo = (map, entities, unit, event, dt, deliveries) => {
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
    delta: { [unit.cargo.type]: unit.cargo.amount }
  });
  unit.cargo = { type: null, amount: 0 };
  stopWorkMovement(unit);
  event.delivering = false;
  event.warehouseId = null;
  event.gatherProgress = 0;
  return true;
};

export const advanceGathering = (map, entities, unit, event, dt, deliveries) => {
  if (!isWorker(unit)) {
    return true;
  }

  const source = event.type === ORDER_TYPES.GATHER ? findResource(entities, event.targetId) : null;
  if (shouldDeliver(unit, event, source)) {
    const delivered = deliverCargo(map, entities, unit, event, dt, deliveries);
    return delivered && !source;
  }
  if (!source) {
    return true;
  }

  if (collect(map, entities, unit, source, event, dt)) {
    event.delivering = true;
    event.gatherProgress = 0;
    stopWorkMovement(unit);
  }
  return false;
};
