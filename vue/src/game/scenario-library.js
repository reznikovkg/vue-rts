import { createGroup } from './groups.js';
import { validMapSize, TERRAIN_TYPES } from './map.js';
import {
  MAX_NATIONS,
  MIN_NATIONS,
  addObject,
  draftMap,
  instantiateObjects,
  newDraft,
  updateNation
} from './editor.js';
import { isUnit } from './entities.js';
import { planAttacks } from './scenarios.js';
import { normalizeVictory } from './result.js';

export const SCENARIO_KEY = 'vue-rts-lab3-scenarios-v1';
export const cloneJson = value => JSON.parse(JSON.stringify(value));

const MAX_SCENARIO_OBJECTS = 2000;
const TERRAIN_VALUES = new Set(Object.values(TERRAIN_TYPES));

const validateStructure = data => {
  const nations = data?.groups;
  const objects = data?.objects;
  const validNations = Array.isArray(nations) &&
    nations.length >= MIN_NATIONS && nations.length <= MAX_NATIONS;
  const validObjects = Array.isArray(objects) && objects.length <= MAX_SCENARIO_OBJECTS;

  if (!validMapSize(data?.size) || !validNations || !validObjects) {
    throw new Error('Некорректный сценарий');
  }
};

const restoreNations = (draft, groups) => {
  const ids = new Set();
  for (const group of groups) {
    const id = group?.id;
    const validId = typeof id === 'string' && /^group[1-9]\d*$/.test(id) &&
      Number.isSafeInteger(Number(id.slice(5))) && !ids.has(id);
    if (!validId || typeof group.name !== 'string' || !group.resources) {
      throw new Error('Некорректная нация');
    }

    ids.add(id);
    draft.groups.push(createGroup(Number(id.slice(5))));
    draft = updateNation(draft, id, group.name, group.resources);
  }
  return draft;
};

const restoreTerrain = (draft, terrain) => {
  if (!terrain || typeof terrain !== 'object' || Array.isArray(terrain)) {
    throw new Error('Некорректная местность');
  }

  const { minX, maxX, minY, maxY } = draftMap(draft).bounds;
  for (const [key, type] of Object.entries(terrain)) {
    const [x, y] = key.split(',').map(Number);
    const validKey = key === `${x},${y}` && Number.isInteger(x) && Number.isInteger(y);
    const insideMap = x >= minX && x < maxX && y >= minY && y < maxY;
    if (!validKey || !insideMap || !TERRAIN_VALUES.has(type)) {
      throw new Error('Некорректная клетка');
    }
    if (type !== TERRAIN_TYPES.LAND) {
      draft.terrain[key] = type;
    }
  }
};

const restoreObject = (draft, object) => {
  if (!Number.isFinite(object?.x) || !Number.isFinite(object?.y)) {
    throw new Error('Некорректная позиция');
  }
  const { kind, type, groupId, x, y, remaining } = object;
  return addObject(draft, kind, type, groupId, { x, y }, remaining);
};

export const validateScenario = data => {
  validateStructure(data);
  const draft = restoreNations({
    ...newDraft(data.size),
    groups: [],
    autoAttack: data.autoAttack === true,
    victory: normalizeVictory(data.victory)
  }, data.groups);

  restoreTerrain(draft, data.terrain);
  return data.objects.reduce(restoreObject, draft);
};

export const createScenarioBattle = data => {
  const scenario = validateScenario(data);
  const map = draftMap(scenario);
  const entities = instantiateObjects(scenario);
  const orders = scenario.autoAttack ? planAttacks([], 1, entities.filter(isUnit), entities) : {
    events: [],
    nextEventId: 1
  };
  return {
    scenario,
    map,
    entities,
    groups: cloneJson(scenario.groups),
    victory: scenario.victory,
    ...orders
  };
};

export const readScenarios = storage => {
  const raw = storage.getItem(SCENARIO_KEY);
  const list = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(list)) {
    throw new Error('Поврежден список сценариев');
  }
  return list;
};

export const saveScenario = (storage, name, draft) => {
  name = name.trim();
  if (!name || name.length > 80) {
    throw new Error('Укажите имя сценария (до 80 символов)');
  }
  const scenario = validateScenario(draft);
  const list = readScenarios(storage).filter(row => row.name !== name);
  list.push({ name, scenario });
  storage.setItem(SCENARIO_KEY, JSON.stringify(list));
  return list;
};

export const deleteScenario = (storage, name) => {
  const list = readScenarios(storage).filter(row => row.name !== name);
  storage.setItem(SCENARIO_KEY, JSON.stringify(list));
  return list;
};
