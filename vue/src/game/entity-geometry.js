import { directionAngle } from './direction.js';
import { isBuilding, isResource, isUnit, typeOf } from './entity-rules.js';

const HULL_POINTS = [
  [0.5, 0],
  [0.25, 0.3],
  [-0.35, 0.3],
  [-0.45, 0],
  [-0.35, -0.3],
  [0.25, -0.3]
];

export const shipPoints = (x, y, size, direction = 'east') => {
  const angle = directionAngle(direction);
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return HULL_POINTS.map(([dx, dy]) => {
    const pointX = x + (dx * cosine - dy * sine) * size;
    const pointY = y + (dx * sine + dy * cosine) * size;
    return `${pointX},${pointY}`;
  }).join(' ');
};

const HIT_PADDING = 0.35;

const byDepth = (a, b) => a.x + a.y - (b.x + b.y);

const containsEntity = (entity, point, padding) => {
  const radius = typeOf(entity).size / 2 + padding;
  const dx = Math.abs(entity.x - point.x);
  const dy = Math.abs(entity.y - point.y);
  if (isBuilding(entity)) {
    return dx <= radius && dy <= radius;
  }
  return Math.hypot(dx, dy) <= radius;
};

export const entityAtPoint = (entities, point) => {
  const units = entities.filter(entity => entity.hp > 0 && isUnit(entity)).sort(byDepth).reverse();
  const buildings = entities.filter(entity => entity.hp > 0
    && isBuilding(entity)).sort(byDepth).reverse();
  const visible = [...units, ...buildings, ...entities.filter(isResource).sort(byDepth).reverse()];
  return visible.find(entity => containsEntity(entity, point, 0))
    ?? visible.find(entity => containsEntity(entity, point, HIT_PADDING)) ?? null;
};

const isBehind = (unit, building) => {
  const half = typeOf(building).size / 2;
  if (unit.x > building.x + half || unit.y > building.y + half) {
    return false;
  }
  return unit.x < building.x - half || unit.y < building.y - half;
};

export const drawDepth = (entity, buildings) => {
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
