import { stepToTarget, typeOf } from './entities.js';
import { distance } from './geometry.js';
import { PriorityQueue } from './priority-queue.js';
import { ringOffsets } from './grid-search.js';
import { canPlaceUnit, canUseUnitTerrain, isSegmentClear } from './placement.js';

const NEIGHBORS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const TERRAIN_SAMPLE_STEP = 0.25;
const MAX_SEARCH_RING = 20;
const REPATH_DELAY_SECONDS = 0.5;
const MAX_EXPANDED_CELLS = 6000;

const keyOf = ({ i, j }) => `${i},${j}`;
const cellOf = (grid, point) => ({
  i: Math.round(point.x - grid.origin.x),
  j: Math.round(point.y - grid.origin.y)
});

const pointOf = (grid, cell) => ({
  x: grid.origin.x + cell.i,
  y: grid.origin.y + cell.j
});

const createGrid = (map, entities, radius, from, origin) => ({
  map,
  radius,
  from,
  origin,
  unitType: typeOf(from),
  obstacles: entities.filter(entity => entity.id !== from.id),
  free: new Map()
});

const isFreeCell = (grid, cell) => {
  const key = keyOf(cell);
  if (!grid.free.has(key)) {
    grid.free.set(key, isFreePoint(grid, pointOf(grid, cell)));
  }
  return grid.free.get(key);
};

const isFreePoint = (grid, p) => canPlaceUnit(grid.map, grid.obstacles, grid.unitType, p);

const canWalkStraight = (grid, from, to) => {
  if (!isFreePoint(grid, to)) {
    return false;
  }
  const blocked = grid.obstacles.some(entity =>
    !isSegmentClear(from, to, grid.radius, entity, grid.unitType)
  );
  if (blocked) {
    return false;
  }
  const steps = Math.ceil(distance(from, to) / TERRAIN_SAMPLE_STEP);
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const point = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t
    };
    if (!canUseUnitTerrain(grid.map, grid.obstacles, grid.unitType, point)) {
      return false;
    }
  }
  return true;
};

const nearestFreeInRing = (grid, center, radius) => {
  let nearest = null;
  let bestDistance = Infinity;

  for (const offset of ringOffsets(radius)) {
    const distance = Math.hypot(offset.x, offset.y);
    if (distance >= bestDistance) {
      continue;
    }
    const cell = { i: center.i + offset.x, j: center.j + offset.y };
    if (isFreeCell(grid, cell)) {
      nearest = cell;
      bestDistance = distance;
    }
  }
  return nearest;
};

const nearestFreeCell = (grid, cell) => {
  if (isFreeCell(grid, cell)) {
    return cell;
  }
  for (let radius = 1; radius <= MAX_SEARCH_RING; radius++) {
    const nearest = nearestFreeInRing(grid, cell, radius);
    if (nearest) {
      return nearest;
    }
  }
  return cell;
};

const cellDistance = (a, b) => Math.hypot(a.i - b.i, a.j - b.j);

const isDiagonalClear = (grid, node, di, dj) => {
  if (!di || !dj) {
    return true;
  }
  return isFreeCell(grid, { i: node.i + di, j: node.j })
    && isFreeCell(grid, { i: node.i, j: node.j + dj });
};

const canEnterCell = (grid, node, next, di, dj) => {
  if (!isFreeCell(grid, next) || !isDiagonalClear(grid, node, di, dj)) {
    return false;
  }
  return node.parent !== null || canWalkStraight(grid, grid.from, pointOf(grid, next));
};

const expandNeighbors = (search, node) => {
  const { grid, goal, visited, bestCost, frontier } = search;
  for (const [di, dj] of NEIGHBORS) {
    const next = { i: node.i + di, j: node.j + dj };
    const key = keyOf(next);
    const cost = node.cost + Math.hypot(di, dj);
    if (visited.has(key) || cost >= (bestCost.get(key) ?? Infinity)) {
      continue;
    }
    if (!canEnterCell(grid, node, next, di, dj)) {
      continue;
    }

    bestCost.set(key, cost);
    frontier.push({ ...next, cost, estimate: cellDistance(next, goal), parent: node });
  }
};

const reachedGoal = (grid, node, goal, reached) => {
  if (reached) {
    return reached(node.parent ? pointOf(grid, node) : grid.from);
  }
  return node.i === goal.i && node.j === goal.j;
};

const reconstructPath = lastNode => {
  const cells = [];
  for (let node = lastNode; node; node = node.parent) {
    cells.push(node);
  }
  return cells.reverse();
};

const searchCells = (grid, start, goal, reached) => {
  const frontier = new PriorityQueue(node => node.cost + node.estimate);
  const visited = new Set();
  const search = { grid, goal, frontier, visited, bestCost: new Map() };
  let closest = { ...start, cost: 0, estimate: cellDistance(start, goal), parent: null };
  frontier.push(closest);

  while (frontier.size && visited.size < MAX_EXPANDED_CELLS) {
    const node = frontier.pop();
    const key = keyOf(node);
    if (visited.has(key)) {
      continue;
    }
    visited.add(key);

    if (reachedGoal(grid, node, goal, reached)) {
      return reconstructPath(node);
    }
    if (node.estimate < closest.estimate) {
      closest = node;
    }
    expandNeighbors(search, node);
  }

  return reconstructPath(closest);
};

const smoothPath = (grid, points) => {
  const result = [];
  let i = 0;
  while (i < points.length - 1) {
    let far = i + 1;
    if (!canWalkStraight(grid, points[i], points[far])) {
      break;
    }
    while (far + 1 < points.length && canWalkStraight(grid, points[i], points[far + 1])) {
      far++;
    }
    result.push(points[far]);
    i = far;
  }
  return result;
};

export const findPath = (map, entities, from, to, radius, reached) => {
  const grid = createGrid(map, entities, radius, from, to);
  if (canWalkStraight(grid, from, to)) {
    return [to];
  }
  const target = cellOf(grid, to);
  const goal = reached ? target : nearestFreeCell(grid, target);
  const cells = searchCells(grid, cellOf(grid, from), goal, reached);
  const points = cells.slice(1).map(cell => pointOf(grid, cell));
  return smoothPath(grid, [from, ...points]);
};

export const routeUnit = (map, entities, unit, to, groupIds = [], reached) => {
  const group = new Set(groupIds);
  const obstacles = entities.filter(entity => !group.has(entity.id) || entity.id === unit.id);
  const path = findPath(map, obstacles, unit, to, typeOf(unit).size / 2, reached);
  unit.target = path[0] ?? null;
  unit.path = path.slice(1);
  unit.routeGoal = { x: to.x, y: to.y };
  unit.repathDelay = path.length ? 0 : REPATH_DELAY_SECONDS;
};

const rerouteAroundObstacle = (map, entities, unit) => {
  if (unit.repathDelay > 0) {
    return;
  }

  unit.repathDelay = REPATH_DELAY_SECONDS;
  const destination = unit.path.at(-1) ?? unit.target;
  const obstacles = entities.filter(entity => entity.hp > 0);
  const path = findPath(map, obstacles, unit, destination, typeOf(unit).size / 2);
  const lastPoint = path.at(-1);

  if (lastPoint && distance(lastPoint, destination) < 1e-9) {
    unit.target = path[0];
    unit.path = path.slice(1);
  }
};

const canAdvance = (map, entities, unit, next) => {
  const type = typeOf(unit);
  const clear = entities.every(entity =>
    entity.id === unit.id || entity.hp <= 0 ||
    isSegmentClear(unit, next, type.size / 2, entity, type)
  );
  return clear && canUseUnitTerrain(map, entities, type, next);
};

export const advanceUnit = (map, entities, unit, dt) => {
  unit.repathDelay = Math.max(0, unit.repathDelay - dt);
  let remaining = dt;

  while (unit.target && remaining > 0) {
    const next = stepToTarget(unit, remaining);
    if (!canAdvance(map, entities, unit, next)) {
      rerouteAroundObstacle(map, entities, unit);
      return 0;
    }

    const travelTime = distance(unit, unit.target) / typeOf(unit).speed;
    Object.assign(unit, next);
    remaining = Math.max(0, remaining - travelTime);
  }

  return remaining;
};
