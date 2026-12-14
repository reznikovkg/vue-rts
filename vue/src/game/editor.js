import { createEmptySquareMap, containsPoint, TERRAIN_TYPES } from './map.js';
import { createGroup, createGroups } from './groups.js';
import { DEFAULT_VICTORY } from './result.js';
import {
  BUILDING_TYPES,
  UNIT_TYPES,
  RESOURCE_NODES,
  createBuilding,
  createUnit,
  createResource,
} from './entities.js';
import { canPlaceBuilding, canPlaceUnit, shipyardDirection, snapToGrid } from './placement.js';

export const newDraft = (size = 40) => ({
  size,
  terrain: {},
  groups: createGroups(2),
  objects: [],
  victory: { ...DEFAULT_VICTORY }
});
export const draftMap = draft => createEmptySquareMap(draft.size, draft.terrain);
const previewEntity = (object, id) => ({ ...object, id, hp: 1 });
export const editorEntities = draft => draft.objects.map(previewEntity);

export const addNation = draft => {
  if (draft.groups.length >= 12) {
    throw new Error('Максимум 12 наций');
  }
  const index = Math.max(0, ...draft.groups.map(g => Number(g.id.replace('group', '')))) + 1;
  return {
    ...draft,
    groups: [...draft.groups, createGroup(index)]
  };
};

export const updateNation = (draft, id, name, resources) => {
  if (!name.trim() || name.length > 60
    || !['wood', 'stone', 'ore', 'gold'].every(key => Number.isSafeInteger(resources[key])
    && resources[key] >= 0)) {
    throw new Error('Введите название и целые неотрицательные ресурсы');
  }
  return {
    ...draft,
    groups: draft.groups.map(g => g.id === id ? {
      ...g,
      name: name.trim(),
      resources: { ...resources }
    } : g)
  };
};

export const removeNation = (draft, id) => {
  if (draft.groups.length <= 2) {
    throw new Error('Нужно не менее двух наций');
  }
  return {
    ...draft,
    groups: draft.groups.filter(g => g.id !== id),
    objects: draft.objects.filter(o => o.groupId !== id)
  };
};

const canPlaceObject = (map, entities, kind, type, position, remaining) => {
  switch (kind) {
    case 'resource':
      return RESOURCE_NODES[type] &&
        Number.isSafeInteger(remaining) &&
        remaining > 0 &&
        canPlaceUnit(map, entities, RESOURCE_NODES[type], position);
    case 'building':
      return BUILDING_TYPES[type] && canPlaceBuilding(map, entities, type, position);
    case 'unit':
      return UNIT_TYPES[type] && canPlaceUnit(map, entities, UNIT_TYPES[type], position);
    default:
      return false;
  }
};

export const addObject = (draft, kind, type, groupId, point, remaining = 40) => {
  const map = draftMap(draft);
  const entities = editorEntities(draft);
  if (kind !== 'resource' && !draft.groups.some(group => group.id === groupId)) {
    throw new Error('Выберите клан');
  }
  const position = kind === 'building' && BUILDING_TYPES[type] ? snapToGrid(type, point) : point;
  const valid = canPlaceObject(map, entities, kind, type, position, remaining);
  if (!valid) {
    throw new Error('Место занято или не подходит по местности');
  }
  const object = {
    kind,
    type,
    groupId: kind === 'resource' ? null : groupId,
    x: position.x,
    y: position.y
  };
  if (kind === 'resource') {
    object.remaining = remaining;
  }
  if (type === 'shipyard') {
    object.direction = shipyardDirection(map, position);
  }
  return {
    ...draft,
    objects: [...draft.objects, object]
  };
};

export const paintTerrain = (draft, point, terrain) => {
  const map = draftMap(draft);
  if (!containsPoint(map, point) || !Object.values(TERRAIN_TYPES).includes(terrain)) {
    throw new Error('Недопустимая клетка');
  }
  const key = `${Math.floor(point.x)},${Math.floor(point.y)}`;
  const next = {
    ...draft,
    terrain: {
      ...draft.terrain
    }
  };
  if (terrain === TERRAIN_TYPES.LAND) {
    delete next.terrain[key];
  } else {
    next.terrain[key] = terrain;
  }
  // Не меняем местность так, чтобы уже поставленный объект оказался на неверном типе клетки.
  const newMap = draftMap(next);
  const entities = editorEntities(next);
  const valid = entities.every((entity, i) => {
    const others = entities.filter((_, j) => j !== i);
    if (entity.kind === 'resource') {
      return canPlaceUnit(newMap, others, RESOURCE_NODES[entity.type], entity);
    }
    if (entity.kind === 'unit') {
      return canPlaceUnit(newMap, others, UNIT_TYPES[entity.type], entity);
    }
    return canPlaceBuilding(newMap, others, entity.type, entity);
  });
  if (!valid) {
    throw new Error('Сначала удалите объект, стоящий на этой местности');
  }
  return next;
};
export const removeObject = (draft, index) => ({
  ...draft,
  objects: draft.objects.filter((_, i) => i !== index)
});
const instantiateObject = object => {
  const { kind, type, x, y, groupId, direction, remaining } = object;
  if (kind === 'resource') return createResource(type, x, y, remaining);
  if (kind === 'building') return createBuilding(type, x, y, groupId, direction);
  return createUnit(type, x, y, groupId);
};

export const instantiateObjects = draft => draft.objects.map(instantiateObject);
