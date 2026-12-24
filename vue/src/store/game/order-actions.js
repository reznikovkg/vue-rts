import { screenToWorld } from '../../game/camera.js';
import { canAttack, isResource, isUnit, isWorker, typeOf } from '../../game/entities.js';
import { ORDER_TYPES } from '../../game/events.js';
import { canDeliverTo } from '../../game/gathering.js';
import { containsPoint } from '../../game/map.js';
import { planAttacks } from '../../game/scenarios.js';
import { assignSlots, formationSlots } from '../../game/selection.js';
import { canObserve } from '../../game/visibility.js';
import { MUTATIONS, PHASES } from './constants.js';
import { observed } from './helpers.js';

const groupByTerrain = units => {
  const groups = new Map();

  for (const unit of units) {
    const { terrain, ship } = typeOf(unit);
    const key = `${terrain}:${Boolean(ship)}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(unit);
  }

  return groups.values();
};

const obstaclesAtDestinations = ({ entities, events }) => {
  const lastOrder = new Map(events.map(event => [event.unitId, event]));

  return entities.map(entity => {
    const order = lastOrder.get(entity.id);
    return order?.type === ORDER_TYPES.MOVE ? { ...entity, path: [order.target] } : entity;
  });
};

const moveGroup = ({ state, commit }, units, target, append) => {
  const { terrain, ship } = typeOf(units[0]);
  const radius = Math.max(...units.map(unit => typeOf(unit).size / 2));
  const groupIds = units.map(unit => unit.id);
  const obstacles = obstaclesAtDestinations(state);
  const slots = formationSlots(state.map, obstacles, target, units.length, radius, groupIds, terrain, ship);

  for (const { unit, point } of assignSlots(units, slots, target)) {
    if (!point && append) {
      continue;
    }

    const order = point
      ? { type: ORDER_TYPES.MOVE, target: point, groupIds }
      : { type: ORDER_TYPES.MOVE, target: { x: unit.x, y: unit.y } };
    commit(MUTATIONS.ADD_ORDERS, { unitIds: [unit.id], order, append });
  }
};

const moveSelected = (context, { point, append = false }) => {
  const { state, getters } = context;
  if (state.phase === PHASES.FINISHED) {
    return;
  }

  const target = screenToWorld(state.camera, state.viewport, point);
  if (!containsPoint(state.map, target)) {
    return;
  }

  for (const units of groupByTerrain(getters.getSelected.filter(isUnit))) {
    moveGroup(context, units, target, append);
  }
};

const canGather = (unit, target) => isWorker(unit) && isResource(target) && target.remaining > 0;

const targetOrder = (type, canPerform) => ({ state, getters, commit }, { targetId, append = false }) => {
  if (state.phase === PHASES.FINISHED) {
    return;
  }

  const target = state.entities.find(entity => entity.id === targetId);
  if (!target) {
    return;
  }

  const unitIds = getters.getSelected
    .filter(unit => canPerform(unit, target, state.relations))
    .map(unit => unit.id);

  if (unitIds.length) {
    commit(MUTATIONS.ADD_ORDERS, { unitIds, order: { type, targetId }, append });
  }
};

const attackGroup = ({ commit, state, getters }, payload) => {
  if (state.phase === PHASES.FINISHED) {
    return;
  }

  const { groupId, visibleOnly } = typeof payload === 'string' ? { groupId: payload } : payload;
  const targets = state.entities.filter(entity =>
    entity.groupId === groupId && entity.hp > 0 &&
    (!visibleOnly || canObserve(observed(state), entity, state.buildGroupId))
  );
  const units = getters.getSelected.filter(unit =>
    targets.some(target => canAttack(unit, target, state.relations))
  );
  if (!units.length) {
    return;
  }

  const orders = planAttacks(state.events, state.nextEventId, units, targets, false, state.relations);
  commit(MUTATIONS.SET_ORDERS, { ...orders, unitIds: units.map(unit => unit.id) });
};

export const orderActions = {
  moveSelected,
  attackGroup,
  attackSelected: targetOrder(ORDER_TYPES.ATTACK, canAttack),
  gatherSelected: targetOrder(ORDER_TYPES.GATHER, canGather),
  deliverSelected: targetOrder(ORDER_TYPES.DELIVER, canDeliverTo)
};
