import { isBuilding, isUnit, typeOf } from './entities.js';
import { containsPoint } from './map.js';

export const visionRadius = entity =>
  typeOf(entity)?.visionRadius ?? (isBuilding(entity) ? 10 : 8);

export const cellKey = (x, y) => `${Math.floor(x)},${Math.floor(y)}`;
export const pointVisible = (view, point) => !!view?.visible?.[cellKey(point.x, point.y)];

const footprintVisible = (view, entity) => {
  const half = (typeOf(entity)?.size ?? 0) / 2;
  for (let x = Math.floor(entity.x - half); x <= Math.floor(entity.x + half); x++) {
    for (let y = Math.floor(entity.y - half); y <= Math.floor(entity.y + half); y++) {
      if (view?.visible?.[cellKey(x, y)]) return true;
    }
  }
  return false;
};

export const canObserve = (view, entity, groupId) =>
  entity.groupId === groupId || footprintVisible(view, entity);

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

const rememberBuildings = (view, liveEntities, groupId) => {
  // Обновляем память только там, где сейчас есть обзор.
  for (const [id, building] of Object.entries(view.buildings)) {
    if (footprintVisible(view, building)) delete view.buildings[id];
  }
  for (const entity of liveEntities) {
    if (isBuilding(entity) && entity.groupId !== groupId && canObserve(view, entity, groupId)) {
      view.buildings[entity.id] = { ...entity };
    }
  }
};

export const updateVisibility = (map, entities, groups, previous = {}) => {
  const liveEntities = entities.filter(entity => entity.hp > 0);
  const result = {};

  for (const group of groups) {
    const old = previous[group.id];
    const visible = {};
    const observers = liveEntities.filter(entity =>
      entity.groupId === group.id && (isUnit(entity) || isBuilding(entity))
    );
    observers.forEach(entity => reveal(map, visible, entity));

    const view = {
      visible,
      explored: { ...old?.explored, ...visible },
      buildings: { ...old?.buildings }
    };
    rememberBuildings(view, liveEntities, group.id);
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

const fogStatus = (map, view, x, y) => {
  const key = cellKey(x, y);
  if (!containsPoint(map, cellCenter(x, y)) || view?.visible?.[key]) return null;
  return view?.explored?.[key] ? 'remembered' : 'unknown';
};

// Горизонтальные отрезки позволяют обойтись двумя SVG-элементами.
export const visibilityPaths = (map, view) => {
  const paths = { unknown: '', remembered: '' };
  const { minX, minY, maxX, maxY } = map.bounds;
  const rightEdge = Math.ceil(maxX);

  for (let y = Math.floor(minY); y < Math.ceil(maxY); y++) {
    let start = Math.floor(minX);
    let last = null;
    const flush = end => {
      if (!last) return;
      const width = end - start;
      paths[last] += `M${start} ${y}h${width}v1h-${width}Z`;
    };

    for (let x = start; x < rightEdge; x++) {
      const status = fogStatus(map, view, x, y);
      if (status !== last) {
        flush(x);
        start = x;
        last = status;
      }
    }
    flush(rightEdge);
  }
  return paths;
};
