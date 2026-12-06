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
