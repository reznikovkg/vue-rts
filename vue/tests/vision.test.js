import test from 'node:test'
import assert from 'node:assert/strict'
import { createBuilding, createUnit, UNIT_TYPES } from '../src/game/entities.js'
import { createMap } from '../src/game/map.js'
import game, { MUTATIONS, PHASES } from '../src/store/game.js'
import { worldToScreen } from '../src/game/camera.js'
import { computeVisible, isPointInGrid } from '../src/game/vision.js'

// карта 40 x 40 клеток с центром в (0, 0)
const map = createMap([{ x: -20, y: -20 }, { x: 20, y: -20 }, { x: 20, y: 20 }, { x: -20, y: 20 }])
const count = (grid) => grid.reduce((sum, cell) => sum + cell, 0)

test('персонаж видит клетки в радиусе обзора и не видит дальше', () => {
  const unit = createUnit('slow', 0.5, 0.5)
  const sight = UNIT_TYPES.slow.sight
  const visible = computeVisible(map, [unit], ['group1'])
  assert.ok(isPointInGrid(map, visible, { x: 0.5, y: 0.5 }))
  assert.ok(isPointInGrid(map, visible, { x: 0.5 + sight, y: 0.5 }))
  assert.ok(!isPointInGrid(map, visible, { x: 1.5 + sight, y: 0.5 }))
  // по диагонали круг, а не квадрат
  assert.ok(!isPointInGrid(map, visible, { x: 0.5 + sight, y: 0.5 + sight }))
})

// стор без Vue: мутации и getters вызываем напрямую
const createGame = () => {
  const state = game.state()
  const commit = (name, payload) => game.mutations[name](state, payload)
  const get = (name, ...args) => game.getters[name](state)(...args)
  return { state, commit, get }
}

// пустое поле: только переданные объекты и далекий враг (без него партия сразу закончится)
const setScene = (state, entities) => {
  state.entities = [...entities, createUnit('slow', 55.5, -55.5, 'group2')]
  state.events = []
  state.phase = PHASES.RUNNING
}

test('в начале партии клан видит свою базу, но не чужую', () => {
  const { state, get } = createGame()
  const own = state.entities.filter((entity) => entity.groupId === 'group1')
  const enemyCastle = state.entities.find((entity) => entity.groupId === 'group2' && entity.type === 'castle')
  assert.ok(own.every((entity) => get('isEntityVisible', entity)))
  assert.ok(!get('isEntityVisible', enemyCastle))
  assert.ok(!get('isPointExplored', enemyCastle))
  // открыта только малая часть карты
  const explored = game.getters.getExploredCells(state)
  assert.ok(count(explored) > 0 && count(explored) < explored.length / 10)
})

test('исследованное остается в памяти, а видимое уходит вместе с персонажем', () => {
  const { state, commit, get } = createGame()
  setScene(state, [createUnit('slow', 0.5, 0.5)])
  commit(MUTATIONS.TICK, 0.25)
  state.entities[0].x = 30.5 // TICK копирует объекты: двигаем тот, что в сторе
  commit(MUTATIONS.TICK, 0.25)
  assert.ok(!get('isPointVisible', { x: 0.5, y: 0.5 }))
  assert.ok(get('isPointExplored', { x: 0.5, y: 0.5 }))
})

test('новый объект сразу дает обзор, новая партия стирает память', () => {
  const { state, commit, get } = createGame()
  setScene(state, [])
  commit(MUTATIONS.ADD_ENTITY, createBuilding('tower', 30.5, 30.5))
  assert.ok(get('isPointVisible', { x: 30.5, y: 30.5 }))

  commit(MUTATIONS.NEW_GAME, 2)
  assert.ok(!get('isPointExplored', { x: 30.5, y: 30.5 }))
})

// разведчик у вражеского дома: смотрим, потом уводим его за пределы обзора
const scoutHouse = () => {
  const game = createGame()
  const scout = createUnit('slow', 0.5, 0.5)
  const house = createBuilding('house', 4, 0, 'group2')
  setScene(game.state, [scout, house])
  game.commit(MUTATIONS.TICK, 0.25)
  const moveScout = (x) => {
    game.state.entities.find((entity) => entity.id === scout.id).x = x
    game.commit(MUTATIONS.TICK, 0.25)
  }
  return { ...game, house, moveScout }
}
const knownIds = (state) => game.getters.getKnownObjects(state).map((entity) => entity.id)

test('разрушенное вне обзора здание помнится, пока не увидим его место', () => {
  const { state, house, moveScout } = scoutHouse()
  moveScout(-30.5)
  state.entities = state.entities.filter((entity) => entity.id !== house.id)
  moveScout(-29.5)
  assert.ok(knownIds(state).includes(house.id))
  moveScout(0.5)
  assert.ok(!knownIds(state).includes(house.id))
})

test('новая вражеская постройка в исследованной зоне видна только после обнаружения', () => {
  const { state, commit, get, moveScout } = scoutHouse()
  moveScout(-30.5)
  const barracks = createBuilding('barracks', -3.5, 0.5, 'group2')
  commit(MUTATIONS.ADD_ENTITY, barracks)
  assert.ok(get('isPointExplored', barracks) && !get('isPointVisible', barracks)) // место знакомо, но не видно
  assert.ok(!knownIds(state).includes(barracks.id))
  moveScout(0.5)
  assert.ok(knownIds(state).includes(barracks.id))
})

const objectIds = (state) => game.getters.getObjects(state).map((entity) => entity.id)

test('на поле свои объекты видны всегда, вражеские персонажи - только в обзоре', () => {
  const { state, commit } = createGame()
  const own = createUnit('slow', 0.5, 0.5)
  const ownFar = createBuilding('house', -30, 0)
  const near = createUnit('slow', 3.5, 0.5, 'group2')
  const far = createUnit('slow', 20.5, 0.5, 'group2')
  setScene(state, [own, ownFar, near, far])
  commit(MUTATIONS.TICK, 0.25)
  const ids = objectIds(state)
  assert.ok([own.id, ownFar.id, near.id].every((id) => ids.includes(id)))
  assert.ok(!ids.includes(far.id))
})

test('на поле вражеское здание: не найдено - нет, в обзоре - живое, вне обзора - снимок', () => {
  const { state, house, moveScout } = scoutHouse()
  const hidden = createBuilding('barracks', 30.5, 30.5, 'group2')
  state.entities.push(hidden)
  moveScout(0.5)
  assert.ok(!objectIds(state).includes(hidden.id))
  assert.equal(game.getters.getObjects(state).find((entity) => entity.id === house.id),
    state.entities.find((entity) => entity.id === house.id))

  moveScout(-30.5)
  const memo = game.getters.getObjects(state).find((entity) => entity.id === house.id)
  assert.ok(memo)
  assert.notEqual(memo, state.entities.find((entity) => entity.id === house.id))
})

const dispatchIn = (state, commit) => (name, payload) =>
  game.actions[name]({ state, commit, getters: { getSelected: game.getters.getSelected(state) } }, payload)

test('скрытого врага нельзя выбрать ни кликом, ни рамкой', () => {
  const { state, commit } = createGame()
  const far = createUnit('slow', 20.5, 0.5, 'group2')
  setScene(state, [createUnit('slow', 0.5, 0.5), far])
  commit(MUTATIONS.TICK, 0.25)
  const dispatch = dispatchIn(state, commit)
  dispatch('select', far.id)
  assert.deepEqual(state.selectedIds, [])
  dispatch('toggleSelected', far.id)
  assert.deepEqual(state.selectedIds, [])
  const point = worldToScreen(state.camera, state.viewport, state.entities.find((entity) => entity.id === far.id))
  dispatch('selectArea', { from: { x: point.x - 5, y: point.y - 5 }, to: { x: point.x + 5, y: point.y + 5 }, add: true })
  assert.deepEqual(state.selectedIds, [])
})

test('выбранный враг ушел в туман - выбор снимается', () => {
  const { state, commit } = createGame()
  const enemy = createUnit('slow', 3.5, 0.5, 'group2')
  setScene(state, [createUnit('slow', 0.5, 0.5), enemy])
  commit(MUTATIONS.TICK, 0.25)
  dispatchIn(state, commit)('select', enemy.id)
  assert.deepEqual(state.selectedIds, [enemy.id])
  state.entities.find((entity) => entity.id === enemy.id).x = 20.5
  commit(MUTATIONS.TICK, 0.25)
  assert.deepEqual(state.selectedIds, [])
})

// localStorage в node нет: на время теста подставляем простое хранилище
const withStorage = (fn) => {
  const items = new Map()
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, String(value)) },
  })
  try {
    fn()
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before)
    else delete globalThis.localStorage
  }
}

test('сохранение помнит исследованную карту и известные здания', () => withStorage(() => {
  const { state, commit, house, moveScout } = scoutHouse()
  moveScout(-30.5)
  game.actions.saveGame({ commit, state }, 0)

  commit(MUTATIONS.NEW_GAME, 2)
  assert.ok(!game.getters.isPointExplored(state)({ x: 0.5, y: 0.5 }))
  game.actions.loadGame({ commit }, 0)
  assert.ok(game.getters.isPointExplored(state)({ x: 0.5, y: 0.5 }))
  assert.ok(!game.getters.isPointVisible(state)({ x: 0.5, y: 0.5 }))
  assert.ok(knownIds(state).includes(house.id))
}))
