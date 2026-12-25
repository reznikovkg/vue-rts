import { isBuilding, isResource, isUnit, UNIT_TYPES } from './entities.js';
import { canUseUnitTerrain, isClearOfEntity } from './placement.js';
import { distance } from './geometry.js';
import { ringOffsets } from './grid-search.js';

const CLICK_SIZE = 4;

const SPACING = 2;

export const toRect = (a, b) => ({
  minX: Math.min(a.x, b.x),
  maxX: Math.max(a.x, b.x),
  minY: Math.min(a.y, b.y),
  maxY: Math.max(a.y, b.y)
});

export const isClick = rect => rect.maxX - rect.minX < CLICK_SIZE
  && rect.maxY - rect.minY < CLICK_SIZE;
export const insideRect = (rect, p) => p.x >= rect.minX && p.x <= rect.maxX && p.y >= rect.minY
  && p.y <= rect.maxY;

export const toggleId = (ids, id) => ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id];

const restPoint = unit => unit.path[unit.path.length - 1] ?? unit.target ?? unit;

const isFreeOfUnits = (units, point, radius) => units.every(unit => {
  const rest = restPoint(unit);
  const minimumGap = radius + UNIT_TYPES[unit.type].size / 2;
  return distance(unit, point) >= minimumGap && distance(rest, point) >= minimumGap;
});

const formationRing = (target, spacing, radius) =>
  Array.from(ringOffsets(radius), offset => ({
    x: target.x + offset.x * spacing,
    y: target.y + offset.y * spacing,
  }));

export const formationSlots = (
  map, entities, target, count, radius, groupIds = [], terrain, ship = false
) => {
  const slots = [];
  const unitType = { size: radius * 2, terrain, ship };
  const spacing = Math.max(SPACING, radius * 4);
  const selectedIds = new Set(groupIds);
  const buildings = entities.filter(entity => isBuilding(entity) || isResource(entity));
  const otherUnits = entities.filter(entity => isUnit(entity) && !selectedIds.has(entity.id));
  const distanceToTarget = point => Math.hypot(point.x - target.x, point.y - target.y);

  const isAvailable = point =>
    canUseUnitTerrain(map, entities, unitType, point)
    && buildings.every(building => isClearOfEntity(point, radius, building, unitType))
    && isFreeOfUnits(otherUnits, point, radius);

  for (let ring = 0; slots.length < count && ring <= count; ring++) {
    const available = formationRing(target, spacing, ring)
      .filter(isAvailable)
      .sort((a, b) => distanceToTarget(a) - distanceToTarget(b));
    slots.push(...available);
  }
  return slots.slice(0, count);
};

const MAX_SWAP_PASSES = 50;
const centerOf = points => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length
});

const spreadOf = (points, center) =>
  Math.max(...points.map(point => distance(point, center)));

const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
const crosses = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0
  && side(c, d, a) * side(c, d, b) < 0;

const swapPass = (points, shouldSwap) => {
  let improved = false;
  for (let i = 0; i < points.length; i++) {
    if (!points[i]) {
      continue;
    }
    for (let j = i + 1; j < points.length; j++) {
      if (!points[j] || !shouldSwap(i, j)) {
        continue;
      }
      [points[i], points[j]] = [points[j], points[i]];
      improved = true;
    }
  }
  return improved;
};

const improveAssignment = (points, shouldSwap) => {
  for (let pass = 0; pass < MAX_SWAP_PASSES; pass++) {
    if (!swapPass(points, shouldSwap)) {
      break;
    }
  }
};

const preferredPositions = (units, slots, target) => {
  const center = centerOf(units);
  const unitSpread = spreadOf(units, center);
  const slotSpread = slots.length ? spreadOf(slots, target) : 0;
  const scale = unitSpread > 0 ? Math.min(1, slotSpread / unitSpread) : 0;
  return units.map(unit => ({
    x: target.x + (unit.x - center.x) * scale,
    y: target.y + (unit.y - center.y) * scale
  }));
};

const assignNearest = (slots, count, cost) => {
  const points = Array(count).fill(null);
  const available = Array.from({ length: count }, (_, index) => index);
  for (const slot of slots) {
    const closest = available.reduce((best, index) =>
      cost(index, slot) < cost(best, slot) ? index : best
    );
    available.splice(available.indexOf(closest), 1);
    points[closest] = slot;
  }
  return points;
};

export const assignSlots = (units, slots, target) => {
  const preferred = preferredPositions(units, slots, target);
  const cost = (index, point) =>
    (preferred[index].x - point.x) ** 2 + (preferred[index].y - point.y) ** 2;
  const points = assignNearest(slots, units.length, cost);

  const reducesCost = (first, second) => {
    const before = cost(first, points[first]) + cost(second, points[second]);
    const after = cost(first, points[second]) + cost(second, points[first]);
    return after < before - 1e-9;
  };
  const pathsCross = (first, second) =>
    crosses(units[first], points[first], units[second], points[second]);

  improveAssignment(points, reducesCost);
  improveAssignment(points, pathsCross);
  return units.map((unit, index) => ({ unit, point: points[index] }));
};
