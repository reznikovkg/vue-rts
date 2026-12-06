import test from 'node:test'
import assert from 'node:assert/strict'
import { createSquareMap, createEmptySquareMap, validMapSize } from './map.js'
import game from '../store/game.js'

test('карта имеет ровно N целых секций на сторону, включая нечетное N', () => {
  for (const size of [16, 31, 120, 160]) {
    const map = createSquareMap(size)
    assert.equal(map.bounds.maxX - map.bounds.minX, size)
    assert.equal(map.bounds.maxY - map.bounds.minY, size)
    assert.ok(Number.isInteger(map.bounds.minX))
    assert.ok(Object.keys(map.terrain).every(key => key.split(',').map(Number).every(n => n >= map.bounds.minX && n < map.bounds.maxX)))
    assert.equal(createEmptySquareMap(size).bounds.maxX, map.bounds.maxX)
  }
  assert.equal(validMapSize(2.5), false)
})
test('изменение размера запускает новую подготовленную партию', () => {
  const state = game.state()
  game.actions.resizeMap({ commit: (key, value) => game.mutations[key](state, value) }, 41)
  assert.equal(state.map.bounds.maxX - state.map.bounds.minX, 41)
  assert.equal(state.phase, 'ready')
  assert.equal(state.groups.length, 2)
  assert.ok(state.entities.length >= 2)
  game.actions.resizeMap({ commit: (key, value) => game.mutations[key](state, value) }, 16)
  assert.ok(state.groups.every(group => state.entities.some(e => e.groupId === group.id)))
})
