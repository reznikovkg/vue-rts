import test from 'node:test'
import assert from 'node:assert/strict'
import game from '../store/game.js'
import { createUnit, createBuilding, createResource, canAttack } from './entities.js'
import { createEmptySquareMap } from './map.js'
import { UNIT_COSTS } from './economy.js'
import { addOrders, ORDER_TYPES } from './events.js'
import { createSnapshot } from './game-saves.js'
import { newDraft, addObject } from './editor.js'
import { relationKey } from './relations.js'

const setup = () => {
  const state = game.state()
  const commit = (name, payload) => game.mutations[name](state, payload)
  const getters = Object.fromEntries(Object.keys(game.getters).map(name => [name, null]))
  for (const [name, fn] of Object.entries(game.getters)) Object.defineProperty(getters, name, { get: () => fn(state) })
  const dispatch = (name, payload) => game.actions[name]({ state, getters, commit, dispatch }, payload)
  return { state, commit, dispatch }
}

test('лучник нанимается за ресурсы, союзник и рабочий не атакуют', () => {
  const { state, dispatch } = setup()
  const barracks = createBuilding('barracks', 0.5, 0.5)
  state.map = createEmptySquareMap(40)
  state.entities = [barracks, createBuilding('house', 10, 10, 'group2')]
  dispatch('spawnUnits', { id: barracks.id, type: 'archer' })
  const archer = state.entities.at(-1)
  assert.equal(archer.type, 'archer')
  for (const [key, price] of Object.entries(UNIT_COSTS.archer)) assert.equal(state.groups[0].resources[key], 100 - price)
  const worker = createUnit('worker', 4, 4, 'group2')
  assert.equal(canAttack(archer, worker, { [relationKey('group1','group2')]: 'ally' }), false)
  assert.equal(canAttack(worker, archer), false)
  state.groups[0].resources.gold = 0
  dispatch('spawnUnits', { id: barracks.id, type: 'archer' })
  assert.equal(state.entities.length, 3)
})

test('активная добыча сохраняется, доставка после загрузки учитывается в статистике и победе', () => {
  const { state, commit } = setup()
  const worker = createUnit('worker', 0.5, 0.5)
  const source = createResource('gold', 1.5, 0.5, 3)
  const warehouse = createBuilding('warehouse', -3, 0)
  state.map = createEmptySquareMap(40)
  state.entities = [worker, source, warehouse, createBuilding('house', 12, 12, 'group2')]
  state.victory = { mode: 'economy', goldTarget: 103 }
  Object.assign(state, addOrders([], 1, [worker.id], { type: ORDER_TYPES.GATHER, targetId: source.id }), { phase: 'running' })
  commit('TICK', 1.5)
  const snapshot = createSnapshot(state)
  assert.equal(snapshot.state.entities[0].cargo.amount, 1)
  assert.equal(snapshot.state.statistics.group1.resources.gold, 0)
  commit('TICK', 0.5)
  commit('RESTORE_GAME', snapshot)
  assert.equal(state.phase, 'paused')
  assert.deepEqual(state.events, snapshot.state.events)
  commit('SET_PHASE', 'running')
  for (let i=0; i<200 && state.phase === 'running'; i++) commit('TICK', 0.1)
  assert.equal(state.groups[0].resources.gold, 103)
  assert.equal(state.statistics.group1.resources.gold, 3)
  assert.equal(state.statistics.group2.resources.gold, 0)
  assert.equal(state.phase, 'finished')
  assert.equal(state.winnerGroupId, 'group1')
})

test('загрузка редакторского сценария сбрасывает дипломатию и память предыдущей карты', () => {
  const { state, commit } = setup()
  state.relations = { [relationKey('group1','group2')]: 'ally' }
  state.visibility.group1.explored['999,999'] = true
  let draft = newDraft(40)
  draft = addObject(draft, 'unit', 'worker', 'group1', { x: 0.5, y: 0.5 })
  draft = addObject(draft, 'building', 'warehouse', 'group1', { x: -3, y: 0 })
  draft = addObject(draft, 'resource', 'wood', null, { x: 2.5, y: 0.5 }, 12)
  draft = addObject(draft, 'building', 'house', 'group2', { x: 12, y: 12 })
  commit('LOAD_SCENARIO', draft)
  assert.deepEqual(state.relations, {})
  assert.equal(state.visibility.group1.explored['999,999'], undefined)
  assert.ok(state.visibility.group1.visible['0,0'])
  assert.equal(state.entities.find(e=>e.type === 'wood').remaining, 12)
  assert.equal(state.entities.find(e=>e.type === 'worker').cargo.amount, 0)
})
