import { canStandOnTerrain, containsPoint, terrainAt, TERRAIN_TYPES } from './map.js';
import { BUILDING_TYPES, isBuilding, typeOf, UNIT_TYPES } from './entities.js';
import { nearbyPoints } from './grid-search.js';
import { boxCorners, distanceToBox } from './geometry.js';
import { shipyardLayout, shipyardDirection } from './shipyard.js';

export { SHIPYARD_DIRECTIONS, shipyardLayout, shipyardDirection } from './shipyard.js';

const EDGE_INSET = 0.001;
const COLLISION_EPSILON = 1e-9;

export const toBox = (x, y, size) => ({
  minX: x - size / 2,
  maxX: x + size / 2,
  minY: y - size / 2,
  maxY: y + size / 2
});

const obstacleBoxes = (entity, unitType) => {
  if (entity.type === 'shipyard' && unitType?.ship) {
    return shipyardLayout(entity).parts;
  }
  return [toBox(entity.x, entity.y, typeOf(entity).size)];
};

const isShipyard = entity => isBuilding(entity) && entity.type === 'shipyard';

export const canUseUnitTerrain = (map, entities, unitType, point) => {
  const docks = unitType.ship
    ? entities.filter(isShipyard).map(entity => shipyardLayout(entity).dock)
    : [];
  return canStandOnTerrain(map, point, unitType.size / 2, unitType.terrain, docks);
};

export const canPlaceUnit = (map, entities, unitType, point) =>
  canUseUnitTerrain(map, entities, unitType, point) &&
  entities.every(entity => isClearOfEntity(point, unitType.size / 2, entity, unitType));

export const isClearOfEntity = (point, radius, entity, unitType) => {
  if (!isBuilding(entity)) {
    const gap = Math.hypot(point.x - entity.x, point.y - entity.y);
    return gap + COLLISION_EPSILON >= radius + typeOf(entity).size / 2;
  }
  return obstacleBoxes(entity, unitType).every(box =>
    distanceToBox(point, box) + COLLISION_EPSILON >= radius
  );
};

const distanceToSegment = (point, from, to) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const projection = (point.x - from.x) * dx + (point.y - from.y) * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, projection / lengthSquared)) : 0;
  return Math.hypot(point.x - from.x - t * dx, point.y - from.y - t * dy);
};

const crossesBox = (from, to, box) => {
  let enter = 0;
  let exit = 1;
  for (const [axis, min, max] of [['x', box.minX, box.maxX], ['y', box.minY, box.maxY]]) {
    const delta = to[axis] - from[axis];
    if (!delta) {
      if (from[axis] < min || from[axis] > max) {
        return false;
      }
    } else {
      const a = (min - from[axis]) / delta;
      const b = (max - from[axis]) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
      if (enter > exit) {
        return false;
      }
    }
  }
  return true;
};

export const isSegmentClear = (from, to, radius, entity, unitType) => {
  const size = typeOf(entity).size;
  if (!isBuilding(entity)) {
    return distanceToSegment(entity, from, to) + COLLISION_EPSILON >= radius + size / 2;
  }
  const clearsBox = box => {
    if (crossesBox(from, to, box)) {
      return false;
    }
    return boxCorners(box).every(corner =>
      distanceToSegment(corner, from, to) + COLLISION_EPSILON >= radius
    );
  };
  return isClearOfEntity(from, radius, entity, unitType)
    && isClearOfEntity(to, radius, entity, unitType)
    && obstacleBoxes(entity, unitType).every(clearsBox);
};

export const snapToGrid = (type, point) => {
  if (UNIT_TYPES[type]?.ship) {
    return point;
  }
  const size = BUILDING_TYPES[type].size;
  const left = Math.round(point.x - size / 2);
  const top = Math.round(point.y - size / 2);
  return {
    x: left + size / 2,
    y: top + size / 2
  };
};

const overlaps = (box, entity) => {
  const size = typeOf(entity).size;
  if (isBuilding(entity)) {
    const other = toBox(entity.x, entity.y, size);
    return box.minX < other.maxX && other.minX < box.maxX && box.minY < other.maxY
      && other.minY < box.maxY;
  }

  return distanceToBox(entity, box) < size / 2;
};

const matchesTerrain = (map, box, terrain) => {
  for (let x = Math.floor(box.minX); x < Math.ceil(box.maxX); x++) {
    for (let y = Math.floor(box.minY); y < Math.ceil(box.maxY); y++) {
      if (terrainAt(map, { x: x + 0.5, y: y + 0.5 }) !== terrain) {
        return false;
      }
    }
  }
  return true;
};

export const canPlaceBuilding = (map, entities, type, point) => {
  if (UNIT_TYPES[type]?.ship) {
    return canPlaceUnit(map, entities, UNIT_TYPES[type], point);
  }

  const building = BUILDING_TYPES[type];
  const box = toBox(point.x, point.y, building.size);
  if (!boxCorners(box, EDGE_INSET).every(corner => containsPoint(map, corner))) {
    return false;
  }

  const validSite = type === 'shipyard'
    ? Boolean(shipyardDirection(map, point))
    : matchesTerrain(map, box, building.terrain ?? TERRAIN_TYPES.LAND);
  return validSite && entities.every(entity => !overlaps(box, entity));
};

export const findBuildingSpot = (map, entities, type, near, maxRadius = 40) => {
  for (const candidate of nearbyPoints(near, maxRadius)) {
    const point = snapToGrid(type, candidate);
    if (canPlaceBuilding(map, entities, type, point)) {
      return point;
    }
  }
  return null;
};
