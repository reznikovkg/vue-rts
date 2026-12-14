import { cloneJson } from './scenario-library.js';
import { getNextEntityId, typeOf, isUnit, isResource } from './entities.js';
import { validMapSize } from './map.js';
import { normalizeVictory } from './result.js';
import { ORDER_TYPES } from './events.js';

export const SAVE_SLOTS = [1, 2, 3];
const VERSION = 1;
const VALID_PHASES = ['ready', 'running', 'paused', 'finished'];
const isPositiveId = id => Number.isSafeInteger(id) && id > 0;

const slotKey = slot => {
  if (!SAVE_SLOTS.includes(slot)) throw new Error('Недопустимый слот');
  return `vue-rts-lab3-game-v1-slot-${slot}`;
};

export const createSnapshot = state => {
  const data = cloneJson(state);
  delete data.viewport;
  return {
    version: VERSION,
    savedAt: new Date().toISOString(),
    nextEntityId: getNextEntityId(),
    state: data
  };
};

const validateStateStructure = state => {
  if (
    !state.map?.bounds ||
    !Array.isArray(state.map.outline) ||
    !state.map.terrain ||
    !Array.isArray(state.entities) ||
    !Array.isArray(state.groups) ||
    !Array.isArray(state.events)
  ) {
    throw new Error('Поврежденное сохранение');
  }

  const { minX, minY, maxX, maxY } = state.map.bounds;
  const width = maxX - minX;
  const height = maxY - minY;
  if (
    ![minX, minY, maxX, maxY].every(Number.isInteger) ||
    width !== height ||
    !validMapSize(width)
  ) {
    throw new Error('Некорректный размер карты');
  }

  if (
    !VALID_PHASES.includes(state.phase) ||
    !Number.isFinite(state.elapsedSeconds) ||
    state.elapsedSeconds < 0 ||
    !isPositiveId(state.nextEventId)
  ) {
    throw new Error('Некорректное состояние игры');
  }
};

const validateGroups = state => {
  const groupIds = new Set(state.groups.map(group => group.id));
  if (groupIds.size !== state.groups.length || !groupIds.has(state.buildGroupId)) {
    throw new Error('Некорректные нации');
  }
  return groupIds;
};

const validateEntities = (entities, groupIds) => {
  const ids = new Set();
  const units = new Set();
  let maxEntityId = 0;

  for (const entity of entities) {
    if (
      !isPositiveId(entity.id) ||
      ids.has(entity.id) ||
      !typeOf(entity) ||
      ![entity.x, entity.y, entity.hp].every(Number.isFinite) ||
      entity.hp <= 0 ||
      (!isResource(entity) && !groupIds.has(entity.groupId))
    ) {
      throw new Error('Некорректный объект');
    }
    ids.add(entity.id);
    maxEntityId = Math.max(maxEntityId, entity.id);
    if (isUnit(entity)) units.add(entity.id);
  }
  return { ids, units, maxEntityId };
};

const validateEvents = (events, units) => {
  const eventIds = new Set();
  let maxEventId = 0;

  for (const event of events) {
    if (
      !isPositiveId(event.id) ||
      eventIds.has(event.id) ||
      !units.has(event.unitId) ||
      !Object.values(ORDER_TYPES).includes(event.type)
    ) {
      throw new Error('Некорректная очередь событий');
    }
    eventIds.add(event.id);
    maxEventId = Math.max(maxEventId, event.id);
  }

  if (events.some(event => event.nextId != null && !eventIds.has(event.nextId))) {
    throw new Error('Нарушена связь событий');
  }
  return maxEventId;
};

const validateCamera = state => {
  if (
    !Array.isArray(state.selectedIds) ||
    !state.camera ||
    ![state.camera.x, state.camera.y, state.camera.zoom].every(Number.isFinite) ||
    state.camera.zoom <= 0
  ) {
    throw new Error('Некорректная камера или выделение');
  }
};

export const validateSnapshot = snapshot => {
  if (
    !snapshot ||
    snapshot.version !== VERSION ||
    !snapshot.state ||
    !isPositiveId(snapshot.nextEntityId)
  ) {
    throw new Error('Неподдерживаемое сохранение');
  }

  const state = cloneJson(snapshot.state);
  validateStateStructure(state);
  state.victory = normalizeVictory(state.victory);

  const groupIds = validateGroups(state);
  const { ids, units, maxEntityId } = validateEntities(state.entities, groupIds);
  const maxEventId = validateEvents(state.events, units);
  validateCamera(state);

  state.selectedIds = state.selectedIds.filter(id => ids.has(id));
  state.nextEventId = Math.max(state.nextEventId, maxEventId + 1);
  // Игрок самостоятельно продолжает загруженную партию.
  if (state.phase === 'running') state.phase = 'paused';
  delete state.viewport;

  return { state, nextEntityId: Math.max(snapshot.nextEntityId, maxEntityId + 1) };
};

export const saveGame = (storage, slot, state) => {
  const snapshot = createSnapshot(state);
  validateSnapshot(snapshot);
  storage.setItem(slotKey(slot), JSON.stringify(snapshot));
  return snapshot.savedAt;
};

export const loadGame = (storage, slot) => {
  const raw = storage.getItem(slotKey(slot));
  if (!raw) throw new Error('Слот пуст');
  return JSON.parse(raw);
};

export const removeGame = (storage, slot) => storage.removeItem(slotKey(slot));

export const listSaves = storage => SAVE_SLOTS.map(slot => {
  try {
    const raw = storage.getItem(slotKey(slot));
    if (!raw) return { slot, label: 'Пусто', occupied: false };
    const snapshot = JSON.parse(raw);
    return {
      slot,
      label: new Date(snapshot.savedAt).toLocaleString('ru-RU'),
      occupied: true
    };
  } catch {
    return { slot, label: 'Повреждено', occupied: true };
  }
});
