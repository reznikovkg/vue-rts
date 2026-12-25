import { advanceBattle, resetAttack } from './combat.js';
import { canAttack, isBuilding, isBuilt, isResource, isUnit, stepToTarget, typeOf } from './entities.js';
import { ORDER_TYPES } from './events.js';
import { advanceGathering, isWorkOrder, stopWorkMovement } from './gathering.js';
import { distance } from './geometry.js';
import { advanceUnit, routeUnit } from './pathfinding.js';

const advanceConstruction = (entities, dt) => {
  for (const building of entities) {
    if (isBuilding(building) && !isBuilt(building)) {
      const progress = building.progress + dt / typeOf(building).buildTime;
      building.progress = Math.min(1, progress);
    }
  }
};

const createOrderQueue = events => {
  const pending = events.map(event => ({ ...event }));
  const byUnit = new Map();
  const completed = new Set();

  for (const event of pending) {
    if (!byUnit.has(event.unitId)) {
      byUnit.set(event.unitId, []);
    }
    byUnit.get(event.unitId).push(event);
  }

  const current = unit => byUnit.get(unit.id)?.[0];
  const finish = unit => {
    const event = byUnit.get(unit.id).shift();
    completed.add(event.id);
  };
  const remaining = entities => {
    const aliveIds = new Set(entities.map(entity => entity.id));
    return pending.filter(event => aliveIds.has(event.unitId) && !completed.has(event.id));
  };

  return { current, finish, remaining };
};

const activateMove = ({ map, entities }, unit, event) => {
  if (!map) {
    unit.target = { ...event.target };
  } else if (unit.activeEventId !== event.id) {
    routeUnit(map, entities, unit, event.target, event.groupIds);
  }
  resetAttack(unit);
};

const activateAttack = (unit, event) => {
  if (unit.activeEventId !== event.id) {
    unit.target = null;
    unit.path = [];
    unit.routeGoal = null;
    unit.repathDelay = 0;
  }
  if (unit.attackTargetId !== event.targetId) {
    unit.attackCooldown = 0;
  }
  unit.attackTargetId = event.targetId;
};

const isInvalidAttack = (frame, unit, event) =>
  event?.type === ORDER_TYPES.ATTACK &&
  !canAttack(unit, frame.byId.get(event.targetId), frame.relations);

const activateOrder = (frame, unit) => {
  const { orders } = frame;
  while (isInvalidAttack(frame, unit, orders.current(unit))) {
    orders.finish(unit);
  }

  const event = orders.current(unit);
  if (event?.type === ORDER_TYPES.MOVE) {
    activateMove(frame, unit, event);
  } else if (isWorkOrder(event)) {
    if (unit.activeEventId !== event.id) {
      stopWorkMovement(unit);
    }
    resetAttack(unit);
  } else if (event?.type === ORDER_TYPES.ATTACK) {
    activateAttack(unit, event);
  } else {
    unit.target = null;
    unit.path = [];
    resetAttack(unit);
  }
  unit.activeEventId = event?.id ?? null;
  return event;
};

const finishOrder = (frame, unit) => {
  frame.orders.finish(unit);
  return activateOrder(frame, unit);
};

const prepareUnits = frame => {
  const workingIds = new Set();
  for (const unit of frame.entities) {
    if (!isUnit(unit)) {
      continue;
    }
    const event = activateOrder(frame, unit);
    if (isWorkOrder(event)) {
      workingIds.add(unit.id);
    } else if (!frame.map && event?.type === ORDER_TYPES.MOVE) {
      const travelTime = distance(unit, event.target) / typeOf(unit).speed;
      unit.remainingTime = Math.max(0, frame.dt - travelTime);
    }
  }
  return workingIds;
};

const continueMovement = (frame, unit) => {
  let remaining = unit.remainingTime;
  let event = finishOrder(frame, unit);

  while (event?.type === ORDER_TYPES.MOVE && remaining > 0) {
    if (frame.map) {
      remaining = advanceUnit(frame.map, frame.entities, unit, remaining);
    } else {
      const travelTime = distance(unit, event.target) / typeOf(unit).speed;
      Object.assign(unit, stepToTarget(unit, remaining));
      remaining = Math.max(0, remaining - travelTime);
    }
    if (unit.target) {
      return;
    }
    event = finishOrder(frame, unit);
  }
};

const completeUnitOrder = (frame, unit) => {
  const { map, entities, dt, deliveries, orders } = frame;
  const event = orders.current(unit);
  if (!event) {
    return;
  }

  if (isWorkOrder(event)) {
    if (advanceGathering(map, entities, unit, event, dt, deliveries)) {
      stopWorkMovement(unit);
      finishOrder(frame, unit);
    }
  } else if (isInvalidAttack(frame, unit, event)) {
    finishOrder(frame, unit);
  } else if (event.type === ORDER_TYPES.MOVE && !unit.target) {
    continueMovement(frame, unit);
  }
};

export const advanceFrame = (entities, events, dt, map, relations) => {
  const nextEntities = entities.map(entity => ({ ...entity }));
  const frame = {
    entities: nextEntities,
    byId: new Map(nextEntities.map(entity => [entity.id, entity])),
    orders: createOrderQueue(events),
    deliveries: [],
    map,
    relations,
    dt
  };

  advanceConstruction(nextEntities, dt);
  const workingIds = prepareUnits(frame);
  const kills = [];
  const recordKill = kill => kills.push(kill);
  frame.entities = advanceBattle(nextEntities, dt, map, relations, recordKill, workingIds);

  for (const unit of frame.entities) {
    if (isUnit(unit)) {
      completeUnitOrder(frame, unit);
      delete unit.remainingTime;
    }
  }

  return {
    entities: frame.entities.filter(entity => !isResource(entity) || entity.remaining > 0),
    events: frame.orders.remaining(frame.entities),
    deliveries: frame.deliveries,
    kills
  };
};
