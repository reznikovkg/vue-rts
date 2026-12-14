import { createCamera } from '../../game/camera.js';
import { createSquareMap, validMapSize } from '../../game/map.js';
import { ensureNextEntityId, isBuilt, isMarket, isUnit } from '../../game/entities.js';
import { addOrders } from '../../game/events.js';
import { advanceFrame } from '../../game/frame.js';
import { changeResources, exchangeResources } from '../../game/economy.js';
import { changeRelation } from '../../game/diplomacy.js';
import { RELATIONS } from '../../game/relations.js';
import { canObserve } from '../../game/visibility.js';
import { createBattle } from '../../game/scenarios.js';
import { DEFAULT_VICTORY, normalizeVictory } from '../../game/result.js';
import { createScenarioBattle } from '../../game/scenario-library.js';
import { validateSnapshot } from '../../game/game-saves.js';
import {
  createStatistics,
  addStatisticsGroup,
  recordFrameStatistics,
} from '../../game/statistics.js';
import { PHASES, MUTATIONS } from './constants.js';
import { finishIfNeeded, resetUnits, refreshVisibility, observed } from './helpers.js';

export const mutations = {
  [MUTATIONS.SET_VIEWPORT]: (state, viewport) => {
    state.viewport = viewport;
  },
  [MUTATIONS.SET_CAMERA]: (state, camera) => {
    state.camera = camera;
  },
  [MUTATIONS.SET_SELECTED]: (state, ids) => {
    state.selectedIds = ids;
  },
  [MUTATIONS.ADD_ORDERS]: (state, { unitIds, order, append }) => {
    const next = addOrders(state.events, state.nextEventId, unitIds, order, append);
    state.events = next.events;
    state.nextEventId = next.nextEventId;
    if (!append) {
      resetUnits(state, unitIds);
    }
  },
  // готовая очередь целиком; unitIds - чьи приказы заменены, они начинают заново
  [MUTATIONS.SET_ORDERS]: (state, { events, nextEventId, unitIds = [] }) => {
    state.events = events;
    state.nextEventId = nextEventId;
    resetUnits(state, unitIds);
  },
  [MUTATIONS.REMOVE_ENTITY]: (state, id) => {
    state.entities = state.entities.filter(entity => entity.id !== id);
    state.selectedIds = state.selectedIds.filter(selectedId => selectedId !== id);
    state.events = state.events.filter(event => event.unitId !== id);
    refreshVisibility(state);
    finishIfNeeded(state);
  },
  [MUTATIONS.SET_MAP_SIZE]: (state, size) => {
    if (validMapSize(size)) {
      state.map = createSquareMap(size);
      state.scenario = null;
      state.victory = { ...DEFAULT_VICTORY };
    }
  },
  [MUTATIONS.NEW_GAME]: (state, groupCount) => {
    Object.assign(state, state.scenario
      ? createScenarioBattle(state.scenario) : createBattle(state.map, groupCount), {
      phase: PHASES.READY,
      winnerGroupId: null,
      winnerGroupIds: [],
      elapsedSeconds: 0,
      selectedIds: [],
      camera: createCamera(),
      placement: null,
      buildGroupId: state.scenario?.groups[0]?.id ?? 'group1',
      relations: {},
      diplomacyMessage: '',
      visibility: {}
    });
    refreshVisibility(state);
    state.statistics = createStatistics(state.groups);
  },
  [MUTATIONS.LOAD_SCENARIO]: (state, draft) => {
    const battle = createScenarioBattle(draft);
    Object.assign(state, battle, {
      phase: PHASES.READY,
      winnerGroupId: null,
      winnerGroupIds: [],
      elapsedSeconds: 0,
      selectedIds: [],
      camera: createCamera(),
      placement: null,
      buildGroupId: battle.groups[0].id,
      statistics: createStatistics(battle.groups),
      relations: {},
      diplomacyMessage: '',
      visibility: {}
    });
    refreshVisibility(state);
  },
  [MUTATIONS.RESTORE_GAME]: (state, snapshot) => {
    const restored = validateSnapshot(snapshot);
    ensureNextEntityId(restored.nextEntityId);
    Object.assign(state, restored.state); // сохраняем текущий viewport
    state.statistics = restored.state.statistics ?? createStatistics(state.groups);
  },
  [MUTATIONS.SET_VICTORY]: (state, settings) => {
    if (state.phase !== PHASES.READY) {
      return;
    }
    state.victory = normalizeVictory(settings);
    if (state.scenario) {
      state.scenario = {
        ...state.scenario,
        victory: state.victory
      };
    }
  },
  [MUTATIONS.SET_PHASE]: (state, phase) => {
    state.phase = phase;
  },
  [MUTATIONS.CHANGE_RELATION]: (state, { requester, recipient, relation }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const ok = changeRelation(state, requester, recipient, relation);
    const name = state.groups.find(g => g.id === recipient)?.name ?? recipient;
    state.diplomacyMessage = !ok ? `${name}: союз отклонен` : relation === RELATIONS.ALLY
      ? `${name}: союз заключен` : `${name}: объявлена война`;
  },
  [MUTATIONS.TICK]: (state, dt) => {
    if (state.phase !== PHASES.RUNNING || !Number.isFinite(dt) || dt <= 0) {
      return;
    }
    const next = advanceFrame(state.entities, state.events, dt, state.map, state.relations);
    state.entities = next.entities;
    state.events = next.events;
    const acceptedDeliveries = [];
    for (const delivery of next.deliveries) {
      const group = state.groups.find(item => item.id === delivery.groupId);
      const resources = group && changeResources(group.resources, delivery.delta);
      if (resources) {
        group.resources = resources;
        acceptedDeliveries.push(delivery);
      } else {
        // Не теряем груз, если баланс не смог принять поступление.
        const unit = state.entities.find(item => item.id === delivery.unitId);
        if (unit) {
          const [type, amount] = Object.entries(delivery.delta)[0];
          unit.cargo = { type, amount };
        }
      }
    }
    recordFrameStatistics(state.statistics, next.kills, acceptedDeliveries);
    state.elapsedSeconds += dt;
    refreshVisibility(state);
    const aliveIds = new Set(state.entities.map(entity => entity.id));
    state.selectedIds = state.selectedIds.filter(id => aliveIds.has(id)
      && canObserve(observed(state), state.entities.find(e => e.id === id), state.buildGroupId));
    finishIfNeeded(state);
  },
  [MUTATIONS.ADD_ENTITY]: (state, entity) => {
    state.entities = [...state.entities, entity];
    refreshVisibility(state);
    // новый объект мог перекрыть путь; приказ сохраняем, маршрут пересчитаем в кадре
    state.entities.filter(isUnit).forEach(unit => {
      unit.activeEventId = null;
    });
  },
  [MUTATIONS.SET_PLACEMENT]: (state, placement) => {
    state.placement = placement;
  },
  [MUTATIONS.SET_BUILD_GROUP]: (state, groupId) => {
    if (state.buildGroupId !== groupId) {
      state.selectedIds = [];
    }
    state.buildGroupId = groupId;
  },
  [MUTATIONS.CHANGE_RESOURCES]: (state, { groupId, delta }) => {
    const group = state.groups.find(item => item.id === groupId);
    if (!group) {
      return;
    }
    const resources = changeResources(group.resources, delta);
    if (resources) {
      group.resources = resources;
    }
  },
  [MUTATIONS.EXCHANGE_RESOURCES]: (state, { id, from, to, amount }) => {
    if (state.phase === PHASES.FINISHED) {
      return;
    }
    const market = state.entities.find(e => e.id === id && isMarket(e) && isBuilt(e) && e.hp > 0);
    if (!market) {
      return;
    }
    const group = state.groups.find(g => g.id === market.groupId);
    const resources = group && exchangeResources(group.resources, from, to, amount);
    if (resources) {
      group.resources = resources;
    }
  },
  [MUTATIONS.ADD_GROUP]: (state, group) => {
    state.groups = [...state.groups, group];
    refreshVisibility(state);
    addStatisticsGroup(state.statistics, group.id);
  }
};
