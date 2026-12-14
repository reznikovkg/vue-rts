import { panCamera, screenToWorld, worldToScreen, zoomCamera } from '../../game/camera.js';
import { containsPoint, validMapSize } from '../../game/map.js';
import {
  BUILDING_TYPES,
  canAttack,
  createBuilding,
  createUnit,
  isBuilding,
  isBuilt,
  isResource,
  isUnit,
  isWorker,
  typeOf,
} from '../../game/entities.js';
import { ORDER_TYPES } from '../../game/events.js';
import { canDeliverTo } from '../../game/gathering.js';
import { createGroup } from '../../game/groups.js';
import { BUILDING_COSTS, UNIT_COSTS, canAfford, costDelta } from '../../game/economy.js';
import { canObserve } from '../../game/visibility.js';
import { createBase, DEFAULT_GROUP_COUNT, planAttacks } from '../../game/scenarios.js';
import { shipyardDirection, snapToGrid } from '../../game/placement.js';
import { assignSlots, formationSlots, insideRect, toggleId, toRect } from '../../game/selection.js';
import { findSpawnPoint } from '../../game/spawn.js';
import { PHASES, MUTATIONS } from './constants.js';
import { observed } from './helpers.js';

export const actions = {
  changeRelation: ({ commit, state }, { recipient, relation }) => {
    commit(MUTATIONS.CHANGE_RELATION, {
      requester: state.buildGroupId,
      recipient,
      relation
    });
  },
  setViewport: ({ commit }, viewport) => {
    commit(MUTATIONS.SET_VIEWPORT, viewport);
  },
  panCamera: ({ commit, state }, delta) => {
    commit(MUTATIONS.SET_CAMERA, panCamera(state.camera, state.viewport, delta,
      state.map.bounds));
  },
  zoomCamera: ({ commit, state }, zoom) => {
    commit(MUTATIONS.SET_CAMERA, zoomCamera(state.camera, state.viewport, zoom,
      state.map.bounds));
  },
  // клик по миникарте: точка мира встает в центр экрана
  centerCamera: ({ commit, state }, point) => {
    const screen = worldToScreen(state.camera, state.viewport, point);
    const delta = {
      dx: screen.x - state.viewport.width / 2,
      dy: screen.y - state.viewport.height / 2
    };
    commit(MUTATIONS.SET_CAMERA, panCamera(state.camera, state.viewport, delta,
      state.map.bounds));
  },
  select: ({ commit, state }, id) => {
    const exists = state.entities.some(entity => entity.id === id);
    commit(MUTATIONS.SET_SELECTED, id !== null && exists ? [id] : []);
  },
  // shift + клик: добавить объект к выбору или убрать из него
  toggleSelected: ({ commit, state }, id) => {
    if (state.entities.some(entity => entity.id === id)) {
      commit(MUTATIONS.SET_SELECTED, toggleId(state.selectedIds, id));
    }
  },
  // рамка (углы в точках экрана): выбираем персонажей внутри; add (shift) - к уже выбранным
  selectArea: ({ commit, state }, { from, to, add, visibleOnly = false }) => {
    const rect = toRect(from, to);
    const ids = state.entities.filter(entity => isUnit(entity) && (!visibleOnly
      || canObserve(observed(state), entity, state.buildGroupId))
      && insideRect(rect, worldToScreen(state.camera, state.viewport,
      entity))).map(entity => entity.id);
    commit(MUTATIONS.SET_SELECTED, add ? [...new Set([...state.selectedIds, ...ids])] : ids);
  },
  moveSelected: ({ commit, state, getters }, { point, append = false }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const target = screenToWorld(state.camera, state.viewport, point);
    if (!containsPoint(state.map, target)) {
      return;
    }
    const units = getters.getSelected.filter(isUnit);
    // сухопутные и водные персонажи получают места только на своей местности
    const groupKey = unit => `${typeOf(unit).terrain}:${!!typeOf(unit).ship}`;
    const groups = [...new Set(units.map(groupKey))];
    groups.forEach(key => {
      const group = units.filter(unit => groupKey(unit) === key);
      const { terrain, ship } = typeOf(group[0]);
      const radius = Math.max(...group.map(unit => typeOf(unit).size / 2));
      const groupIds = group.map(unit => unit.id);
      // место в конце очереди занято уже при подготовке приказов, до первого кадра
      const obstacles = state.entities.map(entity => {
        const last = state.events.filter(event => event.unitId === entity.id).at(-1);
        return last?.type === ORDER_TYPES.MOVE ? {
          ...entity,
          path: [last.target]
        } : entity;
      });
      const slots = formationSlots(state.map, obstacles, target, group.length, radius, groupIds,
        terrain, ship);
      assignSlots(group, slots, target).forEach(({ unit, point }) => {
        if (point) {
          commit(MUTATIONS.ADD_ORDERS, {
            unitIds: [unit.id],
            order: { type: ORDER_TYPES.MOVE, target: point, groupIds },
            append
          });
        } else if (!append) {
          // места не хватило - отменяем текущую очередь и оставляем персонажа на месте
          commit(MUTATIONS.ADD_ORDERS, {
            unitIds: [unit.id],
            order: {
              type: ORDER_TYPES.MOVE,
              target: { x: unit.x, y: unit.y }
            },
            append: false
          });
        }
      });
    });
  },
  exchangeResources: ({ commit }, options) => {
    commit(MUTATIONS.EXCHANGE_RESOURCES, options);
  },
  deliverSelected: ({ commit, state, getters }, { targetId, append = false }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const target = state.entities.find(entity => entity.id === targetId);
    const unitIds = getters.getSelected.filter(unit => canDeliverTo(unit,
      target)).map(unit => unit.id);
    if (unitIds.length) {
      commit(MUTATIONS.ADD_ORDERS, {
        unitIds,
        order: { type: ORDER_TYPES.DELIVER, targetId },
        append
      });
    }
  },
  gatherSelected: ({ commit, state, getters }, { targetId, append = false }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const source = state.entities.find(entity => entity.id === targetId && isResource(entity)
      && entity.remaining > 0);
    if (!source) {
      return;
    }
    const unitIds = getters.getSelected.filter(isWorker).map(unit => unit.id);
    if (unitIds.length) {
      commit(MUTATIONS.ADD_ORDERS, {
        unitIds,
        order: { type: ORDER_TYPES.GATHER, targetId },
        append
      });
    }
  },
  attackSelected: ({ commit, state, getters }, { targetId, append = false }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const enemy = state.entities.find(entity => entity.id === targetId);
    const unitIds = getters.getSelected.filter(unit => canAttack(unit, enemy,
      state.relations)).map(unit => unit.id);
    if (unitIds.length) {
      commit(MUTATIONS.ADD_ORDERS, {
        unitIds,
        order: { type: ORDER_TYPES.ATTACK, targetId },
        append
      });
    }
  },
  selfDestruct: ({ commit, state }, id) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const entity = state.entities.find(item => item.id === id);
    if (entity && isUnit(entity)) {
      commit(MUTATIONS.REMOVE_ENTITY, id);
    }
  },
  // новая партия; без числа - столько же кланов, сколько сейчас
  loadScenario: ({ commit }, draft) => commit(MUTATIONS.LOAD_SCENARIO, draft),
  resizeMap: ({ commit }, size) => {
    if (!validMapSize(size)) {
      return;
    }
    commit(MUTATIONS.SET_MAP_SIZE, size);
    commit(MUTATIONS.NEW_GAME, DEFAULT_GROUP_COUNT);
  },
  newGame: ({ commit, state }, groupCount = state.groups.length || DEFAULT_GROUP_COUNT) => {
    commit(MUTATIONS.NEW_GAME, groupCount);
  },
  // выбранные бойцы идут на все объекты клана groupId, ближайшие первыми; старые приказы заменяются
  attackGroup: ({ commit, state, getters }, payload) => {
    const groupId = typeof payload === 'string' ? payload : payload.groupId;
    const visibleOnly = typeof payload === 'object' && payload.visibleOnly;
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const targets = state.entities.filter(entity => entity.groupId === groupId && entity.hp > 0
      && (!visibleOnly || canObserve(observed(state), entity, state.buildGroupId)));
    const units = getters.getSelected.filter(unit => targets.some(target => canAttack(unit,
      target, state.relations)));
    if (!units.length || !targets.length) {
      return;
    }
    const next = planAttacks(state.events, state.nextEventId, units, targets, false,
      state.relations);
    commit(MUTATIONS.SET_ORDERS, {
      ...next,
      unitIds: units.map(unit => unit.id)
    });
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
  togglePause: ({ dispatch, state }) => {
    if (state.phase === PHASES.RUNNING) {
      dispatch('pause');
    } else {
      dispatch('start');
    }
  },
  tick: ({ commit }, dt) => {
    commit(MUTATIONS.TICK, dt);
  },
  setBuildGroup: ({ commit, state }, groupId) => {
    if (state.groups.some(group => group.id === groupId)) {
      commit(MUTATIONS.SET_BUILD_GROUP, groupId);
    }
  },
  // новый клан: база на свободном месте, номер больше всех прежних, поэтому id не повторяется
  // он сразу в общем бою: его бойцы идут на всех, а все прежние бойцы добавляют его в конец своих очередей
  addGroup: ({ commit, dispatch, state }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const index = Math.max(0, ...state.groups.map(group => Number(group.id.replace('group',
      '')))) + 1;
    const group = createGroup(index);
    const base = createBase(state.map, state.entities, group, index);
    if (!base.length) {
      return;
    }
    const others = state.entities.filter(isUnit);
    commit(MUTATIONS.ADD_GROUP, group);
    base.forEach(entity => commit(MUTATIONS.ADD_ENTITY, entity));
    const joined = planAttacks(state.events, state.nextEventId, base.filter(isUnit),
      state.entities, true, state.relations);
    commit(MUTATIONS.SET_ORDERS, planAttacks(joined.events, joined.nextEventId, others, base,
      true, state.relations));
    commit(MUTATIONS.SET_BUILD_GROUP, group.id);
    dispatch('centerCamera', base[0]);
  },
  // нажали кнопку здания: начинаем стройку, а если это здание уже строим - отменяем
  startPlacement: ({ commit, state }, type) => {
    if (state.phase === PHASES.FINISHED || !Object.hasOwn(BUILDING_TYPES, type)) {
      return;
    }
    commit(MUTATIONS.SET_PLACEMENT, state.placement?.type === type ? null : {
      type,
      x: null,
      y: null
    });
  },
  movePlacement: ({ commit, state }, screenPoint) => {
    const point = screenToWorld(state.camera, state.viewport, screenPoint);
    const cell = snapToGrid(state.placement.type, point);
    commit(MUTATIONS.SET_PLACEMENT, {
      ...state.placement,
      ...cell
    });
  },
  cancelPlacement: ({ commit }) => {
    commit(MUTATIONS.SET_PLACEMENT, null);
  },
  // строим для выбранной группы; keep - не выходить из стройки (shift)
  placeBuilding: ({ commit, state, getters }, { keep = false } = {}) => {
    if (state.phase === PHASES.FINISHED || !getters.isPlacementValid) {
      return;
    }
    const { type, x, y } = state.placement;
    const group = state.groups.find(item => item.id === state.buildGroupId);
    if (!canAfford(group?.resources, BUILDING_COSTS[type])) {
      return;
    }
    const entity = {
      ...createBuilding(type, x, y, state.buildGroupId, type === 'shipyard'
        ? shipyardDirection(state.map, { x, y }) : undefined),
      progress: 0
    };
    commit(MUTATIONS.CHANGE_RESOURCES, {
      groupId: group.id,
      delta: costDelta(BUILDING_COSTS[type])
    });
    commit(MUTATIONS.ADD_ENTITY, entity);
    if (!keep) {
      commit(MUTATIONS.SET_PLACEMENT, null);
    }
  },
  // каждый следующий персонаж ищет место с учетом предыдущих и наследует группу здания
  spawnUnits: ({ commit, state }, { id, count = 1, type }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const building = state.entities.find(entity => entity.id === id && isBuilding(entity));
    if (!building || !isBuilt(building)) {
      return;
    } // недостроенное здание никого не создает
    const spawns = building && BUILDING_TYPES[building.type].spawns;
    const types = Array.isArray(spawns) ? spawns : spawns ? [spawns] : [];
    const unitType = type ?? types[0];
    if (!types.includes(unitType)) {
      return;
    }
    const group = state.groups.find(item => item.id === building.groupId);
    if (!canAfford(group?.resources, UNIT_COSTS[unitType], count)) {
      return;
    }
    for (let n = 0; n < count; n++) {
      const point = findSpawnPoint(state.map, state.entities, building, unitType);
      if (!point) {
        return;
      }
      commit(MUTATIONS.CHANGE_RESOURCES, {
        groupId: group.id,
        delta: costDelta(UNIT_COSTS[unitType])
      });
      commit(MUTATIONS.ADD_ENTITY, createUnit(unitType, point.x, point.y, building.groupId));
    }
  }
};
