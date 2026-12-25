import { cameraMatrix, screenToWorld, worldToScreen } from '../../game/camera.js';
import { canAttack, isBuilding, isUnit, isWorker } from '../../game/entities.js';
import { drawDepth } from '../../game/entity-geometry.js';
import { BUILDING_COSTS, canAfford } from '../../game/economy.js';
import { canObserve, rememberedBuildings, visibilityPaths } from '../../game/visibility.js';
import { canPlaceBuilding } from '../../game/placement.js';
import { PHASES } from './constants.js';
import { observed } from './helpers.js';

const findGroup = (state, id) => state.groups.find(group => group.id === id);

const visibleEntities = state => {
  const visibility = observed(state);
  return state.entities.filter(entity => canObserve(visibility, entity, state.buildGroupId));
};

const selectedEntities = state => state.entities.filter(entity => state.selectedIds.includes(entity.id));

const attackableGroups = (state, getters) => {
  if (state.phase === PHASES.FINISHED || !state.selectedIds.length) {
    return [];
  }
  const selected = getters?.getSelected ?? selectedEntities(state);
  const fighters = selected.filter(unit => isUnit(unit) && !isWorker(unit));
  if (!fighters.length) {
    return [];
  }

  const visible = getters?.getVisibleEntities ?? visibleEntities(state);
  const enemyIds = new Set();
  for (const target of visible) {
    if (!enemyIds.has(target.groupId) && fighters.some(unit => canAttack(unit, target, state.relations))) {
      enemyIds.add(target.groupId);
    }
  }
  return state.groups.filter(group => enemyIds.has(group.id));
};

export const getters = {
  getPhase: state => state.phase,
  isFinished: state => state.phase === PHASES.FINISHED,
  getElapsedSeconds: state => state.elapsedSeconds,
  getVictory: state => state.victory,
  getStatistics: state => state.statistics,
  getWinners: state => state.winnerGroupIds.map(id => findGroup(state, id)).filter(Boolean),
  getEntities: state => state.entities,
  hasSelection: state => state.selectedIds.length > 0,
  getGroups: state => state.groups,
  getActiveGroupId: state => state.buildGroupId,
  getActiveGroup: state => findGroup(state, state.buildGroupId),
  getRelations: state => state.relations,
  getDiplomacyMessage: state => state.diplomacyMessage,

  getMap: state => state.map,
  getMapSize: state => state.map.bounds.maxX - state.map.bounds.minX,
  getVisibility: observed,
  getFogPaths: state => visibilityPaths(state.map, observed(state)),
  getVisibleEntities: visibleEntities,
  getRememberedBuildings: state => rememberedBuildings(observed(state), state.entities,
    state.buildGroupId),

  getObjects: (state, getters) => {
    const visible = getters?.getVisibleEntities ?? visibleEntities(state);
    const buildings = visible.filter(isBuilding);
    const layers = visible.map(entity => ({
      entity,
      depth: drawDepth(entity, buildings)
    }));

    layers.sort((first, second) => first.depth - second.depth);
    return layers.map(layer => layer.entity);
  },
  getSelected: selectedEntities,
  getAttackableGroups: attackableGroups,
  isSelected: state => id => state.selectedIds.includes(id),
  getUnitEvents: state => id => state.events.filter(event => event.unitId === id),
  getGroup: state => id => findGroup(state, id),
  getResources: state => groupId => findGroup(state, groupId)?.resources ?? null,
  getCamera: state => state.camera,
  getViewport: state => state.viewport,
  toWorld: state => point => screenToWorld(state.camera, state.viewport, point),
  getCameraMatrix: state => cameraMatrix(state.camera, state.viewport),
  toScreen: state => point => worldToScreen(state.camera, state.viewport, point),
  getPlacement: state => state.placement,
  isPlacementValid: state => {
    const placement = state.placement;
    if (!placement || placement.x === null || state.phase === PHASES.FINISHED) {
      return false;
    }
    const resources = findGroup(state, state.buildGroupId)?.resources;
    return canAfford(resources, BUILDING_COSTS[placement.type])
      && canPlaceBuilding(state.map, state.entities, placement.type, placement);
  }
};
