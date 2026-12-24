import { screenToWorld } from '../../game/camera.js';
import { BUILDING_COSTS, UNIT_COSTS, canAfford, costDelta } from '../../game/economy.js';
import {
  BUILDING_TYPES,
  createBuilding,
  createUnit,
  isBuilding,
  isBuilt,
  recruitableTypes
} from '../../game/entities.js';
import { shipyardDirection, snapToGrid } from '../../game/placement.js';
import { findSpawnPoint } from '../../game/spawn.js';
import { MUTATIONS, PHASES } from './constants.js';

const purchase = (commit, entity, cost) => {
  commit(MUTATIONS.CHANGE_RESOURCES, { groupId: entity.groupId, delta: costDelta(cost) });
  commit(MUTATIONS.ADD_ENTITY, entity);
};

const startPlacement = ({ commit, state }, type) => {
  if (state.phase === PHASES.FINISHED || !Object.hasOwn(BUILDING_TYPES, type)) {
    return;
  }
  const cancel = state.placement?.type === type;
  commit(MUTATIONS.SET_PLACEMENT, cancel ? null : { type, x: null, y: null });
};

const movePlacement = ({ commit, state }, screenPoint) => {
  const point = screenToWorld(state.camera, state.viewport, screenPoint);
  const cell = snapToGrid(state.placement.type, point);
  commit(MUTATIONS.SET_PLACEMENT, { ...state.placement, ...cell });
};

const cancelPlacement = ({ commit }) => commit(MUTATIONS.SET_PLACEMENT, null);

const placeBuilding = ({ commit, state, getters }, { keep = false } = {}) => {
  if (state.phase === PHASES.FINISHED || !getters.isPlacementValid) {
    return;
  }
  const { type, x, y } = state.placement;
  const group = state.groups.find(item => item.id === state.buildGroupId);
  const cost = BUILDING_COSTS[type];
  if (!canAfford(group?.resources, cost)) {
    return;
  }

  const direction = type === 'shipyard' ? shipyardDirection(state.map, { x, y }) : undefined;
  const building = createBuilding(type, x, y, group.id, direction);
  building.progress = 0;
  purchase(commit, building, cost);

  if (!keep) {
    cancelPlacement({ commit });
  }
};

const spawnUnits = ({ commit, state }, { id, count = 1, type }) => {
  if (state.phase === PHASES.FINISHED) {
    return;
  }
  const building = state.entities.find(entity => entity.id === id && isBuilding(entity));
  if (!building || !isBuilt(building)) {
    return;
  }

  const options = recruitableTypes(BUILDING_TYPES[building.type]);
  const unitType = type ?? options[0];
  const group = state.groups.find(item => item.id === building.groupId);
  const cost = UNIT_COSTS[unitType];
  if (!options.includes(unitType) || !canAfford(group?.resources, cost, count)) {
    return;
  }

  for (let index = 0; index < count; index++) {
    const point = findSpawnPoint(state.map, state.entities, building, unitType);
    if (!point) {
      break;
    }
    purchase(commit, createUnit(unitType, point.x, point.y, group.id), cost);
  }
};

export const constructionActions = {
  startPlacement,
  movePlacement,
  cancelPlacement,
  placeBuilding,
  spawnUnits
};
