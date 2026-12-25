import { boundsOf } from './geometry.js';

export const TERRAIN_TYPES = {
  LAND: 'land',
  WATER: 'water',
  FOREST: 'forest',
  MOUNTAIN: 'mountain'
};

export const MIN_MAP_SIZE = 16;
export const MAX_MAP_SIZE = 160;
export const DEFAULT_MAP_SIZE = 120;

const MIN_SIZE_WITH_RIVER = 20;
const RIVER_END = 26;
const TERRAIN_EDGE_VARIATION = 1.5;

const MOUNTAINS = [
  { x: -0.88, y: -0.68, radius: 0.13 },
  { x: -0.68, y: -0.88, radius: 0.13 },
  { x: -0.86, y: -0.86, radius: 0.12 },
  { x: 0.87, y: 0.13, radius: 0.08 }
];

const GROVES = [
  { x: -0.67, y: -0.53, radius: 0.1 },
  { x: -0.67, y: 0.25, radius: 0.1 },
  { x: -0.17, y: -0.67, radius: 0.1 },
  { x: 0.67, y: 0.42, radius: 0.13 },
  { x: -0.42, y: 0.67, radius: 0.12 },
  { x: 0.75, y: -0.5, radius: 0.1 },
  { x: 0.08, y: 0.6, radius: 0.08 },
  { x: -0.85, y: -0.08, radius: 0.08 }
];

export const validMapSize = size =>
  Number.isInteger(size) && size >= MIN_MAP_SIZE && size <= MAX_MAP_SIZE;

export const createMap = (outline, terrain = {}) => Object.freeze({
  outline,
  bounds: boundsOf(outline),
  terrain
});

const squareOutline = size => {
  const min = -Math.floor(size / 2);
  const max = min + size;
  return [
    { x: min, y: min },
    { x: max, y: min },
    { x: max, y: max },
    { x: min, y: max }
  ];
};

export const createEmptySquareMap = (size, terrain = {}) => {
  if (!validMapSize(size)) {
    throw new Error(`Размер карты: целое число от ${MIN_MAP_SIZE} до ${MAX_MAP_SIZE}`);
  }
  return createMap(squareOutline(size), { ...terrain });
};

const blendBanks = (start, end, progress) => {
  const fraction = Math.min(1, Math.max(0, progress));
  const weight = fraction * fraction * (3 - 2 * fraction);
  return start.map((value, index) => value + (end[index] - value) * weight);
};

const riverBanks = y => {
  const lake = [10, 23 + 2 * Math.sin(y / 4)];
  if (y < -9) {
    const center = 23 + 7 * Math.sin((y + 10) / 9);
    const halfWidth = 2.6 + 0.6 * Math.sin(y / 5);
    return blendBanks([center - halfWidth, center + halfWidth], lake, (y + 22) / 13);
  }
  if (y <= 4) {
    return lake;
  }
  const center = 19 + 4 * Math.sin((y - 6) / 6);
  const halfWidth = 2.6 - 1.6 * (y - 6) / 20;
  return blendBanks(lake, [center - halfWidth, center + halfWidth], (y - 4) / 10);
};

const paintRiver = (terrain, bounds, scale) => {
  for (let y = bounds.minY; y < RIVER_END * scale; y++) {
    const [left, right] = riverBanks(y / scale);
    const start = Math.max(bounds.minX, Math.floor(left * scale));
    const end = Math.min(bounds.maxX, Math.ceil(right * scale));
    for (let x = start; x < end; x++) {
      terrain[`${x},${y}`] = TERRAIN_TYPES.WATER;
    }
  }
};

const paintRegion = (terrain, bounds, region, type, index) => {
  const halfSize = (bounds.maxX - bounds.minX) / 2;
  const centerX = region.x * halfSize;
  const centerY = region.y * halfSize;
  const radius = region.radius * halfSize;
  const reach = radius + Math.ceil(TERRAIN_EDGE_VARIATION);
  const startX = Math.max(bounds.minX, Math.floor(centerX - reach));
  const startY = Math.max(bounds.minY, Math.floor(centerY - reach));
  const endX = Math.min(bounds.maxX - 1, centerX + reach);
  const endY = Math.min(bounds.maxY - 1, centerY + reach);

  for (let x = startX; x <= endX; x++) {
    for (let y = startY; y <= endY; y++) {
      const key = `${x},${y}`;
      const angle = Math.atan2(y - centerY, x - centerX);
      const edge = radius + TERRAIN_EDGE_VARIATION * Math.sin(angle * 3 + index);
      const distance = Math.hypot(x + 0.5 - centerX, y + 0.5 - centerY);
      if (!terrain[key] && distance < edge) {
        terrain[key] = type;
      }
    }
  }
};

export const createSquareMap = size => {
  if (!Number.isInteger(size) || size < 1) {
    throw new Error('Некорректный размер карты');
  }
  if (size >= MIN_MAP_SIZE && size < MIN_SIZE_WITH_RIVER) {
    return createEmptySquareMap(size);
  }

  const outline = squareOutline(size);
  const bounds = boundsOf(outline);
  const terrain = {};
  paintRiver(terrain, bounds, size / DEFAULT_MAP_SIZE);
  MOUNTAINS.forEach((region, index) => paintRegion(terrain, bounds, region, TERRAIN_TYPES.MOUNTAIN, index));
  GROVES.forEach((region, index) => paintRegion(terrain, bounds, region, TERRAIN_TYPES.FOREST, index));
  return createMap(outline, terrain);
};

const rayCrossesEdge = (point, start, end) => {
  if ((start.y > point.y) === (end.y > point.y)) {
    return false;
  }
  const crossingX = (end.x - start.x) * (point.y - start.y) / (end.y - start.y) + start.x;
  return point.x < crossingX;
};

export const containsPoint = ({ outline }, point) => {
  let inside = false;
  let previous = outline.at(-1);
  for (const vertex of outline) {
    if (rayCrossesEdge(point, vertex, previous)) {
      inside = !inside;
    }
    previous = vertex;
  }
  return inside;
};

export const terrainPath = (map, type) => {
  const cells = [];
  for (const [key, terrain] of Object.entries(map.terrain)) {
    if (terrain === type) {
      const [x, y] = key.split(',');
      cells.push(`M${x} ${y}h1v1h-1Z`);
    }
  }
  return cells.join('');
};

export const terrainAt = (map, point) => {
  if (!containsPoint(map, point)) {
    return null;
  }
  const key = `${Math.floor(point.x)},${Math.floor(point.y)}`;
  return map.terrain[key] ?? TERRAIN_TYPES.LAND;
};

const pointInsideArea = (point, area) =>
  point.x >= area.minX && point.x < area.maxX && point.y >= area.minY && point.y < area.maxY;

const touchesCell = (center, radius, x, y) => {
  const nearestX = Math.min(x + 1, Math.max(x, center.x));
  const nearestY = Math.min(y + 1, Math.max(y, center.y));
  return Math.hypot(center.x - nearestX, center.y - nearestY) < radius;
};

export const canStandOnTerrain = (map, center, radius, terrain, areas = []) => {
  const matches = point => {
    const ground = terrainAt(map, point);
    return ground !== null && (ground === terrain || areas.some(area => pointInsideArea(point, area)));
  };

  for (let x = Math.floor(center.x - radius); x <= Math.floor(center.x + radius); x++) {
    for (let y = Math.floor(center.y - radius); y <= Math.floor(center.y + radius); y++) {
      if (touchesCell(center, radius, x, y) && !matches({ x: x + 0.5, y: y + 0.5 })) {
        return false;
      }
    }
  }
  return matches(center);
};
