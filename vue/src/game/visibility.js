import { isBuilding, isUnit, typeOf } from './entities.js';
import { containsPoint } from './map.js';

export const visionRadius = entity =>
  typeOf(entity)?.visionRadius ?? (isBuilding(entity) ? 10 : 8);

export const cellKey = (x, y) => `${Math.floor(x)},${Math.floor(y)}`;
export const pointVisible = (view, point) => !!view?.visible?.[cellKey(point.x, point.y)];

export const canObserve = (view, entity, groupId) =>
  entity.groupId === groupId || pointVisible(view, entity);

const cellCenter = (x, y) => ({ x: x + 0.5, y: y + 0.5 });

const reveal = (map, visible, entity) => {
  const radius = visionRadius(entity);
  for (let x = Math.floor(entity.x - radius); x <= Math.floor(entity.x + radius); x++) {
    for (let y = Math.floor(entity.y - radius); y <= Math.floor(entity.y + radius); y++) {
      const center = cellCenter(x, y);
      const distance = Math.hypot(center.x - entity.x, center.y - entity.y);
      if (distance <= radius && containsPoint(map, center)) {
        visible[cellKey(x, y)] = true;
      }
    }
  }
};

const rememberBuildings = (view, buildings, groupId) => {
  for (const [id, building] of Object.entries(view.buildings)) {
    if (pointVisible(view, building)) {
      delete view.buildings[id];
    }
  }
  for (const entity of buildings) {
    if (entity.groupId !== groupId && canObserve(view, entity, groupId)) {
      view.buildings[entity.id] = { ...entity };
    }
  }
};

const collectObservers = entities => {
  const byGroup = new Map();
  for (const entity of entities) {
    if (!isUnit(entity) && !isBuilding(entity)) {
      continue;
    }
    if (!byGroup.has(entity.groupId)) {
      byGroup.set(entity.groupId, []);
    }
    byGroup.get(entity.groupId).push(entity);
  }
  return byGroup;
};

const createNationView = (map, observers, previous) => {
  const visible = {};
  observers.forEach(entity => reveal(map, visible, entity));
  const explored = previous?.explored ?? {};
  const newlyExplored = Object.keys(visible).some(key => !explored[key]);
  return {
    visible,
    explored: newlyExplored ? { ...explored, ...visible } : explored,
    buildings: { ...previous?.buildings }
  };
};

export const updateVisibility = (map, entities, groups, previous = {}) => {
  const liveEntities = entities.filter(entity => entity.hp > 0);
  const buildings = liveEntities.filter(isBuilding);
  const observers = collectObservers(liveEntities);
  const result = {};

  for (const group of groups) {
    const view = createNationView(map, observers.get(group.id) ?? [], previous[group.id]);
    rememberBuildings(view, buildings, group.id);
    result[group.id] = view;
  }
  return result;
};

export const rememberedBuildings = (view, entities, groupId) => {
  const visibleIds = new Set(
    entities.filter(entity => canObserve(view, entity, groupId)).map(entity => entity.id)
  );
  return Object.values(view?.buildings ?? {}).filter(entity => !visibleIds.has(entity.id));
};

const rowsByMap = new WeakMap();

const fogRows = map => {
  if (rowsByMap.has(map)) {
    return rowsByMap.get(map);
  }
  const { minX, minY, maxX, maxY } = map.bounds;
  const rows = [];
  for (let y = Math.floor(minY); y < maxY; y++) {
    const keys = [];
    for (let x = Math.floor(minX); x < maxX; x++) {
      keys.push(containsPoint(map, cellCenter(x, y)) ? cellKey(x, y) : null);
    }
    rows.push({ y, keys, left: Math.floor(minX) });
  }
  rowsByMap.set(map, rows);
  return rows;
};

const fogStatus = (view, key) => {
  if (!key || view?.visible?.[key]) {
    return null;
  }
  return view?.explored?.[key] ? 'remembered' : 'unknown';
};

const appendFogRow = (paths, view, { y, keys, left }) => {
  let start = 0;
  let last = null;
  for (let i = 0; i <= keys.length; i++) {
    const status = fogStatus(view, keys[i]);
    if (status === last) {
      continue;
    }
    if (last) {
      const width = i - start;
      paths[last] += `M${start + left} ${y}h${width}v1h-${width}Z`;
    }
    start = i;
    last = status;
  }
};

export const visibilityPaths = (map, view) => {
  const paths = { unknown: '', remembered: '' };
  for (const row of fogRows(map)) {
    appendFogRow(paths, view, row);
  }
  return paths;
};
