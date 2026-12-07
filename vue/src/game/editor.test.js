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

import { createScenarioBattle, saveScenario, readScenarios, deleteScenario, validateScenario } from './scenario-library.js'
const storage = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key,value) => map.set(key,value), removeItem: key => map.delete(key) } }
test('сценарий сохраняется, загружается и запускается с заданной расстановкой', () => {
  let draft = newDraft(31)
  draft = addObject(draft,'unit','slow','group1',{x:0.5,y:0.5})
  draft = addObject(draft,'building','house','group2',{x:8,y:8})
  draft = addObject(draft,'resource','gold',null,{x:-4.5,y:4.5},23)
  const disk = storage()
  saveScenario(disk,'Тест',draft)
  const loaded = readScenarios(disk)[0].scenario
  const battle = createScenarioBattle(loaded)
  assert.equal(battle.map.bounds.maxX - battle.map.bounds.minX,31)
  assert.equal(battle.entities.length,3)
  assert.equal(battle.entities[2].remaining,23)
  assert.equal(battle.events.length,0)
  assert.equal(createScenarioBattle({...loaded,autoAttack:true}).events.length,1)
  const state = game.state()
  game.mutations.LOAD_SCENARIO(state,loaded)
  state.entities[0].hp = 1
  game.mutations.NEW_GAME(state,2)
  assert.equal(state.entities[0].hp,120)
  assert.equal(state.entities.length,3)
  assert.throws(() => validateScenario({...loaded,size:2}))
  assert.equal(deleteScenario(disk,'Тест').length,0)
})

import { createUnit, createBuilding } from './entities.js'
import { VICTORY_MODES } from './result.js'
test('режимы победы различают здания, бойцов, золото и союзников', () => {
  const entities = [createUnit('slow',0,0,'group1'),createBuilding('house',8,8,'group2')]
  const units = {mode:VICTORY_MODES.UNITS,goldTarget:200}
  const destruction = {...units,mode:VICTORY_MODES.DESTRUCTION}
  const economy = {...units,mode:VICTORY_MODES.ECONOMY}
  assert.equal(getGameResult(entities,units).winnerGroupId,'group1')
  assert.equal(getGameResult(entities,destruction).finished,false)
  assert.deepEqual(getGameResult(entities,destruction,[],{'["group1","group2"]':'ally'}).winnerGroupIds,['group1','group2'])
  const groups = newDraft().groups
  assert.equal(getGameResult(entities,economy,groups).finished,false)
  groups[1].resources.gold = 201
  assert.equal(getGameResult(entities,economy,groups).winnerGroupId,'group2')
  groups[0].resources.gold = 201
  assert.equal(getGameResult(entities,economy,groups).winnerGroupId,null)
})

import { createSnapshot, validateSnapshot, saveGame, loadGame, listSaves, removeGame } from './game-saves.js'
import { addOrders, ORDER_TYPES } from './events.js'
import { getNextEntityId } from './entities.js'
test('сохранение восстанавливает активный маршрут, очередь, время и счетчики', () => {
  const state = game.state()
  let draft = newDraft(40)
  draft = addObject(draft,'unit','fast','group1',{x:-5.5,y:-5.5})
  draft = addObject(draft,'building','house','group2',{x:12,y:12})
  game.mutations.LOAD_SCENARIO(state,draft)
  const unitId = state.entities[0].id
  let orders = addOrders([],1,[unitId],{type:ORDER_TYPES.MOVE,target:{x:0,y:-5}},false)
  orders = addOrders(orders.events,orders.nextEventId,[unitId],{type:ORDER_TYPES.MOVE,target:{x:5,y:5}},true)
  Object.assign(state,orders,{phase:'running',viewport:{width:800,height:600}})
  game.mutations.TICK(state,.1)
  const visibility = JSON.parse(JSON.stringify(state.visibility))
  assert.ok(visibility.group1?.visible)
  const disk = storage()
  saveGame(disk,1,state)
  const saved = loadGame(disk,1), expected = JSON.parse(JSON.stringify(state.events)), pos = state.entities[0].x
  game.mutations.TICK(state,.2)
  game.mutations.RESTORE_GAME(state,saved)
  assert.equal(state.phase,'paused'); assert.deepEqual(state.events,expected)
  assert.equal(state.entities[0].x,pos); assert.equal(state.elapsedSeconds,.1)
  assert.deepEqual(state.visibility,visibility)
  assert.equal(state.viewport.width,800)
  assert.ok(getNextEntityId() > Math.max(...state.entities.map(e => e.id)))
  game.mutations.SET_PHASE(state,'running')
  game.mutations.TICK(state,.1)
  assert.ok(state.entities[0].x > pos)
  assert.equal(listSaves(disk)[0].occupied,true)
  removeGame(disk,1); assert.equal(listSaves(disk)[0].occupied,false)
  assert.throws(() => validateSnapshot({...createSnapshot(state),version:999}))
})

import { createStatistics, recordFrameStatistics } from './statistics.js'
import { advanceFrame } from './frame.js'
test('статистика засчитывает последний удар, доставку, сбрасывается и сохраняется', () => {
  const state = game.state()
  const attacker = createUnit('fast',0,0,'group1')
  const victim = {...createUnit('slow',.8,0,'group2'),hp:1}
  const house = {...createBuilding('house',2,0,'group2'),hp:1}
  state.entities = [attacker,victim,house]
  let queue = addOrders([],1,[attacker.id],{type:ORDER_TYPES.ATTACK,targetId:victim.id})
  queue = addOrders(queue.events,queue.nextEventId,[attacker.id],{type:ORDER_TYPES.ATTACK,targetId:house.id},true)
  Object.assign(state,queue,{phase:'running',map:createEmptySquareMap(40)})
  game.mutations.TICK(state,.1)
  assert.equal(state.statistics.group1.unitsDestroyed,1)
  for (let i=0;i<20 && state.phase==='running';i++) game.mutations.TICK(state,.1)
  assert.equal(state.statistics.group1.buildingsDestroyed,1)
  assert.equal(state.phase,'finished')
  recordFrameStatistics(state.statistics,[],[{groupId:'group1',delta:{wood:10,gold:3}}])
  assert.equal(state.statistics.group1.resources.wood,10)
  assert.equal(state.statistics.group2.resources.wood,0)
  const snap = createSnapshot(state)
  game.mutations.NEW_GAME(state,2)
  assert.deepEqual(state.statistics,createStatistics(state.groups))
  game.mutations.RESTORE_GAME(state,snap)
  assert.equal(state.statistics.group1.resources.gold,3)
  assert.equal(state.statistics.group1.unitsDestroyed,1)
})
