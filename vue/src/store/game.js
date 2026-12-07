// Все элементы карты, очередь событий и состояние партии хранятся во Vuex.
// Компоненты отображают готовое состояние, а TICK применяет события кадра.

import { cameraMatrix, createCamera, panCamera, screenToWorld, worldToScreen, zoomCamera } from '../game/camera.js'
import { containsPoint, createSquareMap, validMapSize } from '../game/map.js'
import { BUILDING_TYPES, canAttack, createBuilding, createUnit, ensureNextEntityId, isBuilding, isBuilt, isMarket, isResource, isUnit, isWorker, typeOf, UNIT_TYPES } from '../game/entities.js'
import { addOrders, ORDER_TYPES } from '../game/events.js'
import { advanceFrame } from '../game/frame.js'
import { canDeliverTo } from '../game/gathering.js'
import { createGroup } from '../game/groups.js'
import { BUILDING_COSTS, UNIT_COSTS, canAfford, changeResources, costDelta, exchangeResources } from '../game/economy.js'
import { changeRelation } from '../game/diplomacy.js'
import { RELATIONS } from '../game/relations.js'
import { updateVisibility, canObserve, rememberedBuildings } from '../game/visibility.js'
import { createBase, createBattle, DEFAULT_GROUP_COUNT, planAttacks } from '../game/scenarios.js'
import { getGameResult, remainingGroups, DEFAULT_VICTORY, normalizeVictory } from '../game/result.js'
import { canPlaceBuilding, shipyardDirection, snapToGrid } from '../game/placement.js'
import { assignSlots, formationSlots, insideRect, toggleId, toRect } from '../game/selection.js'
import { findSpawnPoint } from '../game/spawn.js'
import { createScenarioBattle } from '../game/scenario-library.js'
import { validateSnapshot } from '../game/game-saves.js'
import { createStatistics, addStatisticsGroup, recordFrameStatistics } from '../game/statistics.js'

const MAP_SIZE = 120
const byDepth = (a, b) => a.x + a.y - (b.x + b.y)

// персонаж за зданием, если стоит за его дальней стороной (и не вышел за ближнюю)
const isBehind = (unit, building) => {
  const half = typeOf(building).size / 2
  if (unit.x > building.x + half || unit.y > building.y + half) return false
  return unit.x < building.x - half || unit.y < building.y - half
}

// глубина для порядка рисования: у зданий и далеких персонажей x + y,
// персонажа рядом со зданием ставим строго перед ним или за ним
const drawDepth = (entity, buildings) => {
  if (isBuilding(entity)) return entity.x + entity.y
  return buildings.reduce((depth, building) => {
    const reach = typeOf(building).size / 2 + 1
    if (Math.abs(entity.x - building.x) > reach || Math.abs(entity.y - building.y) > reach) return depth
    const center = building.x + building.y
    return isBehind(entity, building) ? Math.min(depth, center - 0.01) : Math.max(depth, center + 0.01)
  }, entity.x + entity.y)
}

export const PHASES = { READY: 'ready', RUNNING: 'running', PAUSED: 'paused', FINISHED: 'finished' }

export const MUTATIONS = {
  SET_VIEWPORT: 'SET_VIEWPORT',
  SET_CAMERA: 'SET_CAMERA',
  SET_SELECTED: 'SET_SELECTED',
  ADD_ORDERS: 'ADD_ORDERS',
  REMOVE_ENTITY: 'REMOVE_ENTITY',
  NEW_GAME: 'NEW_GAME',
  SET_MAP_SIZE: 'SET_MAP_SIZE',
  LOAD_SCENARIO: 'LOAD_SCENARIO',
  SET_VICTORY: 'SET_VICTORY',
  RESTORE_GAME: 'RESTORE_GAME',
  SET_ORDERS: 'SET_ORDERS',
  SET_PHASE: 'SET_PHASE',
  TICK: 'TICK',
  ADD_ENTITY: 'ADD_ENTITY',
  SET_PLACEMENT: 'SET_PLACEMENT',
  SET_BUILD_GROUP: 'SET_BUILD_GROUP',
  ADD_GROUP: 'ADD_GROUP',
  CHANGE_RESOURCES: 'CHANGE_RESOURCES',
  EXCHANGE_RESOURCES: 'EXCHANGE_RESOURCES',
  CHANGE_RELATION: 'CHANGE_RELATION',
}

// Если была уничтожена последняя сущность предпоследней группы, игра окончена.
const finishIfNeeded = (state) => {
  const result = getGameResult(state.entities, state.victory, state.groups, state.relations)
  if (!result.finished) return
  state.phase = PHASES.FINISHED
  state.winnerGroupId = result.winnerGroupId
  state.winnerGroupIds = result.winnerGroupIds ?? (result.winnerGroupId ? [result.winnerGroupId] : [])
  state.events = []
  state.placement = null
}

// новый приказ без очереди: персонаж бросает текущую цель и путь
const resetUnits = (state, unitIds) => {
  state.entities.filter((entity) => unitIds.includes(entity.id)).forEach((unit) => {
    unit.activeEventId = null
    unit.target = null
    unit.path = []
    unit.attackTargetId = null
    unit.attackCooldown = 0
  })
}

const map = createSquareMap(MAP_SIZE)
const refreshVisibility = state => {
  state.visibility = updateVisibility(state.map,state.entities,state.groups,state.visibility)
}
const observed = state => state.visibility?.[state.buildGroupId]

export default {
  namespaced: true,
  state: () => {
    const battle = createBattle(map)
    const state = {
    map,
    ...battle, // кланы, все объекты карты и подготовленные очереди
    statistics: createStatistics(battle.groups),
    scenario: null,
    victory: { ...DEFAULT_VICTORY },
    winnerGroupIds: [],
    phase: PHASES.READY,
    winnerGroupId: null,
    elapsedSeconds: 0,
    selectedIds: [],
    camera: createCamera(),
    viewport: { width: 0, height: 0 },
    placement: null,
    buildGroupId: 'group1',
    relations: {},
    diplomacyMessage: '',
    visibility: {},
    }
    refreshVisibility(state)
    return state
  },
  getters: {
    getMap: (state) => state.map,
    getVisibility: observed,
    getVisibleEntities: state => state.entities.filter(e => canObserve(observed(state),e,state.buildGroupId)),
    getRememberedBuildings: state => rememberedBuildings(observed(state),state.entities,state.buildGroupId),
    getUnits: (state) => state.entities.filter(isUnit).sort(byDepth),
    getBuildings: (state) => state.entities.filter(isBuilding).sort(byDepth),
    // здания и персонажи вместе, от дальних к ближним: ближние рисуются поверх
    getObjects: (state) => {
      const buildings = state.entities.filter(isBuilding)
      return state.entities
        .map((entity) => ({ entity, depth: drawDepth(entity, buildings) }))
        .sort((a, b) => a.depth - b.depth)
        .map(({ entity }) => entity)
    },
    getSelected: (state) => state.entities.filter((entity) => state.selectedIds.includes(entity.id)),
    isSelected: (state) => (id) => state.selectedIds.includes(id),
    getUnitEvents: (state) => (id) => state.events.filter((event) => event.unitId === id),
    getGroup: (state) => (id) => state.groups.find((group) => group.id === id),
    getResources: (state) => (groupId) => state.groups.find((group) => group.id === groupId)?.resources ?? null,
    getRemainingGroups: (state) => remainingGroups(state.entities),
    getCameraMatrix: (state) => cameraMatrix(state.camera, state.viewport),
    toScreen: (state) => (point) => worldToScreen(state.camera, state.viewport, point),
    getPlacement: (state) => state.placement,
    isPlacementValid: (state) => {
      const placement = state.placement
      if (!placement || placement.x === null || state.phase === PHASES.FINISHED) return false
      const resources = state.groups.find(group => group.id === state.buildGroupId)?.resources
      return canAfford(resources, BUILDING_COSTS[placement.type]) && canPlaceBuilding(state.map, state.entities, placement.type, placement)
    },
  },
  mutations: {
    [MUTATIONS.SET_VIEWPORT]: (state, viewport) => {
      state.viewport = viewport
    },
    [MUTATIONS.SET_CAMERA]: (state, camera) => {
      state.camera = camera
    },
    [MUTATIONS.SET_SELECTED]: (state, ids) => {
      state.selectedIds = ids
    },
    [MUTATIONS.ADD_ORDERS]: (state, { unitIds, order, append }) => {
      const next = addOrders(state.events, state.nextEventId, unitIds, order, append)
      state.events = next.events
      state.nextEventId = next.nextEventId
      if (!append) resetUnits(state, unitIds)
    },
    // готовая очередь целиком; unitIds - чьи приказы заменены, они начинают заново
    [MUTATIONS.SET_ORDERS]: (state, { events, nextEventId, unitIds = [] }) => {
      state.events = events
      state.nextEventId = nextEventId
      resetUnits(state, unitIds)
    },
    [MUTATIONS.REMOVE_ENTITY]: (state, id) => {
      state.entities = state.entities.filter((entity) => entity.id !== id)
      state.selectedIds = state.selectedIds.filter((selectedId) => selectedId !== id)
      state.events = state.events.filter((event) => event.unitId !== id)
      refreshVisibility(state)
      finishIfNeeded(state)
    },
    [MUTATIONS.SET_MAP_SIZE]: (state, size) => {
      if (validMapSize(size)) { state.map = createSquareMap(size); state.scenario = null; state.victory = { ...DEFAULT_VICTORY } }
    },
    [MUTATIONS.NEW_GAME]: (state, groupCount) => {
      Object.assign(state, state.scenario ? createScenarioBattle(state.scenario) : createBattle(state.map, groupCount), {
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
        visibility: {},
      })
      refreshVisibility(state)
      state.statistics = createStatistics(state.groups)
    },
    [MUTATIONS.LOAD_SCENARIO]: (state, draft) => {
      const battle = createScenarioBattle(draft)
      Object.assign(state, battle, {
        phase: PHASES.READY, winnerGroupId: null, winnerGroupIds: [], elapsedSeconds: 0, selectedIds: [],
        camera: createCamera(), placement: null, buildGroupId: battle.groups[0].id,
        statistics: createStatistics(battle.groups),
        relations: {}, diplomacyMessage: '', visibility: {},
      })
      refreshVisibility(state)
    },
    [MUTATIONS.RESTORE_GAME]: (state, snapshot) => {
      const restored = validateSnapshot(snapshot)
      ensureNextEntityId(restored.nextEntityId)
      Object.assign(state, restored.state) // сохраняем текущий viewport
      state.statistics = restored.state.statistics ?? createStatistics(state.groups)
    },
    [MUTATIONS.SET_VICTORY]: (state, settings) => {
      if (state.phase !== PHASES.READY) return
      state.victory = normalizeVictory(settings)
      if (state.scenario) state.scenario = { ...state.scenario, victory: state.victory }
    },
    [MUTATIONS.SET_PHASE]: (state, phase) => {
      state.phase = phase
    },
    [MUTATIONS.CHANGE_RELATION]: (state, { requester, recipient, relation }) => {
      if (state.phase === PHASES.FINISHED) return
      const ok = changeRelation(state, requester, recipient, relation)
      const name = state.groups.find(g => g.id === recipient)?.name ?? recipient
      state.diplomacyMessage = !ok ? `${name}: союз отклонен` : relation === RELATIONS.ALLY ? `${name}: союз заключен` : `${name}: объявлена война`
    },
    [MUTATIONS.TICK]: (state, dt) => {
      if (state.phase !== PHASES.RUNNING || !Number.isFinite(dt) || dt <= 0) return
      const next = advanceFrame(state.entities, state.events, dt, state.map, state.relations)
      state.entities = next.entities
      state.events = next.events
      const acceptedDeliveries = []
      for (const delivery of next.deliveries) {
        const group = state.groups.find(item => item.id === delivery.groupId)
        const resources = group && changeResources(group.resources, delivery.delta)
        if (resources) {
          group.resources = resources
          acceptedDeliveries.push(delivery)
        }
        else {
          // Не теряем груз, если баланс не смог принять поступление.
          const unit = state.entities.find(item => item.id === delivery.unitId)
          if (unit) {
            const [type, amount] = Object.entries(delivery.delta)[0]
            unit.cargo = { type, amount }
          }
        }
      }
      recordFrameStatistics(state.statistics, next.kills, acceptedDeliveries)
      state.elapsedSeconds += dt
      refreshVisibility(state)
      const aliveIds = new Set(state.entities.map((entity) => entity.id))
      state.selectedIds = state.selectedIds.filter((id) => aliveIds.has(id) && canObserve(observed(state),state.entities.find(e => e.id === id),state.buildGroupId))
      finishIfNeeded(state)
    },
    [MUTATIONS.ADD_ENTITY]: (state, entity) => {
      state.entities = [...state.entities, entity]
      refreshVisibility(state)
      // новый объект мог перекрыть путь; приказ сохраняем, маршрут пересчитаем в кадре
      state.entities.filter(isUnit).forEach((unit) => {
        unit.activeEventId = null
      })
    },
    [MUTATIONS.SET_PLACEMENT]: (state, placement) => {
      state.placement = placement
    },
    [MUTATIONS.SET_BUILD_GROUP]: (state, groupId) => {
      if (state.buildGroupId !== groupId) state.selectedIds = []
      state.buildGroupId = groupId
    },
    [MUTATIONS.CHANGE_RESOURCES]: (state, { groupId, delta }) => {
      const group = state.groups.find((item) => item.id === groupId)
      if (!group) return
      const resources = changeResources(group.resources, delta)
      if (resources) group.resources = resources
    },
    [MUTATIONS.EXCHANGE_RESOURCES]: (state, { id, from, to, amount }) => {
      if (state.phase === PHASES.FINISHED) return
      const market = state.entities.find(e => e.id === id && isMarket(e) && isBuilt(e) && e.hp > 0)
      if (!market) return
      const group = state.groups.find(g => g.id === market.groupId)
      const resources = group && exchangeResources(group.resources, from, to, amount)
      if (resources) group.resources = resources
    },
    [MUTATIONS.ADD_GROUP]: (state, group) => {
      state.groups = [...state.groups, group]
      refreshVisibility(state)
      addStatisticsGroup(state.statistics, group.id)
    },
  },
  actions: {
    changeRelation: ({commit, state}, {recipient, relation}) => {
      commit(MUTATIONS.CHANGE_RELATION, { requester: state.buildGroupId, recipient, relation })
    },
    setViewport: ({ commit }, viewport) => {
      commit(MUTATIONS.SET_VIEWPORT, viewport)
    },
    panCamera: ({ commit, state }, delta) => {
      commit(MUTATIONS.SET_CAMERA, panCamera(state.camera, state.viewport, delta, state.map.bounds))
    },
    zoomCamera: ({ commit, state }, zoom) => {
      commit(MUTATIONS.SET_CAMERA, zoomCamera(state.camera, state.viewport, zoom, state.map.bounds))
    },
    // клик по миникарте: точка мира встает в центр экрана
    centerCamera: ({ commit, state }, point) => {
      const screen = worldToScreen(state.camera, state.viewport, point)
      const delta = { dx: screen.x - state.viewport.width / 2, dy: screen.y - state.viewport.height / 2 }
      commit(MUTATIONS.SET_CAMERA, panCamera(state.camera, state.viewport, delta, state.map.bounds))
    },
    select: ({ commit, state }, id) => {
      const exists = state.entities.some((entity) => entity.id === id)
      commit(MUTATIONS.SET_SELECTED, id !== null && exists ? [id] : [])
    },
    // shift + клик: добавить объект к выбору или убрать из него
    toggleSelected: ({ commit, state }, id) => {
      if (state.entities.some((entity) => entity.id === id)) commit(MUTATIONS.SET_SELECTED, toggleId(state.selectedIds, id))
    },
    // рамка (углы в точках экрана): выбираем персонажей внутри; add (shift) - к уже выбранным
    selectArea: ({ commit, state }, { from, to, add, visibleOnly = false }) => {
      const rect = toRect(from, to)
      const ids = state.entities
        .filter((entity) => isUnit(entity) && (!visibleOnly || canObserve(observed(state),entity,state.buildGroupId)) && insideRect(rect, worldToScreen(state.camera, state.viewport, entity)))
        .map((entity) => entity.id)
      commit(MUTATIONS.SET_SELECTED, add ? [...new Set([...state.selectedIds, ...ids])] : ids)
    },
    moveSelected: ({ commit, state, getters }, { point, append = false }) => {
      if (state.phase === PHASES.FINISHED) return
      const target = screenToWorld(state.camera, state.viewport, point)
      if (!containsPoint(state.map, target)) return
      const units = getters.getSelected.filter(isUnit)
      // сухопутные и водные персонажи получают места только на своей местности
      const groupKey = (unit) => `${typeOf(unit).terrain}:${!!typeOf(unit).ship}`
      const groups = [...new Set(units.map(groupKey))]
      groups.forEach((key) => {
        const group = units.filter((unit) => groupKey(unit) === key)
        const { terrain, ship } = typeOf(group[0])
        const radius = Math.max(...group.map((unit) => typeOf(unit).size / 2))
        const groupIds = group.map((unit) => unit.id)
        // место в конце очереди занято уже при подготовке приказов, до первого кадра
        const obstacles = state.entities.map((entity) => {
          const last = state.events.filter((event) => event.unitId === entity.id).at(-1)
          return last?.type === ORDER_TYPES.MOVE ? { ...entity, path: [last.target] } : entity
        })
        const slots = formationSlots(state.map, obstacles, target, group.length, radius, groupIds, terrain, ship)
        assignSlots(group, slots, target).forEach(({ unit, point }) => {
          if (point) commit(MUTATIONS.ADD_ORDERS, {
            unitIds: [unit.id], order: { type: ORDER_TYPES.MOVE, target: point, groupIds }, append,
          })
          else if (!append) {
            // места не хватило - отменяем текущую очередь и оставляем персонажа на месте
            commit(MUTATIONS.ADD_ORDERS, { unitIds: [unit.id], order: { type: ORDER_TYPES.MOVE, target: { x: unit.x, y: unit.y } }, append: false })
          }
        })
      })
    },
    exchangeResources: ({ commit }, options) => {
      commit(MUTATIONS.EXCHANGE_RESOURCES, options)
    },
    deliverSelected: ({ commit, state, getters }, { targetId, append = false }) => {
      if (state.phase === PHASES.FINISHED) return
      const target = state.entities.find(entity => entity.id === targetId)
      const unitIds = getters.getSelected.filter(unit => canDeliverTo(unit, target)).map(unit => unit.id)
      if (unitIds.length) commit(MUTATIONS.ADD_ORDERS, { unitIds, order: { type: ORDER_TYPES.DELIVER, targetId }, append })
    },
    gatherSelected: ({ commit, state, getters }, { targetId, append = false }) => {
      if (state.phase === PHASES.FINISHED) return
      const source = state.entities.find(entity => entity.id === targetId && isResource(entity) && entity.remaining > 0)
      if (!source) return
      const unitIds = getters.getSelected.filter(isWorker).map(unit => unit.id)
      if (unitIds.length) commit(MUTATIONS.ADD_ORDERS, { unitIds, order: { type: ORDER_TYPES.GATHER, targetId }, append })
    },
    attackSelected: ({ commit, state, getters }, { targetId, append = false }) => {
      if (state.phase === PHASES.FINISHED) return
      const enemy = state.entities.find((entity) => entity.id === targetId)
      const unitIds = getters.getSelected.filter((unit) => canAttack(unit, enemy, state.relations)).map((unit) => unit.id)
      if (unitIds.length) commit(MUTATIONS.ADD_ORDERS, { unitIds, order: { type: ORDER_TYPES.ATTACK, targetId }, append })
    },
    selfDestruct: ({ commit, state }, id) => {
      if (state.phase === PHASES.FINISHED) return
      const entity = state.entities.find((item) => item.id === id)
      if (entity && isUnit(entity)) commit(MUTATIONS.REMOVE_ENTITY, id)
    },
    // новая партия; без числа - столько же кланов, сколько сейчас
    loadScenario: ({ commit }, draft) => commit(MUTATIONS.LOAD_SCENARIO, draft),
    resizeMap: ({ commit }, size) => {
      if (!validMapSize(size)) return
      commit(MUTATIONS.SET_MAP_SIZE, size)
      commit(MUTATIONS.NEW_GAME, DEFAULT_GROUP_COUNT)
    },
    newGame: ({ commit, state }, groupCount = state.groups.length || DEFAULT_GROUP_COUNT) => {
      commit(MUTATIONS.NEW_GAME, groupCount)
    },
    // выбранные бойцы идут на все объекты клана groupId, ближайшие первыми; старые приказы заменяются
    attackGroup: ({ commit, state, getters }, payload) => {
      const groupId = typeof payload === 'string' ? payload : payload.groupId
      const visibleOnly = typeof payload === 'object' && payload.visibleOnly
      if (state.phase === PHASES.FINISHED) return
      const targets = state.entities.filter((entity) => entity.groupId === groupId && entity.hp > 0 && (!visibleOnly || canObserve(observed(state),entity,state.buildGroupId)))
      const units = getters.getSelected.filter(unit => targets.some(target => canAttack(unit,target,state.relations)))
      if (!units.length || !targets.length) return
      const next = planAttacks(state.events, state.nextEventId, units, targets, false, state.relations)
      commit(MUTATIONS.SET_ORDERS, { ...next, unitIds: units.map((unit) => unit.id) })
    },
    start: ({ commit, state }) => {
      if ([PHASES.READY, PHASES.PAUSED].includes(state.phase)) commit(MUTATIONS.SET_PHASE, PHASES.RUNNING)
    },
    pause: ({ commit, state }) => {
      if (state.phase === PHASES.RUNNING) commit(MUTATIONS.SET_PHASE, PHASES.PAUSED)
    },
    togglePause: ({ dispatch, state }) => {
      if (state.phase === PHASES.RUNNING) dispatch('pause')
      else dispatch('start')
    },
    tick: ({ commit }, dt) => {
      commit(MUTATIONS.TICK, dt)
    },
    setBuildGroup: ({ commit, state }, groupId) => {
      if (state.groups.some((group) => group.id === groupId)) commit(MUTATIONS.SET_BUILD_GROUP, groupId)
    },
    // новый клан: база на свободном месте, номер больше всех прежних, поэтому id не повторяется
    // он сразу в общем бою: его бойцы идут на всех, а все прежние бойцы добавляют его в конец своих очередей
    addGroup: ({ commit, dispatch, state }) => {
      if (state.phase === PHASES.FINISHED) return
      const index = Math.max(0, ...state.groups.map((group) => Number(group.id.replace('group', '')))) + 1
      const group = createGroup(index)
      const base = createBase(state.map, state.entities, group, index)
      if (!base.length) return
      const others = state.entities.filter(isUnit)
      commit(MUTATIONS.ADD_GROUP, group)
      base.forEach((entity) => commit(MUTATIONS.ADD_ENTITY, entity))
      const joined = planAttacks(state.events, state.nextEventId, base.filter(isUnit), state.entities, true, state.relations)
      commit(MUTATIONS.SET_ORDERS, planAttacks(joined.events, joined.nextEventId, others, base, true, state.relations))
      commit(MUTATIONS.SET_BUILD_GROUP, group.id)
      dispatch('centerCamera', base[0])
    },
    // нажали кнопку здания: начинаем стройку, а если это здание уже строим - отменяем
    startPlacement: ({ commit, state }, type) => {
      if (state.phase === PHASES.FINISHED || !Object.hasOwn(BUILDING_TYPES, type)) return
      commit(MUTATIONS.SET_PLACEMENT, state.placement?.type === type ? null : { type, x: null, y: null })
    },
    movePlacement: ({ commit, state }, screenPoint) => {
      const point = screenToWorld(state.camera, state.viewport, screenPoint)
      const cell = snapToGrid(state.placement.type, point)
      commit(MUTATIONS.SET_PLACEMENT, { ...state.placement, ...cell })
    },
    cancelPlacement: ({ commit }) => {
      commit(MUTATIONS.SET_PLACEMENT, null)
    },
    // строим для выбранной группы; keep - не выходить из стройки (shift)
    placeBuilding: ({ commit, state, getters }, { keep = false } = {}) => {
      if (state.phase === PHASES.FINISHED || !getters.isPlacementValid) return
      const { type, x, y } = state.placement
      const group = state.groups.find(item => item.id === state.buildGroupId)
      if (!canAfford(group?.resources, BUILDING_COSTS[type])) return
      const entity = { ...createBuilding(type, x, y, state.buildGroupId, type === 'shipyard' ? shipyardDirection(state.map, { x, y }) : undefined), progress: 0 }
      commit(MUTATIONS.CHANGE_RESOURCES, { groupId: group.id, delta: costDelta(BUILDING_COSTS[type]) })
      commit(MUTATIONS.ADD_ENTITY, entity)
      if (!keep) commit(MUTATIONS.SET_PLACEMENT, null)
    },
    // каждый следующий персонаж ищет место с учетом предыдущих и наследует группу здания
    spawnUnits: ({ commit, state }, { id, count = 1, type }) => {
      if (state.phase === PHASES.FINISHED) return
      const building = state.entities.find((entity) => entity.id === id && isBuilding(entity))
      if (!building || !isBuilt(building)) return // недостроенное здание никого не создает
      const spawns = building && BUILDING_TYPES[building.type].spawns
      const types = Array.isArray(spawns) ? spawns : spawns ? [spawns] : []
      const unitType = type ?? types[0]
      if (!types.includes(unitType)) return
      const group = state.groups.find(item => item.id === building.groupId)
      if (!canAfford(group?.resources, UNIT_COSTS[unitType], count)) return
      for (let n = 0; n < count; n++) {
        const point = findSpawnPoint(state.map, state.entities, building, unitType)
        if (!point) return
        commit(MUTATIONS.CHANGE_RESOURCES, { groupId: group.id, delta: costDelta(UNIT_COSTS[unitType]) })
        commit(MUTATIONS.ADD_ENTITY, createUnit(unitType, point.x, point.y, building.groupId))
      }
    },
  },
}
