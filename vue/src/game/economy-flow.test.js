import test from 'node:test'
import assert from 'node:assert/strict'
import game, { MUTATIONS, PHASES } from '../store/game.js'
import { createUnit, createBuilding, canAttack, isWorker, typeOf } from './entities.js'
import { canPlaceUnit } from './placement.js'
import { planAttacks } from './scenarios.js'

const setup = () => {
  const state = game.state()
  const commit = (name, payload) => game.mutations[name](state, payload)
  const getters = Object.fromEntries(Object.entries(game.getters).map(([name, fn]) => [name, fn(state)]))
  for (const [name, fn] of Object.entries(game.getters)) Object.defineProperty(getters, name, { get: () => fn(state) })
  const dispatch = (name, payload) => game.actions[name]({ state, getters, commit, dispatch }, payload)
  return { state, commit, dispatch }
}

test('рабочий создается из хижины, наследует клан, не атакует', () => {
  const { state, dispatch } = setup()
  const house = state.entities.find(e => e.type === 'house')
  dispatch('spawnUnits', { id: house.id, type: 'worker' })
  const worker = state.entities.at(-1)
  assert.ok(isWorker(worker))
  assert.equal(worker.groupId, house.groupId)
  assert.equal(typeOf(worker).capacity, 10)
  assert.deepEqual(worker.cargo, { type: null, amount: 0 })
  const enemy = createUnit('fast', 0, 0, 'other')
  assert.equal(canAttack(worker, enemy), false)
  assert.equal(canAttack(enemy, worker), true)
  assert.equal(planAttacks([], 1, [worker], [enemy]).events.length, 0)
  assert.ok(canPlaceUnit(state.map, state.entities.filter(e => e.id !== worker.id), typeOf(worker), worker))
})

import { createResource, isResource } from './entities.js'
import { getGameResult } from './result.js'
test('ресурсы нейтральны, занимают место и не влияют на победу', () => {
  const { state } = setup()
  const nodes = state.entities.filter(isResource)
  assert.equal(nodes.length, 8)
  const worker = createUnit('worker', nodes[0].x, nodes[0].y)
  assert.equal(canPlaceUnit(state.map, nodes, typeOf(worker), worker), false)
  assert.equal(canAttack(createUnit('fast', 0, 0), nodes[0]), false)
  assert.equal(getGameResult([worker, ...nodes]).winnerGroupId, worker.groupId)
})

import { isWarehouse, isBuilt } from './entities.js'
import { worldToScreen } from './camera.js'
test('склад строится для выбранного клана и готовится по кадрам', () => {
  const { state, commit, dispatch } = setup()
  state.events = []
  dispatch('setBuildGroup', 'group2')
  dispatch('startPlacement', 'warehouse')
  dispatch('movePlacement', worldToScreen(state.camera, state.viewport, { x: 0, y: 0 }))
  dispatch('placeBuilding')
  const warehouse = state.entities.at(-1)
  assert.ok(isWarehouse(warehouse))
  assert.equal(warehouse.groupId, 'group2')
  assert.equal(isBuilt(warehouse), false)
  dispatch('start')
  commit(MUTATIONS.TICK, 2)
  assert.equal(isBuilt(state.entities.find(e => e.id === warehouse.id)), true)
})

import { advanceFrame } from './frame.js'
import { ORDER_TYPES, addOrders } from './events.js'
const gatherFixture = (stock = 40, distance = 1) => {
  const { state, commit, dispatch } = setup()
  const worker = createUnit('worker', 0.5, 0.5)
  const source = createResource('wood', 0.5 + distance, 0.5, stock)
  state.entities = [worker, source, createBuilding('house', -30, -30, 'group2')]
  state.events = []
  commit(MUTATIONS.SET_SELECTED, [worker.id])
  dispatch('gatherSelected', { targetId: source.id })
  dispatch('start')
  const get = id => state.entities.find(e => e.id === id)
  return { state, commit, dispatch, worker, source, get }
}

test('добыча идет по dt, на паузе прекращается, груз ограничен 10', () => {
  const { state, commit, dispatch, worker, source, get } = gatherFixture()
  commit(MUTATIONS.TICK, 0.5)
  assert.equal(get(worker.id).cargo.amount, 0)
  dispatch('pause')
  commit(MUTATIONS.TICK, 10)
  assert.equal(get(source.id).remaining, 40)
  dispatch('start')
  commit(MUTATIONS.TICK, 0.5)
  assert.equal(get(worker.id).cargo.amount, 1)
  commit(MUTATIONS.TICK, 20)
  assert.equal(get(worker.id).cargo.amount, 10)
  assert.equal(get(source.id).remaining, 30)
  assert.equal(state.events.length, 1) // полный груз ждет склад
})

test('исчерпанный ресурс исчезает, груз остается у рабочего', () => {
  const { state, commit, worker, source, get } = gatherFixture(3)
  const before = JSON.stringify(state.entities)
  const result = advanceFrame(state.entities, state.events, 3, state.map)
  assert.equal(JSON.stringify(state.entities), before)
  assert.ok(!result.entities.some(e => e.id === source.id))
  commit(MUTATIONS.TICK, 3)
  assert.equal(get(source.id), undefined)
  assert.equal(get(worker.id).cargo.amount, 3)
})

test('рабочий подходит к ресурсу, не проходя через препятствия', () => {
  const { state, commit, worker, source, get } = gatherFixture(4, 6)
  for (let i = 0; i < 100 && get(source.id); i++) {
    commit(MUTATIONS.TICK, 0.1)
    const unit = get(worker.id)
    assert.ok(canPlaceUnit(state.map, state.entities.filter(e => e.id !== unit.id), typeOf(unit), unit))
  }
  assert.equal(get(source.id), undefined)
  assert.equal(get(worker.id).cargo.amount, 4)
})


test('автоматическая доставка, повторная добыча и остаток ресурса', () => {
  const { state, commit, worker, source, get } = gatherFixture(13, 6)
  const warehouse = createBuilding('warehouse', -3, 0)
  const enemyWarehouse = createBuilding('warehouse', 3, 4, 'group2')
  state.entities.push(warehouse, enemyWarehouse)
  for (let i = 0; i < 600 && state.events.length; i++) commit(MUTATIONS.TICK, 0.1)
  assert.equal(state.events.length, 0)
  assert.equal(get(source.id), undefined)
  assert.equal(get(worker.id).cargo.amount, 0)
  assert.equal(state.groups[0].resources.wood, 113)
  assert.equal(state.groups[1].resources.wood, 100)
})

test('без готового своего склада груз сохраняется, после постройки доставляется', () => {
  const { state, commit, worker, source, get } = gatherFixture(2)
  const warehouse = { ...createBuilding('warehouse', -3, 0), progress: 0 }
  state.entities.push(createBuilding('warehouse', 3, 4, 'group2'))
  commit(MUTATIONS.TICK, 2)
  commit(MUTATIONS.TICK, 1)
  assert.equal(get(worker.id).cargo.amount, 2)
  assert.equal(state.groups[0].resources.wood, 100)
  state.entities.push(warehouse)
  for (let i = 0; i < 100 && state.events.length; i++) commit(MUTATIONS.TICK, 0.1)
  assert.equal(state.groups[0].resources.wood, 102)
  assert.equal(state.events.length, 0)
})

test('отмена добычи сохраняет груз, ручная доставка завершает приказ', () => {
  const { state, commit, dispatch, worker, get } = gatherFixture()
  const warehouse = createBuilding('warehouse', -3, 0)
  state.entities.push(warehouse)
  commit(MUTATIONS.TICK, 2)
  dispatch('deliverSelected', { targetId: warehouse.id })
  assert.equal(state.events[0].type, ORDER_TYPES.DELIVER)
  for (let i = 0; i < 100 && state.events.length; i++) commit(MUTATIONS.TICK, 0.1)
  assert.equal(state.groups[0].resources.wood, 102)
  assert.equal(get(worker.id).cargo.amount, 0)
})


import { BUILDING_COSTS, UNIT_COSTS } from './economy.js'
test('стройка списывает ресурсы выбранного клана только за успешное размещение', () => {
  const { state, dispatch } = setup()
  dispatch('setBuildGroup', 'group2')
  dispatch('startPlacement', 'warehouse')
  const before = state.entities.length
  const castle = state.entities.find(e => e.type === 'castle')
  dispatch('movePlacement', worldToScreen(state.camera, state.viewport, castle))
  dispatch('placeBuilding')
  assert.equal(state.entities.length, before)
  assert.equal(state.groups[1].resources.wood, 100)
  dispatch('movePlacement', worldToScreen(state.camera, state.viewport, { x: 0, y: 0 }))
  dispatch('placeBuilding', { keep: true })
  assert.equal(state.entities.length, before + 1)
  assert.equal(state.groups[1].resources.wood, 100 - BUILDING_COSTS.warehouse.wood)
  assert.equal(state.groups[0].resources.wood, 100)
  state.groups[1].resources.wood = 0
  dispatch('movePlacement', worldToScreen(state.camera, state.viewport, { x: -5, y: 0 }))
  dispatch('placeBuilding')
  assert.equal(state.entities.length, before + 1)
})

test('найм списывает ресурсы за каждого созданного персонажа, не за отказ', () => {
  const { state, dispatch } = setup()
  const house = state.entities.find(e => e.type === 'house' && e.groupId === 'group2')
  const before = state.entities.length
  dispatch('spawnUnits', { id: house.id, type: 'worker', count: 2 })
  assert.equal(state.entities.length, before + 2)
  assert.equal(state.groups[1].resources.gold, 100 - 2 * UNIT_COSTS.worker.gold)
  assert.equal(state.groups[0].resources.gold, 100)
  state.groups[1].resources.gold = 4
  dispatch('spawnUnits', { id: house.id, type: 'worker' })
  assert.equal(state.entities.length, before + 2)
  assert.equal(state.groups[1].resources.gold, 4)
  dispatch('spawnUnits', { id: house.id, type: 'fast' })
  assert.equal(state.entities.length, before + 2)
})


import { exchangeResources, exchangeReceived } from './economy.js'
test('рынок меняет ресурсы с комиссией, не затрагивает другие кланы', () => {
  const { state, dispatch } = setup()
  const market = createBuilding('market', 0, 0, 'group2')
  state.entities.push(market)
  dispatch('exchangeResources', { id: market.id, from: 'wood', to: 'gold', amount: 10 })
  assert.equal(state.groups[1].resources.wood, 90)
  assert.equal(state.groups[1].resources.gold, 108)
  assert.equal(state.groups[0].resources.wood, 100)
  assert.equal(exchangeReceived(3), 2)
  const before = JSON.stringify(state.groups)
  for (const [from, to, amount] of [['wood','wood',10], ['wood','gold',91], ['stone','gold',1], ['stone','gold',-2], ['stone','gold',2.5], ['unknown','gold',5]]) {
    dispatch('exchangeResources', { id: market.id, from, to, amount })
  }
  market.progress = 0
  dispatch('exchangeResources', { id: market.id, from: 'wood', to: 'gold', amount: 10 })
  market.progress = 1
  state.phase = PHASES.FINISHED
  dispatch('exchangeResources', { id: market.id, from: 'wood', to: 'gold', amount: 10 })
  assert.equal(JSON.stringify(state.groups), before)
})
