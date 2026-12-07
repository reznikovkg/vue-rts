import test from 'node:test'
import assert from 'node:assert/strict'
import { createResources, changeResources, STARTING_RESOURCES } from './economy.js'
import { createGroups } from './groups.js'
import game, { MUTATIONS } from '../store/game.js'

test('у каждого клана и каждой партии собственный баланс ресурсов', () => {
  const [first, second] = createGroups(2)
  assert.deepEqual(first.resources, STARTING_RESOURCES)
  assert.deepEqual(second.resources, STARTING_RESOURCES)
  first.resources.wood += 10
  assert.equal(second.resources.wood, STARTING_RESOURCES.wood)
  assert.equal(createResources().wood, STARTING_RESOURCES.wood)
  const state = game.state()
  const other = game.state()
  game.mutations[MUTATIONS.CHANGE_RESOURCES](state, { groupId: 'group1', delta: { gold: 5 } })
  assert.equal(game.getters.getResources(state)('group1').gold, STARTING_RESOURCES.gold + 5)
  assert.deepEqual(game.getters.getResources(state)('group2'), STARTING_RESOURCES)
  assert.deepEqual(game.getters.getResources(other)('group1'), STARTING_RESOURCES)
  assert.equal(game.getters.getResources(state)('unknown'), null)
})

test('поступление и расход ресурсов атомарны, отрицательный баланс невозможен', () => {
  const initial = createResources()
  const next = changeResources(initial, { wood: 10, stone: -100 })
  assert.deepEqual(next, { ...initial, wood: 110, stone: 0 })
  assert.deepEqual(initial, STARTING_RESOURCES)
  for (const delta of [{ wood: 1, stone: -101 }, { food: 2 }, { wood: 0.5 }, { gold: NaN }, { ore: Infinity }, { gold: '10' }, { gold: Number.MAX_SAFE_INTEGER }]) {
    assert.equal(changeResources(initial, delta), null)
  }
  assert.deepEqual(initial, STARTING_RESOURCES)
  const state = game.state()
  const before = game.getters.getResources(state)('group1')
  game.mutations[MUTATIONS.CHANGE_RESOURCES](state, { groupId: 'group1', delta: { wood: 10, stone: -101 } })
  game.mutations[MUTATIONS.CHANGE_RESOURCES](state, { groupId: 'unknown', delta: { wood: 10 } })
  assert.deepEqual(game.getters.getResources(state)('group1'), before)
  assert.deepEqual(before, STARTING_RESOURCES)
})

test('новый клан получает стартовые ресурсы, перезапуск сбрасывает баланс', () => {
  const state = game.state()
  const commit = (name, payload) => game.mutations[name](state, payload)
  const dispatch = (name, payload) => game.actions[name]({ state, commit, dispatch }, payload)
  commit(MUTATIONS.CHANGE_RESOURCES, { groupId: 'group1', delta: { ore: -20 } })
  dispatch('addGroup')
  assert.equal(state.groups.length, 3)
  assert.deepEqual(game.getters.getResources(state)('group3'), STARTING_RESOURCES)
  assert.equal(game.getters.getResources(state)('group1').ore, 80)
  dispatch('newGame')
  assert.equal(state.groups.length, 3)
  assert.ok(state.groups.every((group) => JSON.stringify(group.resources) === JSON.stringify(STARTING_RESOURCES)))
})
