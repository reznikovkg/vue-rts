import { focusOnGroup, panCamera, worldToScreen, zoomCamera } from '../../game/camera.js';
import { listSaves, loadGame, removeGame, saveGame } from '../../game/game-saves.js';
import { isUnit } from '../../game/entities.js';
import { createGroup, nextGroupNumber } from '../../game/groups.js';
import { validMapSize } from '../../game/map.js';
import { createBase, DEFAULT_GROUP_COUNT, planAttacks } from '../../game/scenarios.js';
import { insideRect, toggleId, toRect } from '../../game/selection.js';
import { canObserve } from '../../game/visibility.js';
import { constructionActions } from './construction-actions.js';
import { MUTATIONS, PHASES } from './constants.js';
import { observed } from './helpers.js';
import { orderActions } from './order-actions.js';

const cameraActions = {
  focusBase: ({ commit, state }) => {
    commit(MUTATIONS.SET_CAMERA, focusOnGroup(state.entities, state.buildGroupId));
  },

  setViewport: ({ commit }, viewport) => commit(MUTATIONS.SET_VIEWPORT, viewport),

  panCamera: ({ commit, state }, delta) => {
    const { camera, viewport, map } = state;
    commit(MUTATIONS.SET_CAMERA, panCamera(camera, viewport, delta, map.bounds));
  },

  zoomCamera: ({ commit, state }, zoom) => {
    const { camera, viewport, map } = state;
    commit(MUTATIONS.SET_CAMERA, zoomCamera(camera, viewport, zoom, map.bounds));
  },

  centerCamera: ({ commit, state }, point) => {
    const { camera, viewport, map } = state;
    const screen = worldToScreen(camera, viewport, point);
    const delta = {
      dx: screen.x - viewport.width / 2,
      dy: screen.y - viewport.height / 2
    };
    commit(MUTATIONS.SET_CAMERA, panCamera(camera, viewport, delta, map.bounds));
  }
};

const selectionActions = {
  select: ({ commit, state }, id) => {
    const exists = state.entities.some(entity => entity.id === id);
    commit(MUTATIONS.SET_SELECTED, id !== null && exists ? [id] : []);
  },

  toggleSelected: ({ commit, state }, id) => {
    if (state.entities.some(entity => entity.id === id)) {
      commit(MUTATIONS.SET_SELECTED, toggleId(state.selectedIds, id));
    }
  },

  selectArea: ({ commit, state }, { from, to, add, visibleOnly = false }) => {
    const rect = toRect(from, to);
    const view = observed(state);
    const ids = state.entities
      .filter(isUnit)
      .filter(unit => !visibleOnly || canObserve(view, unit, state.buildGroupId))
      .filter(unit => insideRect(rect, worldToScreen(state.camera, state.viewport, unit)))
      .map(unit => unit.id);

    const selection = add ? [...new Set([...state.selectedIds, ...ids])] : ids;
    commit(MUTATIONS.SET_SELECTED, selection);
  }
};

const addGroup = ({ commit, state }) => {
  if (state.phase === PHASES.FINISHED) {
    return;
  }

  const index = nextGroupNumber(state.groups);
  const group = createGroup(index);
  const base = createBase(state.map, state.entities, group, index);
  if (!base.length) {
    return;
  }

  const existingUnits = state.entities.filter(isUnit);
  commit(MUTATIONS.ADD_GROUP, group);
  base.forEach(entity => commit(MUTATIONS.ADD_ENTITY, entity));

  const newOrders = planAttacks(
    state.events, state.nextEventId, base.filter(isUnit), state.entities, true, state.relations
  );
  const allOrders = planAttacks(
    newOrders.events, newOrders.nextEventId, existingUnits, base, true, state.relations
  );
  commit(MUTATIONS.SET_ORDERS, allOrders);
  commit(MUTATIONS.SET_BUILD_GROUP, group.id);
};

const saveActions = {
  listSaves: () => listSaves(globalThis.localStorage),
  saveGame: ({ state }, slot) => saveGame(globalThis.localStorage, slot, state),
  removeGame: (_, slot) => removeGame(globalThis.localStorage, slot),

  loadGame: ({ commit }, slot) => {
    const snapshot = loadGame(globalThis.localStorage, slot);
    commit(MUTATIONS.RESTORE_GAME, snapshot);
  }
};

export const actions = {
  ...saveActions,
  ...cameraActions,
  ...selectionActions,
  ...constructionActions,
  ...orderActions,
  addGroup,

  setBuildGroup: ({ commit, state }, groupId) => {
    if (state.groups.some(group => group.id === groupId)) {
      commit(MUTATIONS.SET_BUILD_GROUP, groupId);
    }
  },

  changeRelation: ({ commit, state }, { recipient, relation }) => {
    commit(MUTATIONS.CHANGE_RELATION, { requester: state.buildGroupId, recipient, relation });
  },

  exchangeResources: ({ commit }, options) => commit(MUTATIONS.EXCHANGE_RESOURCES, options),

  selfDestruct: ({ commit, state }, id) => {
    const unitExists = state.entities.some(entity => entity.id === id && isUnit(entity));
    if (state.phase !== PHASES.FINISHED && unitExists) {
      commit(MUTATIONS.REMOVE_ENTITY, id);
    }
  },

  setVictory: ({ commit }, settings) => commit(MUTATIONS.SET_VICTORY, settings),

  loadScenario: ({ commit }, draft) => commit(MUTATIONS.LOAD_SCENARIO, draft),

  resizeMap: ({ commit }, size) => {
    if (validMapSize(size)) {
      commit(MUTATIONS.SET_MAP_SIZE, size);
      commit(MUTATIONS.NEW_GAME, DEFAULT_GROUP_COUNT);
    }
  },

  newGame: ({ commit, state }, groupCount = state.groups.length || DEFAULT_GROUP_COUNT) => {
    commit(MUTATIONS.NEW_GAME, groupCount);
  },

  start: ({ commit, state }) => {
    if ([PHASES.READY, PHASES.PAUSED].includes(state.phase)) {
      commit(MUTATIONS.SET_PHASE, PHASES.RUNNING);
    }
  },

  pause: ({ commit, state }) => {
    if (state.phase === PHASES.RUNNING) {
      commit(MUTATIONS.SET_PHASE, PHASES.PAUSED);
    }
  },

  togglePause: ({ dispatch, state }) => dispatch(state.phase === PHASES.RUNNING ? 'pause' : 'start'),

  tick: ({ commit }, dt) => commit(MUTATIONS.TICK, dt)
};
