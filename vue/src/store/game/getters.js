import { cameraMatrix, worldToScreen } from '../../game/camera.js';
import { isBuilding, isUnit, typeOf } from '../../game/entities.js';
import { BUILDING_COSTS, canAfford } from '../../game/economy.js';
import { canObserve, rememberedBuildings, visibilityPaths } from '../../game/visibility.js';
import { remainingGroups } from '../../game/result.js';
import { canPlaceBuilding } from '../../game/placement.js';
import { PHASES } from './constants.js';
import { observed } from './helpers.js';

const byDepth = (a, b) => a.x + a.y - (b.x + b.y);

const isBehind = (unit, building) => {
  const half = typeOf(building).size / 2;
  if (unit.x > building.x + half || unit.y > building.y + half) {
    return false;
  }
  return unit.x < building.x - half || unit.y < building.y - half;
};

const drawDepth = (entity, buildings) => {
  if (isBuilding(entity)) {
    return entity.x + entity.y;
  }
  return buildings.reduce((depth, building) => {
    const reach = typeOf(building).size / 2 + 1;
    if (Math.abs(entity.x - building.x) > reach || Math.abs(entity.y - building.y) > reach) {
      return depth;
    }
    const center = building.x + building.y;
    return isBehind(entity, building)
      ? Math.min(depth, center - 0.01)
      : Math.max(depth, center + 0.01);
  }, entity.x + entity.y);
};

const visibleEntities = state => {
  const visibility = observed(state);
  return state.entities.filter(entity => canObserve(visibility, entity, state.buildGroupId));
};

export const getters = {
  getMap: state => state.map,
  getVisibility: observed,
  getFogPaths: state => visibilityPaths(state.map, observed(state)),
  getVisibleEntities: visibleEntities,
  getRememberedBuildings: state => rememberedBuildings(observed(state), state.entities,
    state.buildGroupId),
  getUnits: state => state.entities.filter(isUnit).sort(byDepth),
  getBuildings: state => state.entities.filter(isBuilding).sort(byDepth),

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
  getSelected: state => state.entities.filter(entity => state.selectedIds.includes(entity.id)),
  isSelected: state => id => state.selectedIds.includes(id),
  getUnitEvents: state => id => state.events.filter(event => event.unitId === id),
  getGroup: state => id => state.groups.find(group => group.id === id),
  getResources: state => groupId => state.groups.find(group => group.id === groupId)?.resources
    ?? null,
  getRemainingGroups: state => remainingGroups(state.entities),
  getCameraMatrix: state => cameraMatrix(state.camera, state.viewport),
  toScreen: state => point => worldToScreen(state.camera, state.viewport, point),
  getPlacement: state => state.placement,
  isPlacementValid: state => {
    const placement = state.placement;
    if (!placement || placement.x === null || state.phase === PHASES.FINISHED) {
      return false;
    }
    const resources = state.groups.find(group => group.id === state.buildGroupId)?.resources;
    return canAfford(resources, BUILDING_COSTS[placement.type])
      && canPlaceBuilding(state.map, state.entities, placement.type, placement);
  }
};
