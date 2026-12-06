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

import { addNation, updateNation, removeNation } from './editor.js'
import { isResource, canAttack } from './entities.js'
import { getGameResult } from './result.js'
test('редактор хранит независимые балансы и нейтральные ресурсы', () => {
  let draft = addNation(newDraft(40))
  draft = updateNation(draft,'group3','Новая нация',{wood:5,stone:0,ore:20,gold:30})
  draft = addObject(draft,'resource','gold',null,{x:2.5,y:2.5},17)
  draft = addObject(draft,'unit','slow','group3',{x:6.5,y:6.5})
  assert.throws(() => addObject(draft,'unit','slow','group2',{x:2.5,y:2.5}))
  const [node,unit] = instantiateObjects(draft)
  assert.ok(isResource(node)); assert.equal(node.remaining,17)
  assert.equal(canAttack(unit,node),false)
  assert.equal(getGameResult([node,unit]).winnerGroupId,'group3')
  assert.equal(draft.groups[2].resources.gold,30)
  assert.equal(draft.groups[0].resources.gold,100)
  assert.equal(removeNation(draft,'group3').objects.length,1)
})
