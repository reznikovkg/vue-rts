// Все элементы карты, очередь событий и состояние партии хранятся во Vuex.
// Компоненты отображают готовое состояние, а TICK применяет события кадра.

import { markRaw } from 'vue'
import { cameraMatrix, createCamera, panCamera, screenToWorld, worldToScreen, zoomCamera } from '../game/camera.js'
import { containsPoint, createSquareMap } from '../game/map.js'
import {
  BUILDING_TYPES, canAttack, canGather, createBuilding, createUnit,
  isBuilding, isBuilt, isResource, isUnit,
  syncNextId, typeOf, UNIT_TYPES,
} from '../game/entities.js'
import { addOrders, ORDER_TYPES } from '../game/events.js'
import { advanceFrame } from '../game/frame.js'
import { exchange } from '../game/market.js'
import { acceptsAlliance, cancelAlliedAttacks, councilMembers, findLeader } from '../game/diplomacy.js'
import { areAllied, createGroup, isRival, RELATIONS, setRelation } from '../game/groups.js'
import { canAfford, createStock, spendResources } from '../game/resources.js'
import { readSave, readSummaries, writeSave } from '../game/saves.js'
import { createBase, createBattle, DEFAULT_GROUP_COUNT, planAttacks } from '../game/scenarios.js'
import { getGameResult, remainingGroups } from '../game/result.js'
import { canPlaceBuilding, placementTypeOf, shipyardDirection, snapToGrid } from '../game/placement.js'
import { assignSlots, formationSlots, insideRect, toggleId, toRect } from '../game/selection.js'
import { findSpawnPoints } from '../game/spawn.js'
import {
  gridPath, isEntityInGrid, isPointInGrid, seenObjects, sightSources, unpackVision, updateVision, viewerGroupIds,
} from '../game/vision.js'

const MAP_SIZE = 120
const VISION_INTERVAL = 0.2 // секунды между пересчетами тумана: каждый кадр незачем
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
  SET_ORDERS: 'SET_ORDERS',
  SET_PHASE: 'SET_PHASE',
  TICK: 'TICK',
  ADD_ENTITY: 'ADD_ENTITY',
  SET_PLACEMENT: 'SET_PLACEMENT',
  SET_BUILD_GROUP: 'SET_BUILD_GROUP',
  ADD_GROUP: 'ADD_GROUP',
  SPEND_RESOURCES: 'SPEND_RESOURCES',
  SET_STOCK: 'SET_STOCK',
  LOAD_GAME: 'LOAD_GAME',
  SET_SAVES: 'SET_SAVES',
  SET_DIPLOMACY: 'SET_DIPLOMACY',
  SET_DIPLOMACY_NOTICE: 'SET_DIPLOMACY_NOTICE',
  SET_REVEAL_MAP: 'SET_REVEAL_MAP',
  TICK_VISION: 'TICK_VISION',
}

const initialDiplomacy = () => ({ relations: [], council: null, diplomacyNotice: '' })

const councilSide = (state, group) => {
  const members = councilMembers(state.entities, group.id)
  const leader = findLeader(members)
  return { group, leader, members: members.filter((unit) => unit !== leader) }
}

// Если была уничтожена последняя сущность предпоследней группы, игра окончена.
const finishIfNeeded = (state) => {
  const result = getGameResult(state.entities)
  if (!result.finished) return
  state.phase = PHASES.FINISHED
  state.winnerGroupId = result.winnerGroupId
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

// туман войны: сетки не реактивны (markRaw), об изменении сообщает счетчик visionVersion
const refreshVision = (state) => {
  updateVision(state.map, state.vision, state.groups, state.entities, state.relations)
  state.visionTimer = 0
  state.visionVersion += 1
  // ушел в туман - выбор с него снимаем, иначе панель выдавала бы скрытого
  const seenIds = new Set(seenOf(state).map((entity) => entity.id))
  state.selectedIds = state.selectedIds.filter((id) => seenIds.has(id))
}

// новая или загруженная партия: память о карте с нуля, все снова скрыто
const resetVision = (state) => {
  state.vision = markRaw({})
  refreshVision(state)
}

// сетки клана, за который играем (buildGroupId); getter читает версию, чтобы пересчитаться
const viewerVision = (state) => {
  void state.visionVersion
  return state.vision[state.buildGroupId] ?? null
}

// все, что клан видит сквозь туман: из этого списка рисуют поле, миникарту, полоски HP и ищут цели клика
const seenOf = (state) => {
  const vision = !state.revealMap && viewerVision(state)
  if (!vision) return state.entities
  return seenObjects(state.map, state.entities, vision, viewerGroupIds(state.groups, state.buildGroupId, state.relations))
}

// стартовое состояние: туман считаем сразу, юниты на старте уже видят вокруг базы
const withVision = (state) => {
  resetVision(state)
  return state
}

const map = createSquareMap(MAP_SIZE)

export default {
  namespaced: true,
  state: () => withVision({
    map,
    ...createBattle(map), // кланы, все объекты карты и подготовленные очереди
    ...initialDiplomacy(),
    phase: PHASES.READY,
    winnerGroupId: null,
    elapsedSeconds: 0,
    selectedIds: [],
    camera: createCamera(),
    viewport: { width: 0, height: 0 },
    placement: null,
    buildGroupId: 'group1',
    // сводка по слотам сохранений, null - слот пустой
    saves: readSummaries(),
    // туман войны каждого клана; заполняет withVision, когда уже известны кланы и объекты
    vision: markRaw({}),
    visionVersion: 0,
    visionTimer: 0,
    revealMap: false, // отладка: вся карта открыта, туман не рисуется
  }),
  getters: {
    getMap: (state) => state.map,
    getUnits: (state) => state.entities.filter((unit) => isUnit(unit)).sort((a, b) => byDepth(a, b)),
    getBuildings: (state) => state.entities.filter((building) => isBuilding(building)).sort((a, b) => byDepth(a, b)),
    // здания и персонажи вместе, от дальних к ближним: ближние рисуются поверх
    // только то, что клан buildGroupId видит сквозь туман (вражеские здания вне обзора - снимками)
    getObjects: (state) => {
      const seen = seenOf(state)
      const buildings = seen.filter((building) => isBuilding(building))
      return seen
        .map((entity) => ({ entity, depth: drawDepth(entity, buildings) }))
        .sort((a, b) => a.depth - b.depth)
        .map(({ entity }) => entity)
    },
    getSeenObjects: (state) => seenOf(state),
    getSeenById: (state) => new Map(seenOf(state).map((entity) => [entity.id, entity])),
    // выбранное, каким его видно: у здания в тумане - последний снимок
    getSelected: (state) => {
      const seen = new Map(seenOf(state).map((entity) => [entity.id, entity]))
      return state.entities
        .filter((entity) => state.selectedIds.includes(entity.id))
        .map((entity) => seen.get(entity.id) ?? entity)
    },
    isSelected: (state) => (id) => state.selectedIds.includes(id),
    getUnitEvents: (state) => (id) => state.events.filter((event) => event.unitId === id),
    getGroup: (state) => (id) => state.groups.find((group) => group.id === id),
    getGroupLeader: (state) => (groupId) => findLeader(councilMembers(state.entities, groupId)),
    getRemainingGroups: (state) => remainingGroups(state.entities),
    getCameraMatrix: (state) => cameraMatrix(state.camera, state.viewport),
    toScreen: (state) => (point) => worldToScreen(state.camera, state.viewport, point),
    getPlacement: (state) => state.placement,
    // туман войны глазами клана buildGroupId (с союзниками)
    getVisibleCells: (state) => viewerVision(state)?.visible ?? null,
    getExploredCells: (state) => viewerVision(state)?.explored ?? null,
    isMapRevealed: (state) => state.revealMap,
    // исследованная область одним путем для маски тумана
    getExploredPath: (state) => {
      const vision = viewerVision(state)
      return vision ? gridPath(state.map, vision.explored) : ''
    },
    // круги обзора своих и союзных объектов: двигаются каждый кадр, поэтому туман расходится плавно
    getSightCircles: (state) => sightSources(state.entities, viewerGroupIds(state.groups, state.buildGroupId, state.relations))
      .map((entity) => ({ id: entity.id, x: entity.x, y: entity.y, r: typeOf(entity).sight })),
    // чужие здания и ресурсы, какими клан видел их в последний раз
    getKnownObjects: (state) => Object.values(viewerVision(state)?.known ?? {}),
    isPointVisible: (state) => (point) => {
      const vision = viewerVision(state)
      return state.revealMap || (!!vision && isPointInGrid(state.map, vision.visible, point))
    },
    isPointExplored: (state) => (point) => {
      const vision = viewerVision(state)
      return !!vision && isPointInGrid(state.map, vision.explored, point)
    },
    isEntityVisible: (state) => (entity) => {
      const vision = viewerVision(state)
      return state.revealMap || (!!vision && isEntityInGrid(state.map, vision.visible, entity))
    },

    canAfford: (state) => (cost, groupId = state.buildGroupId, count = 1) => {
      const group = state.groups.find((item) => item.id === groupId)
      return !!group && canAfford(group.resources, cost, count)
    },
    isPlacementValid: (state) => {
      const placement = state.placement
      if (!placement || placement.x === null || state.phase === PHASES.FINISHED) return false

      const objectType = placementTypeOf(placement.type)
      if (!objectType) return false

      const group = state.groups.find((item) => item.id === state.buildGroupId)
      if (!group || !canAfford(group.resources, objectType.cost)) return false

      return canPlaceBuilding(state.map, state.entities, placement.type, placement)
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
      refreshVision(state)
      finishIfNeeded(state)
    },
    [MUTATIONS.NEW_GAME]: (state, groupCount) => {
      Object.assign(state, createBattle(state.map, groupCount), {
        ...initialDiplomacy(),
        phase: PHASES.READY,
        winnerGroupId: null,
        elapsedSeconds: 0,
        selectedIds: [],
        camera: createCamera(),
        placement: null,
        buildGroupId: 'group1',
      })
      resetVision(state)
    },
    [MUTATIONS.SET_PHASE]: (state, phase) => {
      state.phase = phase
    },
    [MUTATIONS.TICK]: (state, dt) => {
      if (state.phase !== PHASES.RUNNING || !Number.isFinite(dt) || dt <= 0) return
      if (state.council) return
      const next = advanceFrame(state.entities, state.events, dt, state.map, state.relations)
      state.entities = next.entities
      state.events = next.events
      next.deliveries.forEach(({ groupId, type, amount }) => {
        const group = state.groups.find((item) => item.id === groupId)
        if (!group) return
        group.resources ??= createStock()
        group.resources[type] = (group.resources[type] ?? 0) + amount
      })
      state.elapsedSeconds += dt
      state.visionTimer += dt
      if (state.visionTimer >= VISION_INTERVAL) refreshVision(state)
      const aliveIds = new Set(state.entities.map((entity) => entity.id))
      state.selectedIds = state.selectedIds.filter((id) => aliveIds.has(id))
      finishIfNeeded(state)
    },
    [MUTATIONS.ADD_ENTITY]: (state, entity) => {
      state.entities = [...state.entities, entity]
      // новый объект мог перекрыть путь; приказ сохраняем, маршрут пересчитаем в кадре
      state.entities.filter((unit) => isUnit(unit)).forEach((unit) => {
        unit.activeEventId = null
      })
      refreshVision(state) // новый объект сразу видит вокруг себя
    },
    [MUTATIONS.SET_PLACEMENT]: (state, placement) => {
      state.placement = placement
    },
    [MUTATIONS.SET_BUILD_GROUP]: (state, groupId) => {
      state.buildGroupId = groupId
    },
    [MUTATIONS.ADD_GROUP]: (state, group) => {
      state.groups = [...state.groups, group]
    },
    [MUTATIONS.SPEND_RESOURCES]: (state, { groupId, cost, count = 1 }) => {
      const group = state.groups.find((item) => item.id === groupId)
      if (group) group.resources = spendResources(group.resources, cost, count)
    },
    [MUTATIONS.SET_STOCK]: (state, { groupId, stock }) => {
      state.groups = state.groups.map((group) => {
        if (group.id !== groupId) return group
        return { ...group, resources: stock }
      })
    },
    // загруженная партия встает на паузу; маршруты персонажи проложат заново в первом кадре
    // туман берется из сохранения: исследованное и известные здания остаются, видимое считаем заново
    [MUTATIONS.LOAD_GAME]: (state, { vision, ...save }) => {
      Object.assign(state, save, {
        phase: save.phase === PHASES.RUNNING ? PHASES.PAUSED : save.phase,
        selectedIds: [],
        placement: null,
      })
      state.entities.filter((unit) => isUnit(unit)).forEach((unit) => {
        unit.activeEventId = null
      })
      state.vision = markRaw(unpackVision(state.map, vision))
      refreshVision(state)
    },
    [MUTATIONS.SET_SAVES]: (state, saves) => {
      state.saves = saves
    },
    [MUTATIONS.SET_DIPLOMACY]: (state, { relations, council, events, nextEventId, unitIds }) => {
      Object.assign(state, { relations, council, events, nextEventId, diplomacyNotice: '' })
      if (unitIds.length) resetUnits(state, unitIds)
      refreshVision(state) // союз или разрыв сразу меняет общий обзор
    },
    [MUTATIONS.SET_REVEAL_MAP]: (state, revealed) => {
      state.revealMap = revealed
    },
    // туман сейчас, не дожидаясь кадра (например, после возврата тумана кнопкой)
    [MUTATIONS.TICK_VISION]: (state) => {
      refreshVision(state)
    },
    [MUTATIONS.SET_DIPLOMACY_NOTICE]: (state, message) => {
      state.council = null
      state.diplomacyNotice = message
    },
  },
  actions: {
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
    // выбрать можно только то, что видно сквозь туман
    select: ({ commit, state }, id) => {
      const exists = seenOf(state).some((entity) => entity.id === id)
      commit(MUTATIONS.SET_SELECTED, id !== null && exists ? [id] : [])
    },
    // shift + клик: добавить объект к выбору или убрать из него
    toggleSelected: ({ commit, state }, id) => {
      if (seenOf(state).some((entity) => entity.id === id)) commit(MUTATIONS.SET_SELECTED, toggleId(state.selectedIds, id))
    },
    // рамка (углы в точках экрана): выбираем персонажей внутри; add (shift) - к уже выбранным
    selectArea: ({ commit, state }, { from, to, add }) => {
      const rect = toRect(from, to)
      const ids = seenOf(state)
        .filter((entity) => isUnit(entity) && insideRect(rect, worldToScreen(state.camera, state.viewport, entity)))
        .map((entity) => entity.id)
      commit(MUTATIONS.SET_SELECTED, add ? [...new Set([...state.selectedIds, ...ids])] : ids)
    },
    moveSelected: ({ commit, state, getters }, { point, append = false }) => {
      if (state.phase === PHASES.FINISHED) return
      const target = screenToWorld(state.camera, state.viewport, point)
      if (!containsPoint(state.map, target)) return
      const units = getters.getSelected.filter((unit) => isUnit(unit))
      // сухопутные и водные персонажи получают места только на своей местности
      const groupKey = (unit) => `${typeOf(unit).terrain}:${!!typeOf(unit).ship}`
      const groups = [...new Set(units.map((unit) => groupKey(unit)))]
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
    gatherSelected: ({ commit, state, getters }, { targetId, append = false }) => {
      if (state.phase === PHASES.FINISHED) return

      const target = state.entities.find((entity) => entity.id === targetId)
      if (!target || !isResource(target) || target.amount <= 0) return

      const workerIds = getters.getSelected
        .filter((unit) => canGather(unit, target))
        .map((worker) => worker.id)
      if (!workerIds.length) return

      commit(MUTATIONS.ADD_ORDERS, {
        unitIds: workerIds,
        order: { type: ORDER_TYPES.GATHER, targetId },
        append,
      })
    },
    attackSelected: ({ commit, state, getters }, { targetId, append = false }) => {
      if (state.phase === PHASES.FINISHED) return
      const enemy = state.entities.find((entity) => entity.id === targetId)
      // Единственная проверка враждебности — разные идентификаторы групп.
      const unitIds = getters.getSelected.filter((unit) => canAttack(unit, enemy, state.relations)).map((unit) => unit.id)
      if (unitIds.length) commit(MUTATIONS.ADD_ORDERS, { unitIds, order: { type: ORDER_TYPES.ATTACK, targetId }, append })
    },
    selfDestruct: ({ commit, state }, id) => {
      if (state.phase === PHASES.FINISHED) return
      const entity = state.entities.find((item) => item.id === id)
      if (entity && isUnit(entity)) commit(MUTATIONS.REMOVE_ENTITY, id)
    },
    // новая партия; без числа - столько же кланов, сколько сейчас
    newGame: ({ commit, state }, groupCount = state.groups.length || DEFAULT_GROUP_COUNT) => {
      commit(MUTATIONS.NEW_GAME, groupCount)
    },
    // выбранные бойцы идут на все объекты клана groupId, ближайшие первыми; старые приказы заменяются
    attackGroup: ({ commit, state, getters }, groupId) => {
      if (state.phase === PHASES.FINISHED) return
      const units = getters.getSelected.filter((unit) => isUnit(unit) &&
        unit.groupId !== groupId && !areAllied(state.relations, unit.groupId, groupId))
      const targets = state.entities.filter((entity) => entity.groupId === groupId && entity.hp > 0)
      if (!units.length || !targets.length) return
      const next = planAttacks(state.events, state.nextEventId, units, targets, false, state.relations)
      commit(MUTATIONS.SET_ORDERS, { ...next, unitIds: units.map((unit) => unit.id) })
    },
    negotiate: ({ commit, state }, { from, to, type }) => {
      if (state.phase === PHASES.FINISHED || state.council || from === to) return
      if (!Object.values(RELATIONS).includes(type)) return

      const proposer = state.groups.find((group) => group.id === from)
      const recipient = state.groups.find((group) => group.id === to)
      if (!proposer || !recipient || !remainingGroups(state.entities).includes(to)) return

      const proposerSide = councilSide(state, proposer)
      if (!proposerSide.leader) return

      if (type === RELATIONS.ALLIANCE) {
        if (areAllied(state.relations, from, to)) return

        const recipientSide = councilSide(state, recipient)
        if (!recipientSide.leader) return

        if (!acceptsAlliance(state.entities, state.relations, from, to)) {
          commit(MUTATIONS.SET_DIPLOMACY_NOTICE, `${recipient.name} отклонил союз: «Пока справимся своими силами».`)
          return
        }

        const relations = setRelation(state.relations, from, to, type)
        const council = {
          sides: [proposerSide, recipientSide],
          isAlliance: true,
          message: `${proposer.name} и ${recipient.name} заключили союз. Рукопожатие крепче топора!`,
        }
        const orders = cancelAlliedAttacks(state.entities, state.events, relations)
        commit(MUTATIONS.SET_DIPLOMACY, { ...orders, relations, council, nextEventId: state.nextEventId })
        return
      }

      if (isRival(state.relations, from, to)) return

      const relations = setRelation(state.relations, from, to, type)
      const council = {
        sides: [proposerSide],
        isAlliance: false,
        message: `${proposer.name} объявляет войну. Цель — ${recipient.name}. Союзу конец!`,
      }
      const targets = state.entities.filter((entity) => entity.groupId === to)
      // смертные на войну не идут, вампиры идут, хоть и умеют красть кровь
      const troops = [proposerSide.leader, ...proposerSide.members]
        .filter((unit) => unit.type !== 'worker')
      const orders = planAttacks(state.events, state.nextEventId, troops, targets, false, relations)
      commit(MUTATIONS.SET_DIPLOMACY, { ...orders, relations, council, unitIds: troops.map((unit) => unit.id) })
    },
    toggleRevealMap: ({ commit, state }) => {
      commit(MUTATIONS.SET_REVEAL_MAP, !state.revealMap)
      commit(MUTATIONS.TICK_VISION)
    },
    closeCouncil: ({ commit, state }) => {
      if (state.council) commit(MUTATIONS.SET_DIPLOMACY_NOTICE, state.council.message)
    },
    dismissDiplomacyNotice: ({ commit, state }) => {
      if (!state.council) commit(MUTATIONS.SET_DIPLOMACY_NOTICE, '')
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
      const others = state.entities.filter((unit) => isUnit(unit))
      commit(MUTATIONS.ADD_GROUP, group)
      base.forEach((entity) => commit(MUTATIONS.ADD_ENTITY, entity))
      const joined = planAttacks(state.events, state.nextEventId, base.filter((unit) => isUnit(unit)), state.entities)
      commit(MUTATIONS.SET_ORDERS, planAttacks(joined.events, joined.nextEventId, others, base, true, state.relations))
      commit(MUTATIONS.SET_BUILD_GROUP, group.id)
      dispatch('centerCamera', base[0])
    },
    // нажали кнопку здания: начинаем стройку, а если это здание уже строим - отменяем
    startPlacement: ({ commit, state, getters }, type) => {
      if (state.phase === PHASES.FINISHED) return

      if (state.placement?.type === type) {
        commit(MUTATIONS.SET_PLACEMENT, null)
        return
      }

      const objectType = placementTypeOf(type)
      if (!objectType || !getters.canAfford(objectType.cost)) return

      commit(MUTATIONS.SET_PLACEMENT, { type, x: null, y: null })
    },
    movePlacement: ({ commit, state }, screenPoint) => {
      if (!state.placement) return

      const point = screenToWorld(state.camera, state.viewport, screenPoint)
      const cell = snapToGrid(state.placement.type, point)

      commit(MUTATIONS.SET_PLACEMENT, { ...state.placement, ...cell })
    },
    cancelPlacement: ({ commit }) => {
      commit(MUTATIONS.SET_PLACEMENT, null)
    },
    // строим для выбранной группы; keep - не выходить из стройки (shift)
    // обмен на рынке: платит клан, которому рынок принадлежит; рынок должен быть достроен
    trade: ({ commit, state }, { marketId, give, get, amount }) => {
      if (state.phase === PHASES.FINISHED) return
      const market = state.entities.find((entity) => entity.id === marketId)
      const isMarket = market && isBuilding(market) && BUILDING_TYPES[market.type].market
      if (!isMarket || !isBuilt(market)) return
      const group = state.groups.find((item) => item.id === market.groupId)
      const stock = group && exchange(group.resources, give, get, amount)
      if (stock) commit(MUTATIONS.SET_STOCK, { groupId: group.id, stock })
    },
    saveGame: ({ commit, state }, slot) => {
      writeSave(slot, state)
      commit(MUTATIONS.SET_SAVES, readSummaries())
    },
    // новые объекты после загрузки получают id больше загруженных, чтобы не было повторов
    loadGame: ({ commit }, slot) => {
      const save = readSave(slot)
      if (!save) return
      syncNextId(save.entities)
      commit(MUTATIONS.LOAD_GAME, save)
    },
    placeBuilding: ({ commit, state, getters }, { keep = false } = {}) => {
      if (state.phase === PHASES.FINISHED || !getters.isPlacementValid) return

      const { type, x, y } = state.placement
      const groupId = state.buildGroupId
      const { ship, cost } = placementTypeOf(type)

      // корабль появляется сразу, здание начинает строиться с нуля
      let entity
      if (ship) {
        entity = createUnit(type, x, y, groupId)
      } else {
        const direction = type === 'shipyard' ? shipyardDirection(state.map, { x, y }) : undefined
        entity = createBuilding(type, x, y, groupId, direction)
        entity.progress = 0
      }

      commit(MUTATIONS.SPEND_RESOURCES, { groupId, cost })
      commit(MUTATIONS.ADD_ENTITY, entity)

      if (!keep) commit(MUTATIONS.SET_PLACEMENT, null)
    },

    spawnUnits: ({ commit, state, getters }, { id, count = 1, type }) => {
      if (state.phase === PHASES.FINISHED) return
      if (!Number.isInteger(count) || count <= 0) return

      const building = state.entities.find((entity) => entity.id === id && isBuilding(entity))
      if (!building || !isBuilt(building)) return // недостроенное здание никого не создает

      const spawns = BUILDING_TYPES[building.type].spawns
      const types = Array.isArray(spawns) ? spawns : spawns ? [spawns] : []
      const unitType = type ?? types[0]
      if (!types.includes(unitType)) return

      const cost = UNIT_TYPES[unitType].cost
      if (!getters.canAfford(cost, building.groupId, count)) return

      const points = findSpawnPoints(state.map, state.entities, building, unitType, count)
      if (!points) return

      commit(MUTATIONS.SPEND_RESOURCES, { groupId: building.groupId, cost, count })
      points.forEach(({ x, y }) => {
        commit(MUTATIONS.ADD_ENTITY, createUnit(unitType, x, y, building.groupId))
      })
    },
  },
}
