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

import { newDraft, addObject, paintTerrain, removeObject, instantiateObjects } from './editor.js'
test('редактор размещает объекты, проверяет столкновения и местность', () => {
  let draft = newDraft(40)
  draft = addObject(draft,'building','house','group1',{x:0,y:0})
  assert.throws(() => addObject(draft,'unit','slow','group2',{x:.5,y:.5}))
  assert.throws(() => paintTerrain(draft,{x:.5,y:.5},'water'))
  draft = paintTerrain(draft,{x:8.5,y:8.5},'water')
  assert.throws(() => addObject(draft,'unit','slow','group2',{x:8.5,y:8.5}))
  draft = addObject(draft,'unit','swimmer','group2',{x:8.5,y:8.5})
  assert.equal(instantiateObjects(draft).length,2)
  assert.equal(removeObject(draft,0).objects.length,1)
})
