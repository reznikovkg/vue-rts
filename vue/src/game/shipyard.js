import { BUILDING_TYPES } from './entities.js';
import { boundsOf, boxCorners } from './geometry.js';
import { terrainAt, TERRAIN_TYPES } from './map.js';

export const SHIPYARD_DIRECTIONS = {
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
  north: { x: 0, y: -1 }
};

const DOCK = { minX: -1, maxX: 3, minY: -2, maxY: 2 };
const BUILDING_PARTS = [
  { minX: -3, maxX: -1, minY: -3, maxY: 3 },
  { minX: -1, maxX: 3, minY: -3, maxY: -2 },
  { minX: -1, maxX: 3, minY: 2, maxY: 3 }
];

export const shipyardLayout = building => {
  const direction = SHIPYARD_DIRECTIONS[building.direction ?? 'east'];
  const toWorld = ({ x, y }) => ({
    x: building.x + direction.x * x - direction.y * y,
    y: building.y + direction.y * x + direction.x * y
  });
  const rotate = box => boundsOf(boxCorners(box).map(toWorld));

  return { dock: rotate(DOCK), parts: BUILDING_PARTS.map(rotate) };
};

const fitsShore = (map, center, direction) => {
  const halfSize = BUILDING_TYPES.shipyard.size / 2;
  for (let x = center.x - halfSize; x < center.x + halfSize; x++) {
    for (let y = center.y - halfSize; y < center.y + halfSize; y++) {
      const cell = { x: x + 0.5, y: y + 0.5 };
      const offset = (cell.x - center.x) * direction.x + (cell.y - center.y) * direction.y;
      const required = offset >= 0 ? TERRAIN_TYPES.WATER : TERRAIN_TYPES.LAND;
      if (terrainAt(map, cell) !== required) {
        return false;
      }
    }
  }
  return true;
};

export const shipyardDirection = (map, center) =>
  Object.keys(SHIPYARD_DIRECTIONS).find(key => fitsShore(map, center, SHIPYARD_DIRECTIONS[key]));
