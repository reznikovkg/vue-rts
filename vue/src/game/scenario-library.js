import { createGroup } from './groups.js';
import { validMapSize, TERRAIN_TYPES } from './map.js';
import { addObject, draftMap, instantiateObjects, newDraft, updateNation } from './editor.js';
import { isUnit } from './entities.js';
import { planAttacks } from './scenarios.js';
import { normalizeVictory } from './result.js';

export const SCENARIO_KEY = 'vue-rts-lab3-scenarios-v1';
export const cloneJson = value => JSON.parse(JSON.stringify(value));

export const validateScenario = data => {
  if (!data || !validMapSize(data.size) || !Array.isArray(data.groups) || data.groups.length < 2
    || data.groups.length > 12 || !Array.isArray(data.objects) || data.objects.length > 2000) {
    throw new Error('Некорректный сценарий');
  }
  let draft = {
    ...newDraft(data.size),
    groups: [],
    autoAttack: data.autoAttack === true,
    victory: normalizeVictory(data.victory)
  };
  const ids = new Set();
  for (const group of data.groups) {
    if (!/^group[1-9]\d*$/.test(group.id) || !Number.isSafeInteger(Number(group.id.slice(5)))
      || ids.has(group.id) || typeof group.name !== 'string' || !group.resources) {
      throw new Error('Некорректная нация');
    }
    ids.add(group.id);
    const base = createGroup(Number(group.id.slice(5)));
    draft.groups.push(base);
    draft = updateNation(draft, group.id, group.name, group.resources);
  }
  if (!data.terrain || typeof data.terrain !== 'object' || Array.isArray(data.terrain)) {
    throw new Error('Некорректная местность');
  }
  const { minX, maxX } = draftMap(draft).bounds;
  for (const [key, type] of Object.entries(data.terrain)) {
    const [x, y] = key.split(',').map(Number);
    if (key !== `${x},${y}` || !Number.isInteger(x) || !Number.isInteger(y) || x < minX
      || x >= maxX || y < minX || y >= maxX || !Object.values(TERRAIN_TYPES).includes(type)) {
      throw new Error('Некорректная клетка');
    }
    if (type !== TERRAIN_TYPES.LAND) {
      draft.terrain[key] = type;
    }
  }
  for (const object of data.objects) {
    if (!object || !Number.isFinite(object.x) || !Number.isFinite(object.y)) {
      throw new Error('Некорректная позиция');
    }
    draft = addObject(draft, object.kind, object.type, object.groupId, {
      x: object.x,
      y: object.y
    }, object.remaining);
  }
  return draft;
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
